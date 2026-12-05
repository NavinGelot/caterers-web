import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { formatDate } from '@/api/orders'
import { useDashboard, type UpcomingFunction } from '@/api/reports'
import { pickNames } from '@/lib/names'
import { cn } from '@/lib/cn'
import { StatusBadge } from './editor/StatusBadge'

const LOCALE: Record<string, string> = { gu: 'gu-IN', hi: 'hi-IN', en: 'en-IN' }
const num = (n: number) => n.toLocaleString('en-IN')

/** Simple, high-level reports: what is coming up, how busy each month was, which dishes are ordered most. */
export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [year, setYear] = useState<number | null>(null)
  const { data, isLoading, isError, refetch } = useDashboard(year)

  if (isLoading) return <Card className="text-sm text-muted">{t('common.loading')}</Card>
  if (isError || !data)
    return (
      <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
        {t('errors.GENERIC')}
        <Button variant="secondary" onClick={() => refetch()}>
          {t('common.retry')}
        </Button>
      </Card>
    )

  const { cards } = data
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(LOCALE[lang] ?? 'en-IN', { month: 'long' }).format(new Date(2000, m - 1, 1))
  const maxPersons = Math.max(1, ...data.months.map((m) => m.persons))
  const yearTotal = data.months.reduce(
    (a, m) => ({ functions: a.functions + m.functions, persons: a.persons + m.persons }),
    { functions: 0, persons: 0 },
  )
  const maxTimes = Math.max(1, ...data.topDishes.map((d) => d.times))

  return (
    <>
      <PageHeader title={t('reports.title')} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('reports.next7')} value={t('reports.functions', { count: cards.functionsNext7 })} sub={t('reports.persons', { n: num(cards.personsNext7) })} />
        <Stat label={t('reports.next30')} value={t('reports.functions', { count: cards.functionsNext30 })} sub={t('reports.persons', { n: num(cards.personsNext30) })} />
        <Stat label={t('reports.waiting')} value={num(cards.waiting)} sub={t('reports.waitingHint')} warn={cards.waiting > 0} />
        <Stat label={t('reports.confirmed')} value={num(cards.confirmed)} sub={t('reports.confirmedHint')} />
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-ink-900">{t('reports.upcomingTitle')}</h2>
        {data.upcoming.length === 0 ? (
          <Card className="py-8 text-center text-sm text-muted">{t('reports.noUpcoming')}</Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-brand-soft text-left text-label">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('reports.date')}</th>
                  <th className="px-3 py-2 font-semibold">{t('reports.party')}</th>
                  <th className="hidden px-3 py-2 font-semibold sm:table-cell">{t('reports.function')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('reports.personsCol')}</th>
                </tr>
              </thead>
              <tbody>
                {data.upcoming.map((f, i) => (
                  <tr key={`${f.orderId}-${f.date}-${i}`} className="border-t border-surface-border">
                    <td className="whitespace-nowrap px-3 py-2">
                      <div className="font-medium">{formatDate(f.date)}</div>
                      <div className="text-xs text-muted">{dayLabel(f.date, data.today, lang, t)}</div>
                    </td>
                    <td className="px-3 py-2">
                      <Link to={`/app/orders/${f.orderId}`} className="font-gu font-semibold text-brand-strong hover:underline">
                        {party(f, lang)}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        <StatusBadge status={f.status} />
                        <span className="whitespace-nowrap">{f.orderNo}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-label sm:hidden">{functionName(f, lang)}</div>
                    </td>
                    <td className="hidden px-3 py-2 text-label sm:table-cell">{functionName(f, lang) || '—'}</td>
                    <td className="px-3 py-2 text-right font-semibold">{num(f.persons)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-2 text-lg font-semibold text-ink-900">{t('reports.yearTitle')}</h2>
        {data.years.map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={data.year === y}
            onClick={() => setYear(y)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm',
              data.year === y ? 'bg-brand text-on-brand font-medium' : 'bg-brand-soft text-brand',
            )}
          >
            {y}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h3 className="mb-2 font-semibold text-label">{t('reports.perMonth', { year: data.year })}</h3>
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-brand-soft text-left text-label">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('reports.month')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('reports.ordersCol')}</th>
                  <th className="px-3 py-2 text-right font-semibold">{t('reports.functionsCol')}</th>
                  <th className="px-3 py-2 font-semibold">{t('reports.personsCol')}</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.month} className={cn('border-t border-surface-border', m.functions === 0 && 'text-muted')}>
                    <td className="px-3 py-1.5">{monthName(m.month)}</td>
                    <td className="px-3 py-1.5 text-right">{m.orders || '—'}</td>
                    <td className="px-3 py-1.5 text-right">{m.functions || '—'}</td>
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 flex-1 rounded-full bg-page">
                          <div className="h-2.5 rounded-full bg-brand" style={{ width: `${(m.persons / maxPersons) * 100}%` }} />
                        </div>
                        <span className="w-16 text-right font-medium">{m.persons ? num(m.persons) : '—'}</span>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-surface-border font-semibold">
                  <td className="px-3 py-2">{t('reports.total')}</td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2 text-right">{num(yearTotal.functions)}</td>
                  <td className="px-3 py-2 text-right">{num(yearTotal.persons)}</td>
                </tr>
              </tbody>
            </table>
          </Card>
          <p className="mt-1 text-xs text-muted">{t('reports.monthHint')}</p>
        </section>

        <section>
          <h3 className="mb-2 font-semibold text-label">{t('reports.topDishes', { year: data.year })}</h3>
          {data.topDishes.length === 0 ? (
            <Card className="py-8 text-center text-sm text-muted">{t('reports.noDishes')}</Card>
          ) : (
            <Card className="p-0">
              <ol>
                {data.topDishes.map((d, i) => (
                  <li key={d.itemId} className="flex items-center gap-3 border-t border-surface-border px-3 py-2 text-sm first:border-t-0">
                    <span className="w-5 text-right text-muted">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-gu font-semibold">{pickNames(d.name, lang)}</div>
                      <div className="mt-1 h-1.5 rounded-full bg-page">
                        <div className="h-1.5 rounded-full bg-brand/70" style={{ width: `${(d.times / maxTimes) * 100}%` }} />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{t('reports.times', { count: d.times })}</div>
                      <div className="text-xs text-muted">{t('reports.persons', { n: num(d.persons) })}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          <p className="mt-1 text-xs text-muted">{t('reports.topHint')}</p>
        </section>
      </div>
    </>
  )
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <Card className="p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className={cn('text-xl font-semibold sm:text-2xl', warn ? 'text-amber-700' : 'text-brand-strong')}>{value}</div>
      <div className="text-xs text-label">{sub}</div>
    </Card>
  )
}

function party(f: UpcomingFunction, lang: string) {
  if (lang === 'gu' && f.partyNameGu) return f.partyNameGu
  if (lang === 'hi' && f.partyNameHi) return f.partyNameHi
  return f.partyName
}

function functionName(f: UpcomingFunction, lang: string) {
  return [f.customTitle || pickNames(f.typeName, lang), pickNames(f.timeName, lang)].filter(Boolean).join(' · ')
}

function dayLabel(date: string, today: string, lang: string, t: (k: string) => string) {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)
  if (days === 0) return t('reports.today')
  if (days === 1) return t('reports.tomorrow')
  return new Intl.DateTimeFormat(LOCALE[lang] ?? 'en-IN', { weekday: 'long', timeZone: 'UTC' }).format(new Date(date))
}
