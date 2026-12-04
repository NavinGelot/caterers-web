import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchTransliteration, hasLatin, TR_LANGS, type TrLang } from '@/api/transliterate'

interface Props {
  english: string
  gu: string
  hi: string
  onFill: (lang: TrLang, value: string) => void
}

/**
 * Admin forms: writes the English name in Gujarati / Hindi letters into the boxes that are still
 * empty. Never touches what is already there (a dish's Gujarati name is usually typed by hand).
 */
export function FillFromEnglish({ english, gu, hi, onFill }: Props) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const current: Record<TrLang, string> = { gu, hi }
  const empty = TR_LANGS.filter((l) => !current[l].trim())

  const run = async () => {
    setNote(null)
    if (empty.length === 0) {
      setNote(t('lookup.fillNothing'))
      return
    }
    setBusy(true)
    try {
      const r = await fetchTransliteration(english.trim())
      if (!r.available) setNote(t('lookup.fillUnavailable'))
      else for (const l of empty) onFill(l, r[l].text)
    } catch {
      setNote(t('lookup.fillUnavailable'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => void run()}
        disabled={busy || !hasLatin(english)}
        title={t('lookup.fillFromEnHint')}
        className="rounded-md border border-brand/30 bg-brand-soft/60 px-2.5 py-1 text-xs font-medium text-brand hover:border-brand disabled:opacity-40"
      >
        {busy ? '…' : '✨'} {t('lookup.fillFromEn')}
      </button>
      <p className="text-xs text-muted">{note ?? t('lookup.fillFromEnHint')}</p>
    </div>
  )
}
