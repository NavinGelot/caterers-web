import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { money, useSuppliers, useUnits } from '@/api/inventory'
import { useLookups } from '@/api/lookups'
import { downloadKitchenSheet, downloadPurchaseList } from '@/api/pdfs'
import { useRequirements, type FunctionNeeds, type NeededMaterial } from '@/api/requirements'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName, pickNames } from '@/lib/names'
import { formatQty } from '@/lib/quantity'
import { PDF_LANGUAGES, type PdfLanguage } from './preview/types'

/** Menu Builder → order → Raw materials: what the saved order needs, the cost, and the kitchen sheet. */
export function MaterialsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const orderId = Number(useParams().orderId)
  const { data: req, isLoading, isError, error, refetch } = useRequirements(orderId)
  const { data: units = [] } = useUnits()
  const { data: groups = [] } = useLookups('material-groups')
  const { data: suppliers = [] } = useSuppliers()
  const [tab, setTab] = useState<'total' | 'functions'>('total')
  const [sheetLang, setSheetLang] = useState<PdfLanguage>('gu')
  const [busy, setBusy] = useState<'sheet' | 'purchase' | null>(null)
  const [withPrices, setWithPrices] = useState(true)
  const [sheetError, setSheetError] = useState<string | null>(null)

  const groupName = useMemo(() => {
    const m = new Map(groups.map((g) => [g.id, pickName(g, lang)]))
    return (id: number | null) => (id === null ? t('inventory.noGroup') : (m.get(id) ?? '—'))
  }, [groups, lang, t])
  const unitName = (id: number | null) => {
    const u = id === null ? undefined : units.find((x) => x.id === id)
    return u ? pickName(u, lang) : ''
  }
  const name = (m: NeededMaterial) => pickName(m, lang)
  const q = (m: NeededMaterial) => formatQty(m.qty, m.unitCode, units, lang)

  const download = async (what: 'sheet' | 'purchase') => {
    setSheetError(null)
    setBusy(what)
    try {
      if (what === 'sheet') await downloadKitchenSheet(orderId, sheetLang)
      else await downloadPurchaseList(orderId, sheetLang, withPrices)
    } catch (e) {
      setSheetError(apiErrorMessage(e, t))
    } finally {
      setBusy(null)
    }
  }

  const heading = (f: FunctionNeeds) =>
    [
      f.date ? f.date.split('-').reverse().join('-') : '',
      pickNames(f.timeName, lang),
      f.customTitle?.trim() || pickNames(f.typeName, lang),
    ]
      .filter(Boolean)
      .join(' ')

  if (isLoading) return <Card className="text-sm text-muted">{t('common.loading')}</Card>
  if (isError || !req)
    return (
      <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
        {apiErrorMessage(error, t)}
        <Button variant="secondary" onClick={() => refetch()}>
          {t('common.retry')}
        </Button>
      </Card>
    )

  return (
    <>
      <div className="mb-1 text-sm">
        <Link to={`/app/orders/${orderId}`} className="text-brand underline">
          ← {req.orderNo} · {req.partyName}
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-semibold text-brand">{t('materials.title')}</h1>
        <div className="flex items-center gap-1 rounded-lg bg-brand-soft p-1" role="group" aria-label={t('materials.downloadLanguage')}>
          {PDF_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              aria-pressed={sheetLang === l.code}
              onClick={() => setSheetLang(l.code)}
              className={cn('rounded-md px-2.5 py-1 text-sm', sheetLang === l.code ? 'bg-brand font-semibold text-on-brand' : 'text-brand')}
            >
              {l.label}
            </button>
          ))}
        </div>
        <Button variant="secondary" onClick={() => void download('sheet')} disabled={busy !== null}>
          {busy === 'sheet' ? t('pdf.making') : `⬇ ${t('materials.kitchenSheet')}`}
        </Button>
        <div className="flex items-center gap-2">
          <Button onClick={() => void download('purchase')} disabled={busy !== null}>
            {busy === 'purchase' ? t('pdf.making') : `⬇ ${t('materials.purchaseList')}`}
          </Button>
          <label className="flex items-center gap-1.5 text-sm text-label">
            <input
              type="checkbox"
              checked={withPrices}
              onChange={(e) => setWithPrices(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            {t('materials.withPrices')}
          </label>
        </div>
      </div>
      {sheetError && (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {sheetError}
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs text-muted">{t('materials.totalCost')}</div>
          <div className="text-2xl font-semibold text-brand-strong">{money(Math.round(req.totalCost))}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">{t('materials.persons')}</div>
          <div className="text-2xl font-semibold text-brand-strong">{req.totalPersons.toLocaleString('en-IN')}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">{t('materials.perPlate')}</div>
          <div className="text-2xl font-semibold text-brand-strong">{req.costPerPlate === null ? '—' : money(req.costPerPlate)}</div>
        </Card>
      </div>

      {(req.dishesWithoutRecipe.length > 0 || req.withoutRate.length > 0) && (
        <div className="mb-4 space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {req.dishesWithoutRecipe.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium">
                ⚠ {t('materials.noRecipe', { count: req.dishesWithoutRecipe.length })}
              </summary>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {req.dishesWithoutRecipe.map((d) => (
                  <Link key={d.itemId} to={`/admin/items/${d.itemId}/recipe`} className="underline" lang="gu">
                    {pickNames(d.name, lang)}
                  </Link>
                ))}
              </p>
            </details>
          )}
          {req.withoutRate.length > 0 && (
            <p>
              ⚠ {t('materials.noRate', { count: req.withoutRate.length })}: {req.withoutRate.map(name).join(', ')}.{' '}
              <Link to="/admin/products" className="underline">
                {t('admin.nav.products')}
              </Link>
            </p>
          )}
        </div>
      )}

      <div className="mb-3 flex gap-1 border-b border-surface-border" role="tablist">
        {(['total', 'functions'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm font-medium', tab === k ? 'border-brand text-brand' : 'border-transparent text-muted')}
          >
            {t(k === 'total' ? 'materials.wholeOrder' : 'materials.perFunction', { count: req.functions.length })}
          </button>
        ))}
      </div>

      {tab === 'total' &&
        (req.total.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted">{t('materials.nothing')}</Card>
        ) : (
          <MaterialTable
            rows={req.total}
            groupName={groupName}
            name={name}
            qty={q}
            packs={(m) => (m.packs === null ? '' : `${m.packs} ${unitName(m.purchaseUnitId)}`)}
            supplier={(m) => suppliers.find((s) => s.id === m.supplierId)?.name ?? ''}
            rateText={(m) => (m.rate === null ? null : `${money(m.rate)} / ${unitName(m.unitId)}`)}
          />
        ))}

      {tab === 'functions' && (
        <div className="space-y-4">
          {req.functions.map((f) => (
            <Card key={f.number} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold text-brand-strong">
                  {f.number}. {heading(f) || t('order.functionN', { n: f.number })}
                </h2>
                <div className="text-sm text-label">
                  {t('materials.personsN', { count: f.persons })} · <b>{money(Math.round(f.cost))}</b>
                  {f.costPerPlate !== null && <span className="text-muted"> · {money(f.costPerPlate)} {t('materials.plate')}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {f.dishes.map((d, i) => (
                  <span
                    key={i}
                    lang="gu"
                    className={cn('rounded-full px-2 py-0.5 text-xs', d.hasRecipe ? 'bg-brand-soft text-label' : 'bg-amber-100 text-amber-900')}
                    title={d.hasRecipe ? undefined : t('recipe.none')}
                  >
                    {d.hasRecipe ? '' : '⚠ '}
                    {pickNames(d.name, lang)}
                  </span>
                ))}
              </div>
              {f.materials.length === 0 ? (
                <p className="text-sm text-muted">{t('materials.nothing')}</p>
              ) : (
                <ul className="divide-y divide-surface-border rounded-lg border border-surface-border text-sm">
                  {f.materials.map((m) => (
                    <li key={m.productId} className="flex items-baseline justify-between gap-3 px-3 py-1.5">
                      <span>
                        <span lang="gu" className="font-gu font-semibold">{m.nameGu}</span>
                        {lang !== 'gu' && <span className="ml-2 text-xs text-muted">{name(m)}</span>}
                      </span>
                      <span className="shrink-0 text-right">
                        <b>{q(m)}</b>
                        <span className="ml-3 inline-block w-20 text-muted">{m.cost === null ? t('inventory.noRate') : money(Math.round(m.cost))}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-muted">{t('materials.howCalculated')}</p>
    </>
  )
}

function MaterialTable({
  rows,
  groupName,
  name,
  qty,
  packs,
  supplier,
  rateText,
}: {
  rows: NeededMaterial[]
  groupName: (id: number | null) => string
  name: (m: NeededMaterial) => string
  qty: (m: NeededMaterial) => string
  packs: (m: NeededMaterial) => string
  supplier: (m: NeededMaterial) => string
  rateText: (m: NeededMaterial) => string | null
}) {
  const { t, i18n } = useTranslation()
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="bg-brand-soft text-left text-label">
          <tr>
            <th className="px-3 py-2 font-semibold">{t('recipe.rawMaterial')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('recipe.qty')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('materials.packs')}</th>
            <th className="hidden px-3 py-2 font-semibold md:table-cell">{t('inventory.supplier')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('inventory.rateShort')}</th>
            <th className="px-3 py-2 text-right font-semibold">{t('recipe.cost')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.flatMap((m, i) => {
            const out = []
            if (i === 0 || rows[i - 1].groupId !== m.groupId) {
              out.push(
                <tr key={`g${m.groupId}`} className="bg-page/60">
                  <td colSpan={6} className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-brand">
                    {groupName(m.groupId)}
                  </td>
                </tr>,
              )
            }
            out.push(
              <tr key={m.productId} className="border-t border-surface-border">
                <td className="px-3 py-2">
                  <span lang="gu" className="font-gu font-semibold">{m.nameGu}</span>
                  {i18n.language !== 'gu' && <span className="ml-2 text-xs text-muted">{name(m)}</span>}
                </td>
                <td className="px-3 py-2 text-right font-semibold">{qty(m)}</td>
                <td className="px-3 py-2 text-right">{packs(m)}</td>
                <td className="hidden px-3 py-2 text-label md:table-cell">{supplier(m)}</td>
                <td className="px-3 py-2 text-right text-label">{rateText(m) ?? <span className="text-amber-700">{t('inventory.noRate')}</span>}</td>
                <td className="px-3 py-2 text-right font-semibold">{m.cost === null ? '—' : money(Math.round(m.cost))}</td>
              </tr>,
            )
            return out
          })}
        </tbody>
      </table>
    </Card>
  )
}
