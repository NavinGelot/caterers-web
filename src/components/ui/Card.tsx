import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-gold-500/25 bg-cream-25 p-5 shadow-sm', className)}
      {...rest}
    />
  )
}
