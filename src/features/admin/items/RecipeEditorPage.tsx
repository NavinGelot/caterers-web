import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { useItems } from '@/api/items'
import { money, productMatches, useProducts, useUnits, type Product } from '@/api/inventory'
import { useLookups } from '@/api/lookups'
import { api } from '@/api/client'
import { baseQty, lineCost, useRecipe, useRecipeSummary, useSaveRecipe, type Recipe, type RecipeLine } from '@/api/recipes'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import { formatQty } from '@/lib/quantity'

interface Line extends Omit<RecipeLine, 'qty' | 'wastagePct'> {
  key: string
  /** as typed, '' while empty */
  qty: string
  wastagePct: string
}

let counter = 0
const key = () => `l${++counter}`
const toLines = (r: Recipe): Line[] =>
  r.lines.map((l) => ({ ...l, key: key(), qty: String(l.qty), wastagePct: l.wastagePct ? String(l.wastagePct) : '' }))
const fingerprint = (batch: string, notes: string, lines: Line[]) =>
  JSON.stringify([batch, notes.trim(), lines.map((l) => [l.productId, l.qty, l.unitId, l.wastagePct || '0', l.fixed])])

const cell =
  'w-full rounded-md border border-label/20 bg-white px-2 py-1.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm'

/** Admin → Dishes → Recipe: raw materials of one dish for a batch of persons, with the cost. */
export function RecipeEditorPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const itemId = Number(useParams().itemId)
  const { data: items } = useItems()
  const { data: products } = useProducts()
  const { data: units = [] } = useUnits()
  const { data: groups = [] } = useLookups('material-groups')
  const recipe = useRecipe(itemId)
  const save = useSaveRecipe()
  const item = items?.find((i) => i.id === itemId)

  const [batch, setBatch] = useState('100')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [savedFp, setSavedFp] = useState(fingerprint('100', '', []))
  const [loadedAt, setLoadedAt] = useState<string | null | undefined>(undefined)
  const [picker, setPicker] = useState(false)
  const [copyFrom, setCopyFrom] = useState(false)
  const [tried, setTried] = useState(false)
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null)
  const justSaved = useRef(false)

  // put the saved recipe into the editor once (and again after saving)
  if (recipe.data && loadedAt !== (recipe.data.updatedAt ?? null)) {
    const r = recipe.data
    const l = toLines(r)
    setBatch(String(r.batchPersons))
    setNotes(r.notes ?? '')
    setLines(l)
    setSavedFp(fingerprint(String(r.batchPersons), r.notes ?? '', l))
    setLoadedAt(r.updatedAt ?? null)
  }

  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units])
  const productById = useMemo(() => new Map((products ?? []).map((p) => [p.id, p])), [products])
  const dirty = fingerprint(batch, notes, lines) !== savedFp

  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (justSaved.current) return false
    return dirty && currentLocation.pathname !== nextLocation.pathname
  })

  const unitName = (id: number) => {
    const u = unitById.get(id)
    return u ? pickName(u, lang) : ''
  }
  /** units a raw material can be entered in: its own and those converting to it */
  const unitsFor = (p: Product | undefined) => units.filter((u) => p && u.baseCode === p.unitCode)

  const add = (p: Product) => {
    setLines((ls) => [...ls, { key: key(), productId: p.id, unitId: p.unitId, qty: '', wastagePct: '', fixed: false }])
    setPicker(false)
  }
  const update = (k: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)))

  // checks, shown after the first Save
  const batchOk = /^\d+$/.test(batch) && Number(batch) > 0
  const lineError = (l: Line) => {
    const q = Number(l.qty)
    if (l.qty.trim() === '' || !(q > 0)) return t('recipe.qtyNeeded')
    const w = l.wastagePct.trim() === '' ? 0 : Number(l.wastagePct)
    if (!(w >= 0 && w <= 100)) return t('recipe.wastageRule')
    return null
  }
  const hasErrors = !batchOk || lines.some((l) => lineError(l))

  // cost
  const parsed: (RecipeLine & { key: string })[] = lines.map((l) => ({
    key: l.key,
    productId: l.productId,
    unitId: l.unitId,
    fixed: l.fixed,
    qty: Number(l.qty) || 0,
    wastagePct: Number(l.wastagePct) || 0,
  }))
  const costOf = (l: RecipeLine) => lineCost(l, productById.get(l.productId), unitById)
  const scaledCost = parsed.filter((l) => !l.fixed).reduce((n, l) => n + (costOf(l) ?? 0), 0)
  const fixedCost = parsed.filter((l) => l.fixed).reduce((n, l) => n + (costOf(l) ?? 0), 0)
  const noRate = parsed.filter((l) => productById.get(l.productId)?.rate === null)
  const persons = batchOk ? Number(batch) : 0

  const doSave = async () => {
    setTried(true)
    setBanner(null)
    if (hasErrors) return
    try {
      await save.mutateAsync({
        itemId,
        batchPersons: Number(batch),
        notes,
        lines: parsed.map((l) => ({ productId: l.productId, qty: l.qty, unitId: l.unitId, wastagePct: l.wastagePct, fixed: l.fixed })),
      })
      justSaved.current = true
      setTimeout(() => (justSaved.current = false), 0)
      setTried(false)
      setBanner({ ok: true, text: lines.length ? t('recipe.saved') : t('recipe.removed') })
    } catch (e) {
      setBanner({ ok: false, text: apiErrorMessage(e, t) })
    }
  }

  if (recipe.isError) return <Card className="text-sm text-red-700">{t('errors.GENERIC')}</Card>
  if (!item || !products || recipe.isLoading) return <Card className="text-sm text-muted">{t('common.loading')}</Card>

  return (
    <>
      <div className="mb-1 text-sm">
        <Link to="/admin/items" className="text-brand underline">
          ← {t('items.title')}
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold text-brand">
          {t('recipe.title')}: <span lang="gu" className="font-gu">{item.nameGu}</span>
          {item.nameEn && <span className="ml-2 text-base font-normal text-muted">{item.nameEn}</span>}
        </h1>
        <span className={cn('text-xs', dirty ? 'text-amber-700' : 'text-green-700')}>
          {dirty ? t('order.unsaved') : recipe.data?.exists ? `✓ ${t('order.allSaved')}` : ''}
        </span>
        <Button variant="secondary" onClick={() => setCopyFrom(true)}>
          ⧉ {t('recipe.copyFrom')}
        </Button>
        <Button onClick={() => void doSave()} disabled={save.isPending || !dirty}>
          {save.isPending ? t('order.saving') : t('common.save')}
        </Button>
      </div>

      {banner && (
        <div
          role={banner.ok ? 'status' : 'alert'}
          className={cn(
            'mb-4 rounded-lg border px-4 py-2 text-sm',
            banner.ok ? 'border-green-300 bg-green-50 text-green-800' : 'border-red-300 bg-red-50 text-red-700',
          )}
        >
          {banner.ok ? '✓ ' : ''}
          {banner.text}
        </div>
      )}

      <Card className="space-y-4">
        <label className="flex flex-wrap items-center gap-2 text-sm font-medium text-label">
          {t('recipe.quantitiesFor')}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            aria-invalid={(tried && !batchOk) || undefined}
            className={cn(cell.replace('w-full ', ''), 'w-24', tried && !batchOk && 'border-red-500')}
          />
          {t('recipe.persons')}
        </label>

        {lines.length === 0 ? (
          <p className="rounded-lg bg-brand-soft/50 px-3 py-6 text-center text-sm text-muted">{t('recipe.empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-label">
                <tr>
                  <th className="pb-1 font-semibold">{t('recipe.rawMaterial')}</th>
                  <th className="w-28 pb-1 font-semibold">{t('recipe.qty')}</th>
                  <th className="w-32 pb-1 font-semibold">{t('recipe.unit')}</th>
                  <th className="w-24 pb-1 font-semibold">{t('recipe.wastage')}</th>
                  <th className="w-20 pb-1 text-center font-semibold" title={t('recipe.fixedHint')}>
                    {t('recipe.fixed')}
                  </th>
                  <th className="w-28 pb-1 text-right font-semibold">{t('recipe.cost')}</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {lines.map((l, i) => {
                  const p = productById.get(l.productId)
                  const err = tried ? lineError(l) : null
                  const cost = costOf(parsed[i])
                  return (
                    <tr key={l.key} className="border-t border-surface-border align-top">
                      <td className="py-2 pr-2">
                        <div lang="gu" className="font-gu font-semibold text-ink-900">{p?.nameGu ?? '?'}</div>
                        <div className="text-xs text-muted">{p ? [p.nameEn, p.active ? null : t('lookup.hidden')].filter(Boolean).join(' · ') : ''}</div>
                        {p && Number(l.qty) > 0 && (
                          <div className="text-xs text-brand">
                            → {t(l.fixed ? 'recipe.needsFixed' : 'recipe.needs', {
                              qty: formatQty(baseQty(parsed[i], unitById) * (1 + parsed[i].wastagePct / 100), p.unitCode, units, lang),
                              n: persons || '…',
                            })}
                            {parsed[i].wastagePct > 0 && ` (${t('recipe.inclWastage', { pct: parsed[i].wastagePct })})`}
                          </div>
                        )}
                        {err && <div className="text-xs text-red-600">{err}</div>}
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          value={l.qty}
                          aria-label={t('recipe.qtyOf', { name: p?.nameGu })}
                          onChange={(e) => update(l.key, { qty: e.target.value })}
                          className={cn(cell, err === t('recipe.qtyNeeded') && 'border-red-500')}
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <select
                          value={l.unitId}
                          aria-label={t('recipe.unitOf', { name: p?.nameGu })}
                          onChange={(e) => update(l.key, { unitId: Number(e.target.value) })}
                          className={cell}
                        >
                          {unitsFor(p).map((u) => (
                            <option key={u.id} value={u.id}>
                              {pickName(u, lang)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            step="any"
                            value={l.wastagePct}
                            placeholder="0"
                            aria-label={t('recipe.wastageOf', { name: p?.nameGu })}
                            onChange={(e) => update(l.key, { wastagePct: e.target.value })}
                            className={cell}
                          />
                          <span className="text-muted">%</span>
                        </div>
                      </td>
                      <td className="py-2 text-center">
                        <input
                          type="checkbox"
                          checked={l.fixed}
                          aria-label={t('recipe.fixedOf', { name: p?.nameGu })}
                          onChange={(e) => update(l.key, { fixed: e.target.checked })}
                          className="mt-2 h-4 w-4 accent-brand"
                        />
                      </td>
                      <td className="py-2 pl-2 text-right">
                        <div className="pt-1.5">{cost === null ? <span className="text-xs text-amber-700">{t('inventory.noRate')}</span> : money(Math.round(cost))}</div>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                          aria-label={t('recipe.removeLine', { name: p?.nameGu })}
                          className="mt-1 grid h-7 w-7 place-items-center rounded text-muted hover:bg-red-50 hover:text-red-600"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <Button variant="secondary" onClick={() => setPicker(true)}>
          + {t('recipe.addRawMaterial')}
        </Button>

        {lines.length > 0 && (
          <div className="grid gap-2 rounded-lg bg-brand-soft/60 p-3 text-sm sm:grid-cols-3">
            <div>
              <div className="text-xs text-muted">{t('recipe.costFor', { n: persons || '…' })}</div>
              <div className="text-lg font-semibold text-brand-strong">{money(Math.round(scaledCost))}</div>
            </div>
            <div>
              <div className="text-xs text-muted">{t('recipe.perPerson')}</div>
              <div className="text-lg font-semibold text-brand-strong">{persons ? money(Math.round((scaledCost / persons) * 100) / 100) : '—'}</div>
            </div>
            {fixedCost > 0 && (
              <div>
                <div className="text-xs text-muted">{t('recipe.fixedCost')}</div>
                <div className="text-lg font-semibold text-brand-strong">{money(Math.round(fixedCost))}</div>
              </div>
            )}
            {noRate.length > 0 && (
              <p className="text-xs text-amber-800 sm:col-span-3">
                ⚠ {t('recipe.noRateNames', { names: noRate.map((l) => productById.get(l.productId)?.nameGu).join(', '), count: noRate.length })}{' '}
                <Link to="/admin/products" className="underline">
                  {t('admin.nav.products')}
                </Link>
              </p>
            )}
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-sm font-medium text-label">{t('recipe.notes')}</span>
          <textarea
            value={notes}
            maxLength={1000}
            rows={2}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('recipe.notesHint')}
            className={cn(cell, 'py-2')}
          />
        </label>
        <p className="text-xs text-muted">{t('recipe.help')}</p>
      </Card>

      {picker && (
        <ProductPicker
          products={products.filter((p) => p.active && !lines.some((l) => l.productId === p.id))}
          groupName={(id) => {
            const g = groups.find((x) => x.id === id)
            return g ? pickName(g, lang) : ''
          }}
          unitName={unitName}
          onPick={add}
          onClose={() => setPicker(false)}
        />
      )}
      {copyFrom && (
        <CopyFromDialog
          exceptItemId={itemId}
          onClose={() => setCopyFrom(false)}
          onCopy={(r) => {
            setBatch(String(r.batchPersons))
            setLines(toLines(r))
            if (r.notes && !notes.trim()) setNotes(r.notes)
            setCopyFrom(false)
            setBanner({ ok: true, text: t('recipe.copied') })
          }}
        />
      )}
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title={t('order.leaveTitle')}
        message={t('order.leaveMessage')}
        confirmLabel={t('order.leave')}
        danger
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </>
  )
}

function ProductPicker({
  products,
  groupName,
  unitName,
  onPick,
  onClose,
}: {
  products: Product[]
  groupName: (id: number | null) => string
  unitName: (id: number) => string
  onPick: (p: Product) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const list = products.filter((p) => productMatches(p, q)).slice(0, 80)
  return (
    <Modal
      open
      title={t('recipe.addRawMaterial')}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      }
    >
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && list.length > 0) onPick(list[0])
        }}
        placeholder={t('inventory.search')}
        aria-label={t('inventory.search')}
        className={cn(cell, 'mb-3 py-2')}
      />
      {list.length === 0 && <p className="py-4 text-center text-sm text-muted">{t('inventory.noMatch')}</p>}
      <ul className="max-h-[55vh] divide-y divide-surface-border overflow-y-auto rounded-lg border border-surface-border">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full items-baseline justify-between gap-2 px-3 py-2 text-left hover:bg-brand-soft/50"
            >
              <span>
                <span lang="gu" className="font-gu font-semibold text-ink-900">{p.nameGu}</span>
                <span className="ml-2 text-xs text-muted">{p.nameEn}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">
                {groupName(p.groupId)} · {unitName(p.unitId)}
                {p.rate !== null ? ` · ${money(p.rate)}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

function CopyFromDialog({ exceptItemId, onCopy, onClose }: { exceptItemId: number; onCopy: (r: Recipe) => void; onClose: () => void }) {
  const { t } = useTranslation()
  const { data: summary } = useRecipeSummary()
  const { data: items = [] } = useItems()
  const [q, setQ] = useState('')
  const [error, setError] = useState<string | null>(null)
  const withRecipe = items.filter(
    (i) => i.id !== exceptItemId && summary?.has(i.id) && [i.nameGu, i.nameHi, i.nameEn].some((s) => s?.toLowerCase().includes(q.trim().toLowerCase())),
  )
  const pick = async (id: number) => {
    try {
      onCopy((await api.get<Recipe>(`/items/${id}/recipe`)).data)
    } catch (e) {
      setError(apiErrorMessage(e, t))
    }
  }
  return (
    <Modal
      open
      title={t('recipe.copyFrom')}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      }
    >
      <p className="mb-2 text-sm text-muted">{t('recipe.copyHint')}</p>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('items.searchPlaceholder')}
        aria-label={t('items.searchPlaceholder')}
        className={cn(cell, 'mb-3 py-2')}
      />
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      {withRecipe.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t('recipe.noneToCopy')}</p>
      ) : (
        <ul className="max-h-[50vh] divide-y divide-surface-border overflow-y-auto rounded-lg border border-surface-border">
          {withRecipe.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => void pick(i.id)} className="flex w-full justify-between gap-2 px-3 py-2 text-left hover:bg-brand-soft/50">
                <span lang="gu" className="font-gu font-semibold">{i.nameGu}</span>
                <span className="text-xs text-muted">{t('recipe.lines', { count: summary?.get(i.id) ?? 0 })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

