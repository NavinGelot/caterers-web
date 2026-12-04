import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { PreviewPage } from './PreviewPage'
import { PDF_LANGUAGES, type PartyPreview, type PdfLanguage } from './types'

interface Props {
  lang: PdfLanguage
  onLangChange: (l: PdfLanguage) => void
  party: PartyPreview
  /** hide the heading when shown inside the phone sheet (it has its own title) */
  hideTitle?: boolean
}

export function PreviewSidebar({ lang, onLangChange, party, hideTitle = false }: Props) {
  const { t } = useTranslation()
  return (
    <aside className="lg:sticky lg:top-24 space-y-3">
      <div className={cn('flex items-center', hideTitle ? 'justify-end' : 'justify-between')}>
        {!hideTitle && (
          <h2 className="text-sm font-semibold uppercase tracking-wider text-maroon-900">
            {t('builder.editor.preview')}
          </h2>
        )}
        <div className="inline-flex rounded-lg bg-maroon-50 p-0.5 text-xs" aria-label={t('builder.editor.previewLang')}>
          {PDF_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onLangChange(l.code)}
              className={cn(
                'rounded-md px-2 py-1',
                lang === l.code ? 'bg-maroon-900 text-cream-50 font-semibold' : 'text-maroon-900',
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <PreviewPage lang={lang} party={party} />
    </aside>
  )
}
