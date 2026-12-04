import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import {
  fetchTransliteration,
  hasLatin,
  swapSpelling,
  transliterationKey,
  TR_LANGS,
  useTransliteration,
  type Transliteration,
  type TrLang,
} from '@/api/transliterate'

interface Props {
  label: string
  /** what the user typed (usually English) */
  value: string
  onChange: (value: string) => void
  gu: string
  hi: string
  onTranslated: (lang: TrLang, value: string) => void
  error?: boolean
  message?: string
  /** explain the boxes (shown once, under the first field) */
  showHint?: boolean
  /** problem with a Gujarati / Hindi box (e.g. required, name taken), shown under it in red */
  boxErrors?: Partial<Record<TrLang, string>>
  /** labels for the two boxes; default ગુજ. / हिं. */
  boxLabels?: Partial<Record<TrLang, string>>
  maxLength?: number
}

const LANG_FONT: Record<TrLang, string> = { gu: 'font-gu', hi: 'font-hi' }

/**
 * A party field typed in English, with its Gujarati and Hindi versions underneath.
 * The versions fill in by themselves while typing; once the user edits one, it is never
 * replaced automatically again (↻ asks for fresh suggestions on purpose).
 */
export function TranslatedField({ label, value, onChange, gu, hi, onTranslated, error, message, showHint, boxErrors, boxLabels, maxLength }: Props) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const tr = useTransliteration(value)
  const current: Record<TrLang, string> = { gu, hi }

  /** last text we filled in per language – a box still showing it hasn't been edited by hand */
  const lastAuto = useRef<Record<TrLang, string | null>>({ gu: null, hi: null })
  /** text the field had when the screen opened: don't touch saved versions just by opening an order */
  const openedWith = useRef(value.trim())
  const applied = useRef<Transliteration | undefined>(undefined)
  const [focused, setFocused] = useState<TrLang | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fill = (result: Transliteration, force: boolean) => {
    for (const lang of TR_LANGS) {
      const suggestion = result[lang].text
      const now = current[lang]
      const untouched = now.trim() === '' || now === lastAuto.current[lang]
      if ((force || untouched) && now !== suggestion) onTranslated(lang, suggestion)
      if (force || untouched) lastAuto.current[lang] = suggestion
    }
  }

  useEffect(() => {
    const result = tr.data
    if (!result || applied.current === result || !result.available) return
    applied.current = result
    if (tr.settled === openedWith.current) return
    fill(result, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per new suggestion
  }, [tr.data])

  const refresh = async () => {
    const text = value.trim()
    if (!hasLatin(text)) return
    setRefreshing(true)
    try {
      const result = await queryClient.fetchQuery({
        queryKey: transliterationKey(text),
        queryFn: () => fetchTransliteration(text),
        staleTime: Infinity,
      })
      if (result.available) fill(result, true)
    } catch {
      /* hint below shows it's unavailable */
    } finally {
      setRefreshing(false)
    }
  }

  const unavailable = tr.isError || (tr.data && !tr.data.available)
  const result = tr.upToDate ? tr.data : undefined
  const altWords = (lang: TrLang) => (result?.available ? result[lang].words.filter((w) => w.options.length > 1) : [])

  return (
    <div className="space-y-1.5">
      <TextField
        label={label}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        message={message}
      />
      <div className="grid gap-2 rounded-lg bg-brand-soft/50 p-2 sm:grid-cols-2">
        {TR_LANGS.map((lang) => (
          <div key={lang} className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-10 shrink-0 text-xs font-medium text-muted">{t(`order.tr.${lang}`)}</span>
              <input
                lang={lang}
                aria-label={boxLabels?.[lang] ?? `${label} – ${t(`order.tr.${lang}`)}`}
                aria-invalid={!!boxErrors?.[lang] || undefined}
                maxLength={maxLength}
                value={current[lang]}
                placeholder={value.trim() ? t('order.tr.sameAsTyped') : ''}
                onChange={(e) => onTranslated(lang, e.target.value)}
                onFocus={() => setFocused(lang)}
                onBlur={() => setFocused(null)}
                className={cn(
                  'min-w-0 flex-1 rounded-md border border-label/15 bg-white px-2 py-1.5 text-base outline-none sm:text-sm',
                  'focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15',
                  boxErrors?.[lang] && 'border-red-500',
                  LANG_FONT[lang],
                )}
              />
            </div>
            {boxErrors?.[lang] && <p className="mt-0.5 pl-11 text-xs text-red-600">{boxErrors[lang]}</p>}
            {focused === lang && altWords(lang).length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-1 pl-11 text-xs" aria-label={t('order.tr.otherSpellings')}>
                {altWords(lang).map((w) =>
                  w.options.map((o) => {
                    const chosen = current[lang].includes(o)
                    return (
                      <button
                        key={w.source + o}
                        type="button"
                        // keep focus in the box so the choices stay open
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onTranslated(lang, swapSpelling(current[lang], w, o))}
                        className={cn(
                          'rounded-full border px-2 py-0.5',
                          LANG_FONT[lang],
                          chosen ? 'border-brand bg-brand text-on-brand' : 'border-label/20 bg-white text-label hover:border-brand',
                        )}
                      >
                        {o}
                      </button>
                    )
                  }),
                )}
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 text-xs text-muted sm:col-span-2">
          <span aria-live="polite">
            {unavailable ? t('order.tr.unavailable') : tr.isFetching || refreshing ? t('order.tr.working') : showHint ? t('order.tr.hint') : ''}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={!hasLatin(value) || refreshing}
            className="shrink-0 rounded px-1.5 py-0.5 font-medium text-brand hover:bg-white disabled:opacity-40"
            title={t('order.tr.refreshHint')}
          >
            ↻ {t('order.tr.refresh')}
          </button>
        </div>
      </div>
    </div>
  )
}
