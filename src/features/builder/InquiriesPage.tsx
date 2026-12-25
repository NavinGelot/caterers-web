import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  useDeleteInquiry,
  useInquiries,
  useNewInquiryCount,
  useSetInquiryStatus,
  type Inquiry,
  type InquiryStatus,
} from '@/api/inquiries'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { formatMobile } from '@/lib/mobile'
import { pickName } from '@/lib/names'

const LOCALE: Record<string, string> = { gu: 'gu-IN', hi: 'hi-IN', en: 'en-IN' }
const FILTERS: Array<InquiryStatus | null> = ['NEW', 'CALLED', null]

/** People who sent the form on the public website: call them, then mark them as called. */
export function InquiriesPage() {
  const { t, i18n } = useTranslation()
  const [filter, setFilter] = useState<InquiryStatus | null>('NEW')
  const { data: inquiries, isLoading, isError, refetch } = useInquiries(filter)
  const { data: newCount } = useNewInquiryCount()
  const setStatus = useSetInquiryStatus()
  const del = useDeleteInquiry()
  const [toDelete, setToDelete] = useState<Inquiry | null>(null)

  const when = (iso: string) =>
    new Intl.DateTimeFormat(LOCALE[i18n.language] ?? 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(iso))
  const occasion = (i: Inquiry) =>
    i.typeGu ? pickName({ nameGu: i.typeGu, nameHi: i.typeHi, nameEn: i.typeEn }, i18n.language) : t('inquiries.noOccasion')

  return (
    <>
      <PageHeader title={t('inquiries.title')} />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((s) => (
          <button
            key={s ?? 'all'}
            type="button"
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
            className={cn(
              'whitespace-nowrap rounded-full px-3 py-1.5 text-sm',
              filter === s ? 'bg-brand text-on-brand font-medium' : 'bg-brand-soft text-brand',
            )}
          >
            {s ? t(`inquiries.status.${s}`) : t('items.all')}
            {s === 'NEW' && newCount ? ` (${newCount})` : ''}
          </button>
        ))}
      </div>

      {setStatus.error && (
        <div className="mb-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {apiErrorMessage(setStatus.error, t)}
        </div>
      )}
      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}
      {inquiries?.length === 0 && (
        <Card className="py-12 text-center text-muted">{t(filter === 'NEW' ? 'inquiries.noNew' : 'inquiries.empty')}</Card>
      )}

      {inquiries && inquiries.length > 0 && (
        <ul className="space-y-2">
          {inquiries.map((i) => (
            <li key={i.id}>
              <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-gu text-base font-semibold break-words text-ink-900">{i.name ?? t('inquiries.noName')}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium',
                        i.status === 'NEW' ? 'bg-gold-100 text-brown-800' : 'bg-green-100 text-green-800',
                      )}
                    >
                      {t(`inquiries.status.${i.status}`)}
                    </span>
                  </div>
                  <a href={`tel:+91${i.mobile}`} className="inline-block py-1 text-lg font-semibold text-brand-strong hover:underline">
                    {formatMobile(i.mobile)}
                  </a>
                  <div className="flex flex-wrap gap-x-3 text-sm text-label">
                    <span>{occasion(i)}</span>
                    <span className="text-muted">{when(i.createdAt)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  <Button
                    variant="secondary"
                    disabled={setStatus.isPending}
                    onClick={() => setStatus.mutate({ id: i.id, status: i.status === 'NEW' ? 'CALLED' : 'NEW' })}
                  >
                    {t(i.status === 'NEW' ? 'inquiries.markCalled' : 'inquiries.markNew')}
                  </Button>
                  <Button variant="dangerGhost" onClick={() => setToDelete(i)}>
                    {t('common.delete')}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={t('inquiries.deleteTitle')}
        message={toDelete ? t('inquiries.deleteConfirm', { who: toDelete.name ?? formatMobile(toDelete.mobile) }) : ''}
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
