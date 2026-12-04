import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import type { Draft } from '../editor/draft'
import type { MenuData } from '../editor/useMenuData'
import { PreviewPage } from './PreviewPage'
import { PDF_LANGUAGES, type PdfLanguage } from './types'

interface Props {
  lang: PdfLanguage
  onLangChange: (l: PdfLanguage) => void
  draft: Draft
  data: MenuData
  /** hide the heading when shown inside the phone sheet (it has its own title) */
  hideTitle?: boolean
  /** templates: no invocation / party header */
  menuOnly?: boolean
}

export function PreviewSidebar({ lang, onLangChange, draft, data, hideTitle = false, menuOnly = false }: Props) {
  const { t } = useTranslation()
  return (
    <aside className="space-y-3">
      <div className={cn('flex items-center', hideTitle ? 'justify-end' : 'justify-between')}>
        {!hideTitle && (
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand">{t('builder.editor.preview')}</h2>
        )}
        <div className="inline-flex rounded-lg bg-brand-soft p-0.5 text-xs" role="group" aria-label={t('builder.editor.previewLang')}>
          {PDF_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              aria-pressed={lang === l.code}
              onClick={() => onLangChange(l.code)}
              className={cn('rounded-md px-2 py-1', lang === l.code ? 'bg-brand text-on-brand font-semibold' : 'text-brand')}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <PreviewPage lang={lang} draft={draft} data={data} menuOnly={menuOnly} />
      {!menuOnly && <p className="text-xs text-muted">{t('order.previewNote')}</p>}
    </aside>
  )
}
