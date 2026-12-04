import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  openPagesPdf,
  useActivatePages,
  useDeletePages,
  usePageImage,
  usePagesVersions,
  useUploadPages,
  type PagesPosition,
  type PagesVersion,
} from '@/api/constantPages'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'

/** Admin → Constant pages: the pages before and after the menu in every customer PDF. */
export function ConstantPagesPage() {
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = usePagesVersions()
  return (
    <>
      <PageHeader title={t('admin.nav.constantPages')} />
      <p className="-mt-2 mb-5 text-sm text-muted">{t('pages.intro')}</p>
      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}
      {data && (
        <div className="space-y-6">
          <PositionCard position="FRONT" versions={data.filter((v) => v.position === 'FRONT')} />
          <PositionCard position="BACK" versions={data.filter((v) => v.position === 'BACK')} />
        </div>
      )}
    </>
  )
}

function PositionCard({ position, versions }: { position: PagesPosition; versions: PagesVersion[] }) {
  const { t, i18n } = useTranslation()
  const upload = useUploadPages()
  const activate = useActivatePages()
  const del = useDeletePages()
  const input = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState<{ ok: string; warn?: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<PagesVersion | null>(null)
  const current = versions.find((v) => v.active)
  const earlier = versions.filter((v) => !v.active)
  const key = position === 'FRONT' ? 'front' : 'back'

  const when = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language === 'en' ? 'en-IN' : `${i18n.language}-IN`, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      numberingSystem: 'latn',
    })
  const size = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
  const details = (v: PagesVersion) =>
    [t('pdf.pages', { count: v.pageCount }), size(v.sizeBytes), when(v.uploadedAt), v.uploadedByName].filter(Boolean).join(' · ')

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNotice(null)
    setError(null)
    if (file.size > 20 * 1024 * 1024) {
      setError(t('errors.FILE_TOO_BIG'))
      return
    }
    try {
      const r = await upload.mutateAsync({ position, file })
      setNotice({
        ok: t('pages.uploaded', { name: r.version.fileName, count: r.version.pageCount }),
        warn: r.notA4Pages.length ? t('pages.notA4', { pages: r.notA4Pages.join(', '), count: r.notA4Pages.length }) : undefined,
      })
    } catch (e) {
      setError(apiErrorMessage(e, t))
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  const switchTo = (v: PagesVersion) => {
    setNotice(null)
    setError(null)
    activate.mutate(v.id, {
      onSuccess: () => setNotice({ ok: t('pages.switched', { name: v.fileName }) }),
      onError: (e) => setError(apiErrorMessage(e, t)),
    })
  }

  const view = (id: number) => openPagesPdf(id).catch((e) => setError(apiErrorMessage(e, t)))

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-brand">{t(`pages.${key}Title`)}</h2>
          <p className="text-sm text-muted">{t(`pages.${key}Hint`)}</p>
        </div>
        <div className="flex gap-2">
          {current && (
            <Button variant="secondary" onClick={() => void view(current.id)}>
              {t('pages.view')}
            </Button>
          )}
          <Button onClick={() => input.current?.click()} disabled={upload.isPending}>
            {upload.isPending ? t('pages.uploading') : `⬆ ${t('pages.replace')}`}
          </Button>
          <input
            ref={input}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            aria-label={t(`pages.${key}Upload`)}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
      </div>

      <div aria-live="polite" className="space-y-2">
        {notice && (
          <div className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">✓ {notice.ok}</div>
        )}
        {notice?.warn && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">⚠ {notice.warn}</div>
        )}
        {error && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {current ? (
        <div>
          <div className="mb-2 text-sm">
            <span className="mr-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">{t('pages.inUse')}</span>
            <span className="font-medium text-label">{current.fileName}</span>
            <span className="text-muted"> · {details(current)}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: current.pageCount }, (_, i) => (
              <PageThumb key={i} id={current.id} page={i + 1} />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-red-700">{t('pages.none')}</p>
      )}

      {earlier.length > 0 && (
        <details className="rounded-lg border border-surface-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-label">
            {t('pages.earlier', { count: earlier.length })}
          </summary>
          <ul className="divide-y divide-surface-border border-t border-surface-border">
            {earlier.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-label">{v.fileName}</div>
                  <div className="text-xs text-muted">
                    {details(v)}
                    {v.usedByPdfs > 0 && ` · ${t('pages.usedBy', { count: v.usedByPdfs })}`}
                  </div>
                </div>
                <Button variant="ghost" onClick={() => void view(v.id)}>
                  {t('pages.view')}
                </Button>
                <Button variant="secondary" onClick={() => switchTo(v)} disabled={activate.isPending}>
                  {t('pages.useThis')}
                </Button>
                {v.usedByPdfs === 0 && (
                  <Button variant="dangerGhost" onClick={() => setToDelete(v)}>
                    {t('common.delete')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={t('pages.deleteTitle')}
        message={toDelete ? t('pages.deleteConfirm', { name: toDelete.fileName }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              setNotice({ ok: t('pages.deleted', { name: toDelete.fileName }) })
              setToDelete(null)
            },
          })
        }
        onClose={() => {
          setToDelete(null)
          del.reset()
        }}
      />
    </Card>
  )
}

function PageThumb({ id, page }: { id: number; page: number }) {
  const { t } = useTranslation()
  const { data: src, isError } = usePageImage(id, page)
  return (
    <figure className="w-24 sm:w-28">
      <div
        className={cn(
          'aspect-[210/297] overflow-hidden rounded border border-surface-border bg-white shadow-sm',
          !src && 'animate-pulse bg-brand-soft/60',
        )}
      >
        {src && <img src={src} alt={t('pages.pageN', { n: page })} className="h-full w-full object-cover" />}
        {isError && <span className="grid h-full place-items-center text-xs text-muted">—</span>}
      </div>
      <figcaption className="mt-1 text-center text-xs text-muted">{t('pages.pageN', { n: page })}</figcaption>
    </figure>
  )
}
