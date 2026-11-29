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
        dark ? 'bg-white/10' : 'bg-maroon-50',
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
                  ? 'bg-gold-500 text-maroon-900 font-semibold'
                  : 'bg-maroon-900 text-cream-50 font-semibold'
                : dark
                  ? 'text-cream-50/80 hover:text-cream-50'
                  : 'text-maroon-900 hover:bg-maroon-50',
            )}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
