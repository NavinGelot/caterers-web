import { cn } from '@/lib/cn'
import { INVOCATION, type PartyPreview, type PdfLanguage } from './types'

const FONT: Record<PdfLanguage, string> = {
  gu: 'font-gu',
  hi: 'font-hi',
  en: 'font-sans',
}

/**
 * A scaled-down A4 page that mimics the PDF's dynamic page frame
 * (maroon scalloped top, cream background, maroon + gold footer).
 * Functions/categories/items will be rendered inside in Chunk 3.
 */
export function PreviewPage({ lang, party }: { lang: PdfLanguage; party: PartyPreview }) {
  return (
    <div
      className={cn(
        'relative mx-auto aspect-[210/297] w-full overflow-hidden rounded-sm bg-cream-50 shadow-md ring-1 ring-black/5',
        FONT[lang],
      )}
    >
      {/* scalloped top border */}
      <div className="absolute inset-x-0 top-0 h-[3%] bg-maroon-900" />
      <div
        className="absolute inset-x-0 top-[3%] h-[1.6%]"
        style={{
          backgroundImage: 'radial-gradient(circle at 50% 0, #6F0E0F 60%, transparent 62%)',
          backgroundSize: '4% 100%',
        }}
      />

      <div className="px-[8%] pt-[8%] text-center">
        <div className="text-[0.7rem] text-maroon-700">{INVOCATION[lang]}</div>
        <div className="mt-2 text-lg font-bold leading-tight text-maroon-900">
          {party.partyName || '—'}
          {party.locality && (
            <span className="ml-2 text-xs font-medium text-brown-800">{party.locality}</span>
          )}
        </div>
        {party.venue && <div className="mt-1 text-[0.7rem] text-brown-800">{party.venue}</div>}
        <div className="mx-auto mt-3 h-px w-2/3 bg-gold-500/60" />
      </div>

      {/* footer waves */}
      <div className="absolute inset-x-0 bottom-0 h-[6%] bg-maroon-900" />
      <div className="absolute -bottom-[2%] -left-[10%] h-[9%] w-[60%] rounded-[50%] border-t-4 border-gold-500" />
      <div className="absolute -bottom-[3%] -right-[10%] h-[9%] w-[60%] rounded-[50%] border-t-4 border-gold-500" />
    </div>
  )
}
