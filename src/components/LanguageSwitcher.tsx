import { useTranslation } from 'react-i18next'
import { UI_LANGUAGES } from '@/i18n'
import { cn } from '@/lib/cn'

/** Switches the UI language (not the PDF language). */
export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { i18n, t } = useTranslation()
  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={cn(
        'inline-flex rounded-lg p-0.5 text-xs',
        dark ? 'bg-white/10' : 'bg-brand-soft',
      )}
    >
      {UI_LANGUAGES.map((l) => {
        const active = i18n.language === l.code
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => i18n.changeLanguage(l.code)}
            className={cn(
              'rounded-md px-2.5 py-1 transition-colors',
              active
                ? dark
                  ? 'bg-gold-500 text-brand font-semibold'
                  : 'bg-brand text-on-brand font-semibold'
                : dark
                  ? 'text-on-brand/80 hover:text-on-brand'
                  : 'text-brand hover:bg-brand-soft',
            )}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
