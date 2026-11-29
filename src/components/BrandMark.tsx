import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'

export function BrandMark({ size = 'md', light = false }: { size?: 'md' | 'lg'; light?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="leading-tight">
      <div
        className={cn(
          'font-brand font-bold tracking-[0.2em]',
          size === 'lg' ? 'text-3xl' : 'text-lg',
          light ? 'text-cream-50' : 'text-maroon-900',
        )}
      >
        DEEPAK CATERERS
      </div>
      <div
        className={cn(
          'text-[0.7rem] tracking-widest uppercase',
          light ? 'text-gold-500' : 'text-gold-500',
        )}
      >
        {t('app.tagline')}
      </div>
    </div>
  )
}
