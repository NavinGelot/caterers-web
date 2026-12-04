import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { downloadPdf, generatePdf, useInvalidatePdfHistory, usePdfHistory } from '@/api/pdfs'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { PDF_LANGUAGES, type PdfLanguage } from '../preview/types'
import type { Draft } from './draft'
import type { MenuData } from './useMenuData'

interface Props {
  orderId: number
  draft: Draft
  data: MenuData
  initialLang: PdfLanguage
  /** unsaved changes are saved first; resolves false when saving failed */
  dirty: boolean
  save: () => Promise<boolean>
  onClose: () => void
}

/**
 * Download the customer PDF: pick the language, see what would print in Gujarati because a
 * translation is missing, and get earlier PDFs again.
 */
export function PdfDialog({ orderId, draft, data, initialLang, dirty, save, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const [lang, setLang] = useState<PdfLanguage>(initialLang)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const history = usePdfHistory(orderId)
  const refreshHistory = useInvalidatePdfHistory()

  // names without a translation in the chosen language are printed in Gujarati
  const missing = useMemo(() => {
    if (lang === 'gu') return []
    const field = lang === 'hi' ? 'nameHi' : 'nameEn'
    const names = new Set<string>()
    for (const fn of draft.functions) {
      const type = fn.functionTypeId !== null ? data.typeById.get(fn.functionTypeId) : undefined
      if (type && !fn.customTitle.trim() && !type[field]) names.add(type.nameGu)
      const time = fn.timeOfDayId !== null ? data.timeById.get(fn.timeOfDayId) : undefined
      if (time && !time[field]) names.add(time.nameGu)
      for (const s of fn.sections) {
        const cat = s.categoryId !== null ? data.categoryById.get(s.categoryId) : undefined
        if (cat && !cat[field]) names.add(cat.nameGu)
        for (const l of s.lines) {
          const item = data.itemById.get(l.itemId)
          if (item && !item[field]) names.add(item.nameGu)
        }
      }
    }
    return [...names]
  }, [lang, draft, data])

  const make = async () => {
    setError(null)
    setDone(null)
    setBusy(true)
    try {
      if (dirty && !(await save())) {
        setError(t('pdf.saveFailed'))
        return
      }
      const name = await generatePdf(orderId, lang)
      setDone(name)
      void refreshHistory(orderId)
    } catch (e) {
      setError(apiErrorMessage(e, t))
    } finally {
      setBusy(false)
    }
  }

  const again = async (pdfId: number) => {
    setError(null)
    try {
      await downloadPdf(orderId, pdfId)
    } catch (e) {
      setError(apiErrorMessage(e, t))
    }
  }

  const when = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language === 'en' ? 'en-IN' : `${i18n.language}-IN`, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      numberingSystem: 'latn',
    })

  return (
    <Modal
      open
      title={t('pdf.title')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.close')}
          </Button>
          <Button onClick={() => void make()} disabled={busy}>
            {busy ? t('pdf.making') : `⬇ ${t('pdf.download')}`}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 text-sm font-medium text-label">{t('pdf.language')}</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('pdf.language')}>
            {PDF_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                role="radio"
                aria-checked={lang === l.code}
                onClick={() => setLang(l.code)}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-sm font-semibold',
                  lang === l.code ? 'border-brand bg-brand text-on-brand' : 'border-surface-border bg-white text-brand hover:border-brand',
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">{t('pdf.fixedPagesNote')}</p>
        </div>

        {missing.length > 0 && (
          <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <p className="font-medium">{t('pdf.missingTitle', { count: missing.length })}</p>
            <p className="mt-1 font-gu" lang="gu">
              {missing.slice(0, 12).join(', ')}
              {missing.length > 12 ? ` … +${missing.length - 12}` : ''}
            </p>
            <p className="mt-1 text-xs">{t('pdf.missingHint')}</p>
          </div>
        )}

        {dirty && <p className="text-sm text-amber-700">{t('pdf.willSave')}</p>}
        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
            ✓ {t('pdf.done', { name: done })}
          </p>
        )}

        <div>
          <div className="mb-1.5 text-sm font-medium text-label">{t('pdf.history')}</div>
          {history.isLoading && <p className="text-xs text-muted">{t('common.loading')}</p>}
          {history.data && history.data.length === 0 && <p className="text-xs text-muted">{t('pdf.noHistory')}</p>}
          {history.data && history.data.length > 0 && (
            <ul className="max-h-48 divide-y divide-surface-border overflow-y-auto rounded-lg border border-surface-border bg-white">
              {history.data.map((p) => (
                <li key={p.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="w-16 shrink-0 font-semibold text-brand">
                    {PDF_LANGUAGES.find((l) => l.code === p.language)?.label}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-muted">
                    {when(p.createdAt)}
                    {p.createdByName && ` · ${p.createdByName}`}
                    {` · ${t('pdf.pages', { count: p.menuPageCount + 5 })}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => void again(p.id)}
                    className="shrink-0 rounded px-2 py-1 text-xs font-medium text-brand hover:bg-brand-soft"
                    aria-label={t('pdf.downloadAgain', { name: p.fileName })}
                  >
                    ⬇ {t('pdf.again')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}
