import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: boolean
  /** Shown under the field: red when `error`, grey hint otherwise */
  message?: string
}

export const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { label, error, message, className, id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const messageId = `${inputId}-msg`
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-medium text-label">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error || undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'w-full rounded-lg border bg-white px-3 py-2.5 text-base outline-none transition sm:py-2 sm:text-sm',
          'focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15',
          error ? 'border-red-500' : 'border-label/20',
          className,
        )}
        {...rest}
      />
      {message && (
        <p id={messageId} className={cn('text-xs', error ? 'text-red-600' : 'text-muted')}>
          {message}
        </p>
      )}
    </div>
  )
})
