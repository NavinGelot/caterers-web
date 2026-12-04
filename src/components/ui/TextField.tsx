import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: boolean
}

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, className, id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium text-brown-800">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={cn(
          'w-full rounded-lg border bg-white px-3 py-2.5 text-base outline-none transition sm:py-2 sm:text-sm',
          'focus:border-maroon-700 focus:ring-2 focus:ring-maroon-700/15',
          error ? 'border-red-500' : 'border-brown-800/20',
          className,
        )}
        {...rest}
      />
    </div>
  )
})
