import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import {
  money,
  productMatches,
  qty,
  useDeleteProduct,
  useProducts,
  useSaveProduct,
  useSuppliers,
  useUnits,
  type Product,
} from '@/api/inventory'
import { useLookups } from '@/api/lookups'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import { ProductFormDialog } from './ProductFormDialog'

type Dialog = { kind: 'add' } | { kind: 'edit'; product: Product } | { kind: 'delete'; product: Product } | null

/** Admin → Raw materials: search in any language, group chips, unit / pack / rate, add / edit / hide / delete. */
export function ProductsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { data: products, isLoading, isError, refetch } = useProducts()
  const { data: groups = [] } = useLookups('material-groups')
  const { data: units = [] } = useUnits()
  const { data: suppliers = [] } = useSuppliers()
  const save = useSaveProduct()
  const del = useDeleteProduct()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<'all' | 'none' | 'norate' | number>('all')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units])
  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups])
  const supplierById = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers])

  const counts = useMemo(() => {
    const m = new Map<string | number, number>([['all', products?.length ?? 0], ['norate', 0]])
    for (const p of products ?? []) {
      m.set(p.groupId ?? 'none', (m.get(p.groupId ?? 'none') ?? 0) + 1)
      if (p.rate === null) m.set('norate', (m.get('norate') ?? 0) + 1)
    }
    return m
  }, [products])

  const visible = useMemo(
    () =>
      (products ?? []).filter(
        (p) =>
          productMatches(p, query) &&
          (group === 'all' ||
            (group === 'none' ? p.groupId === null : group === 'norate' ? p.rate === null : p.groupId === group)),
      ),
    [products, query, group],
  )

  const unitName = (id: number | null) => {
    const u = id !== null ? unitById.get(id) : undefined
    return u ? pickName(u, lang) : ''
  }
  const packText = (p: Product) =>
    p.purchaseUnitId === null ? '—' : `${unitName(p.purchaseUnitId)} = ${qty(p.purchaseSize)} ${unitName(p.unitId)}`
  const rateText = (p: Product) => (p.rate === null ? null : `${money(p.rate)} / ${unitName(p.unitId)}`)

  const toggle = (p: Product, active: boolean) =>
    save.mutate(
      { ...p, nameHi: p.nameHi ?? '', nameEn: p.nameEn ?? '', rateFrom: null, active },
      { onSuccess: () => setNotice(t(active ? 'inventory.nowInUse' : 'inventory.nowHidden', { name: p.nameGu })) },
    )

  const chip = (key: typeof group, label: string, count: number | undefined) => (
    <button
      key={String(key)}
      type="button"
      aria-pressed={group === key}
      onClick={() => setGroup(key)}
      className={cn(
        'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm',
        group === key ? 'bg-brand font-medium text-on-brand' : 'bg-brand-soft text-brand',
      )}
    >
      {label} <span className="opacity-70">{count ?? 0}</span>
    </button>
  )

  return (
    <>
      <PageHeader
        title={t('admin.nav.products')}
        actions={<Button onClick={() => setDialog({ kind: 'add' })}>+ {t('inventory.add')}</Button>}
      />
      <p className="-mt-2 mb-4 text-sm text-muted">
        {t('inventory.pageHint')}{' '}
        <Link to="/admin/material-groups" className="text-brand underline">
          {t('admin.nav.materialGroups')}
        </Link>
        {' · '}
        <Link to="/admin/suppliers" className="text-brand underline">
          {t('admin.nav.suppliers')}
        </Link>
      </p>

      <div className="mb-4 space-y-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('inventory.search')}
          aria-label={t('inventory.search')}
          className="w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
        />
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {chip('all', t('items.all'), counts.get('all'))}
          {groups.map((g) => chip(g.id, pickName(g, lang), counts.get(g.id)))}
          {(counts.get('none') ?? 0) > 0 && chip('none', t('inventory.noGroup'), counts.get('none'))}
          {(counts.get('norate') ?? 0) > 0 && chip('norate', `⚠ ${t('inventory.noRate')}`, counts.get('norate'))}
        </div>
      </div>

      <div aria-live="polite">
        {notice && <div className="mb-3 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">✓ {notice}</div>}
      </div>

      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}

      {products && (
        <>
          <p className="mb-2 text-sm text-muted">{t('inventory.showing', { count: visible.length, total: products.length })}</p>
          {visible.length === 0 ? (
            <Card className="py-10 text-center text-sm text-muted">{t('inventory.noMatch')}</Card>
          ) : (
            <>
              <Card className="hidden overflow-hidden p-0 lg:block">
                <table className="w-full text-sm">
                  <thead className="bg-brand-soft text-left text-label">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.name')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.group')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.pack')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.rateShort')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.supplier')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('inventory.inUse')}</th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((p) => (
                      <tr key={p.id} className={cn('border-t border-surface-border', !p.active && 'text-muted')}>
                        <td className="px-4 py-2.5">
                          <div lang="gu" className={cn('font-gu font-semibold', p.active ? 'text-ink-900' : 'opacity-60')}>
                            {p.nameGu}
                          </div>
                          <div className="text-xs text-muted">
                            <span lang="hi" className="font-hi">{p.nameHi ?? '—'}</span> · {p.nameEn ?? '—'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-label">{p.groupId !== null ? pickName(groupById.get(p.groupId) ?? { nameGu: '—', nameHi: null, nameEn: null }, lang) : '—'}</td>
                        <td className="px-4 py-2.5 text-label">{packText(p)}</td>
                        <td className="px-4 py-2.5">
                          {rateText(p) ?? <span className="text-amber-700">{t('inventory.noRate')}</span>}
                        </td>
                        <td className="px-4 py-2.5 text-label">{p.supplierId !== null ? supplierById.get(p.supplierId)?.name : '—'}</td>
                        <td className="px-4 py-2.5">
                          <Switch checked={p.active} onChange={(v) => toggle(p, v)} label={t('inventory.inUseToggle', { name: p.nameGu })} disabled={save.isPending} />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', product: p })}>
                              {t('common.edit')}
                            </Button>
                            <Button variant="dangerGhost" onClick={() => setDialog({ kind: 'delete', product: p })}>
                              {t('common.delete')}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              <ul className="space-y-2 lg:hidden">
                {visible.map((p) => (
                  <li key={p.id}>
                    <Card className="space-y-2 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className={cn('min-w-0', !p.active && 'opacity-60')}>
                          <div lang="gu" className="font-gu text-base font-semibold text-ink-900">{p.nameGu}</div>
                          <div className="text-sm text-label">
                            <span lang="hi" className="font-hi">{p.nameHi ?? '—'}</span>
                            <span className="mx-1.5 text-muted">·</span>
                            {p.nameEn ?? '—'}
                          </div>
                          <div className="mt-1 text-sm">
                            {rateText(p) ?? <span className="text-amber-700">{t('inventory.noRate')}</span>}
                            {p.purchaseUnitId !== null && <span className="text-muted"> · {packText(p)}</span>}
                          </div>
                        </div>
                        <Switch checked={p.active} onChange={(v) => toggle(p, v)} label={t('inventory.inUseToggle', { name: p.nameGu })} disabled={save.isPending} />
                      </div>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', product: p })}>
                          {t('common.edit')}
                        </Button>
                        <Button variant="dangerGhost" onClick={() => setDialog({ kind: 'delete', product: p })}>
                          {t('common.delete')}
                        </Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <ProductFormDialog
          product={dialog.kind === 'edit' ? dialog.product : null}
          groups={groups}
          units={units}
          suppliers={suppliers}
          defaultGroupId={typeof group === 'number' ? group : null}
          onClose={() => setDialog(null)}
          onSaved={(m) => {
            setDialog(null)
            setNotice(m)
          }}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title={t('inventory.deleteTitle')}
        message={dialog?.kind === 'delete' ? t('inventory.deleteConfirm', { name: dialog.product.nameGu }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() =>
          dialog?.kind === 'delete' &&
          del.mutate(dialog.product.id, {
            onSuccess: () => {
              setNotice(t('inventory.deleted', { name: dialog.product.nameGu }))
              setDialog(null)
            },
          })
        }
        onClose={() => {
          setDialog(null)
          del.reset()
        }}
      />
    </>
  )
}
