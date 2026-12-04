import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Phones / tablets (< lg): the preview lives behind a floating button and
 * opens as a full-screen sheet. On desktop the sidebar is shown instead.
 */
export function MobilePreviewSheet({
  open,
  onOpen,
  onClose,
  children,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()

  // stop the page behind from scrolling while the sheet is open
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <div className="lg:hidden">
      {!open && (
        <button
          type="button"
          data-testid="open-preview"
          onClick={onOpen}
          className="fixed bottom-5 right-4 z-30 flex items-center gap-2 rounded-full bg-maroon-900 px-5 py-3 text-sm font-semibold text-cream-50 shadow-lg ring-2 ring-gold-500"
        >
          👁 {t('builder.editor.showPreview')}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 flex flex-col bg-cream-50"
        >
          <div className="flex items-center justify-between bg-maroon-900 px-3 py-2.5">
            <span className="text-sm font-semibold text-cream-50">
              {t('builder.editor.preview')}
            </span>
            <button
              type="button"
              data-testid="close-preview"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-sm text-cream-50 hover:bg-white/10"
            >
              ✕ {t('common.close')}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <div className="mx-auto max-w-md">{children}</div>
          </div>
        </div>
      )}
    </div>
  )
}
