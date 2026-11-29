import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold'

const styles: Record<Variant, string> = {
  primary: 'bg-maroon-900 text-cream-50 hover:bg-maroon-600',
  secondary: 'bg-cream-25 text-maroon-900 border border-maroon-900/30 hover:bg-maroon-50',
  ghost: 'text-maroon-900 hover:bg-maroon-50',
  gold: 'border border-gold-500 text-gold-500 hover:bg-gold-500 hover:text-maroon-900',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', className, ...rest }: Props) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
        styles[variant],
        className,
      )}
      {...rest}
    />
  )
}
