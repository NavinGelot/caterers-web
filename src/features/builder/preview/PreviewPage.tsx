import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { DEFAULT_INVOCATION, partyFor, type Draft } from '../editor/draft'
import type { MenuData } from '../editor/useMenuData'
import { layoutMenu, type PrintedSection } from './menuLayout'
import { INVOCATION, type PdfLanguage } from './types'

const FONT: Record<PdfLanguage, string> = { gu: 'font-gu', hi: 'font-hi', en: 'font-sans' }

/**
 * The menu pages as they will be printed (frame, party header, every function with its
 * categories in two columns). Sizes use container units, so it scales with the space it gets.
 * Real page breaks are added when the PDF is made.
 */
export function PreviewPage({
  lang,
  draft,
  data,
  menuOnly = false,
}: {
  lang: PdfLanguage
  draft: Draft
  data: MenuData
  /** templates: just the dishes, no invocation / party header */
  menuOnly?: boolean
}) {
  const { t } = useTranslation()
  const functions = layoutMenu(draft, data, lang)
  // the standard invocation is printed in the PDF language; a custom one is printed as typed
  const partyName = partyFor(draft, lang, 'partyName')
  const locality = partyFor(draft, lang, 'locality')
  const venue = partyFor(draft, lang, 'venue')
  const invocation = draft.invocation.trim() === DEFAULT_INVOCATION ? INVOCATION[lang] : draft.invocation.trim()

  return (
    <div className="@container w-full">
      <div
        lang={lang}
        className={cn(
          'relative mx-auto min-h-[141cqw] w-full overflow-hidden rounded-sm text-[3.4cqw] shadow-md ring-1 ring-black/5',
          'bg-[radial-gradient(circle_at_50%_30%,#fff_0,#f7ede4_75%)]',
          FONT[lang],
        )}
      >
        {/* scalloped top */}
        <div className="h-[1.2em] bg-[#98191C]" />
        <div
          className="h-[0.9em]"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 0, #98191C 62%, transparent 64%)', backgroundSize: '1.9em 100%' }}
        />

        <div className="px-[6%] pb-[5em] pt-[1.2em]">
          {!menuOnly && (
            <>
              {invocation && <div className="text-center text-[0.95em] font-bold text-[#ED1C24]">{invocation}</div>}
              <div className="mx-[4%] border-b border-[#9c8a7a] text-center text-[1.6em] font-bold leading-snug text-[#2E3092]">
                {partyName || '—'}
                {locality && <span className="ml-[0.4em] text-[0.45em]">{locality}</span>}
              </div>
              {venue && <div className="mt-[0.3em] text-center text-[0.8em] font-bold text-[#222]">{venue}</div>}
            </>
          )}

          {functions.length === 0 && (
            <p className="mt-[3em] text-center font-sans text-[0.85em] text-muted">{t('order.previewEmpty')}</p>
          )}

          {functions.map((f) => (
            <div key={f.key} className="mt-[1.1em]">
              <div className="flex items-baseline justify-between gap-[0.5em] text-[1em] font-bold text-[#532E0E]">
                <span className="underline underline-offset-[0.2em]">{f.heading || '…'}</span>
                <span className="shrink-0">{f.persons}</span>
              </div>
              {f.plain.length > 0 && (
                <div className="mt-[0.3em]">
                  {f.plain.map((l, i) => (
                    <Line key={i} text={l} />
                  ))}
                </div>
              )}
              {(f.columns[0].length > 0 || f.columns[1].length > 0) && (
                <div className="mt-[0.2em] grid grid-cols-2 gap-[0.8em]">
                  {f.columns.map((col, ci) => (
                    <div key={ci}>
                      {col.map((s) => (
                        <Section key={s.key} s={s} />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* footer waves */}
        <div className="absolute inset-x-[-10%] bottom-[-2.2em] h-[4.2em] rounded-[50%_50%_0_0] bg-[#6F0E0F] shadow-[0_-0.45em_0_#D0992F]" />
      </div>
    </div>
  )
}

function Section({ s }: { s: PrintedSection }) {
  return (
    <div className="mb-[0.5em]">
      <div className="mt-[0.4em] text-[1.15em] font-bold text-[#98191C]">➡ {s.heading}</div>
      {s.lines.map((l, i) => (
        <Line key={i} text={l} indent />
      ))}
    </div>
  )
}

function Line({ text, indent }: { text: string; indent?: boolean }) {
  return <div className={cn('text-[0.85em] font-bold leading-[1.6] text-[#2E3092]', indent ? 'pl-[1.6em]' : 'pl-[1.1em]')}>{text}</div>
}
