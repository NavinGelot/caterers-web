import { useDeferredValue, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  ORDER_STATUSES,
  formatDate,
  useDeleteOrder,
  useDuplicateOrder,
  useOrders,
  type OrderStatus,
  type OrderSummary,
} from '@/api/orders'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { StatusBadge } from './editor/StatusBadge'

/** Orders list: search (party, locality, mobile, order number), status filter, open / copy / delete. */
export function OrdersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [status, setStatus] = useState<OrderStatus | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  // a "to" before "from" would match nothing – treat it as the same day
  const effectiveTo = from && to && to < from ? from : to
  const { data: orders, isLoading, isError, refetch } = useOrders(deferredQuery, status, from, effectiveTo)
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const duplicate = useDuplicateOrder()
  const del = useDeleteOrder()
  const [toDelete, setToDelete] = useState<OrderSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const copy = async (o: OrderSummary) => {
    try {
      const created = await duplicate.mutateAsync(o.id)
      navigate(`/app/orders/${created.id}`)
    } catch (e) {
      setError(apiErrorMessage(e, t))
    }
  }

  const dates = (o: OrderSummary) =>
    !o.firstDate ? '—' : o.firstDate === o.lastDate ? formatDate(o.firstDate) : `${formatDate(o.firstDate)} → ${formatDate(o.lastDate)}`

  const canDelete = (o: OrderSummary) => o.status === 'DRAFT' || o.status === 'CANCELLED'

  return (
    <>
      <PageHeader
        title={t('builder.orders.title')}
        actions={<Button onClick={() => navigate('/app/orders/new')}>+ {t('builder.orders.create')}</Button>}
      />

      <div className="mb-4 space-y-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('order.searchPlaceholder')}
          aria-label={t('order.searchPlaceholder')}
          className="w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
        />
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1">
            <span className="block text-xs font-medium text-label">{t('order.fromDate')}</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-label/20 bg-white px-3 py-2 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-xs font-medium text-label">{t('order.toDate')}</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-label/20 bg-white px-3 py-2 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
            />
          </label>
          <button
            type="button"
            aria-pressed={from === today && !to}
            onClick={() => {
              setFrom(today)
              setTo('')
            }}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm',
              from === today && !to ? 'bg-brand text-on-brand font-medium' : 'bg-brand-soft text-brand',
            )}
          >
            {t('order.upcoming')}
          </button>
          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom('')
                setTo('')
              }}
              className="rounded-md px-2 py-1.5 text-sm text-muted hover:bg-brand-soft"
            >
              ✕ {t('order.clearDates')}
            </button>
          )}
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {[null, ...ORDER_STATUSES].map((s) => (
            <button
              key={s ?? 'all'}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm',
                status === s ? 'bg-brand text-on-brand font-medium' : 'bg-brand-soft text-brand',
              )}
            >
              {s ? t(`status.${s}`) : t('items.all')}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mb-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}

      {orders && orders.length === 0 && (
        <Card className="py-12 text-center">
          <p className="text-muted">{query || status || from || to ? t('order.noMatch') : t('builder.orders.empty')}</p>
        </Card>
      )}

      {orders && orders.length > 0 && (
        <ul className="space-y-2">
          {orders.map((o) => (
            <li key={o.id}>
              <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                <Link to={`/app/orders/${o.id}`} className="min-w-0 flex-1 rounded-md hover:opacity-90">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-gu text-base font-semibold text-ink-900">{o.partyName}</span>
                    {o.locality && <span className="text-sm text-muted">{o.locality}</span>}
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-label">
                    <span>📅 {dates(o)}</span>
                    <span>{t('order.functionCount', { count: o.functionCount })}</span>
                    <span>{t('order.personsShort', { n: o.totalPersons })}</span>
                    <span className="text-muted">{o.orderNo}</span>
                  </div>
                </Link>
                <div className="flex shrink-0 gap-1">
                  <Button variant="secondary" onClick={() => navigate(`/app/orders/${o.id}`)}>
                    {t('order.open')}
                  </Button>
                  <Button variant="ghost" onClick={() => copy(o)} disabled={duplicate.isPending} title={t('order.copyOrderHint')}>
                    ⧉ {t('order.copy')}
                  </Button>
                  {canDelete(o) && (
                    <Button variant="dangerGhost" onClick={() => setToDelete(o)}>
                      {t('common.delete')}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={t('order.deleteTitle')}
        message={toDelete ? t('order.deleteConfirm', { name: toDelete.partyName, no: toDelete.orderNo }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
        onClose={() => {
          del.reset()
          setToDelete(null)
        }}
      />
    </>
  )
}
