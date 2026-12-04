import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'

export function BrandMark({
  size = 'md',
  light = false,
  badge,
}: {
  size?: 'md' | 'lg'
  light?: boolean
  /** shown next to the tagline (used for the ADMIN badge on phones) */
  badge?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0 leading-tight">
      <div
        className={cn(
          'whitespace-nowrap font-brand font-bold',
          size === 'lg'
            ? 'text-2xl tracking-[0.15em] sm:text-3xl sm:tracking-[0.2em]'
            : 'text-sm tracking-[0.12em] sm:text-lg sm:tracking-[0.2em]',
          light ? 'text-cream-50' : 'text-maroon-900',
        )}
      >
        DEEPAK CATERERS
      </div>
      <div className="flex items-center gap-2 text-[0.6rem] uppercase tracking-widest text-gold-500 sm:text-[0.7rem]">
        {t('app.tagline')}
        {badge}
      </div>
    </div>
  )
}
