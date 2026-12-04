import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Buttons row at the bottom */
  footer?: ReactNode
}

/**
 * Simple accessible dialog: closes on Esc or backdrop click, focuses the first field,
 * and stops the page behind from scrolling. Full-screen-ish on phones.
 */
export function Modal({ open, title, onClose, children, footer }: Props) {
  const { t } = useTranslation()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // focus the first input (or the panel) once rendered
    const first = panelRef.current?.querySelector<HTMLElement>('input, select, textarea, button[data-autofocus]')
    ;(first ?? panelRef.current)?.focus()
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-surface shadow-xl outline-none sm:max-w-md sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-surface-border px-5 py-3">
          <h2 id={titleId} className="text-lg font-semibold text-brand">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-brand-soft"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-surface-border px-5 py-3">{footer}</div>
        )}
      </div>
    </div>
  )
}
