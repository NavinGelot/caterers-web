import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Switch } from '@/components/ui/Switch'
import {
  useDeleteLookup,
  useLookups,
  useReorderLookups,
  useUpdateLookup,
  type Lookup,
  type LookupKind,
} from '@/api/lookups'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { missingLanguages } from '@/lib/names'
import { LookupFormDialog } from './LookupFormDialog'

interface Props {
  kind: LookupKind
  /** Section heading (already translated) */
  title: string
  /** One item, e.g. "category" (already translated) – used in dialog titles */
  singular: string
  hint?: string
}

type Dialog = { kind: 'add' } | { kind: 'edit'; item: Lookup } | { kind: 'delete'; item: Lookup } | null

/**
 * A master list (categories, function types, times of day): names in 3 languages,
 * drag ⠿ to change the order (mouse, touch or keyboard), show/hide, add, edit, delete.
 */
export function LookupSection({ kind, title, singular, hint }: Props) {
  const { t } = useTranslation()
  const { data: items, isLoading, isError, refetch } = useLookups(kind)
  const reorder = useReorderLookups(kind)
  const update = useUpdateLookup(kind)
  const del = useDeleteLookup(kind)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const showNotice = (m: string) => {
    setError(null)
    setNotice(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(null), 3500)
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (!items || !e.over || e.active.id === e.over.id) return
    const from = items.findIndex((i) => i.id === e.active.id)
    const to = items.findIndex((i) => i.id === e.over!.id)
    reorder.mutate(arrayMove(items, from, to), {
      onSuccess: () => showNotice(t('lookup.orderSaved')),
      onError: (err) => setError(apiErrorMessage(err, t)),
    })
  }

  const toggleActive = (item: Lookup, active: boolean) =>
    update.mutate(
      { id: item.id, nameGu: item.nameGu, nameHi: item.nameHi ?? '', nameEn: item.nameEn ?? '', active },
      {
        onSuccess: () => showNotice(t(active ? 'lookup.nowShown' : 'lookup.nowHidden', { name: item.nameGu })),
        onError: (err) => setError(apiErrorMessage(err, t)),
      },
    )

  const closeDialog = () => {
    del.reset()
    setDialog(null)
  }

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand">{title}</h2>
        <Button onClick={() => setDialog({ kind: 'add' })}>+ {t('lookup.add', { what: singular })}</Button>
      </div>
      {hint && <p className="-mt-1 mb-3 text-sm text-muted">{hint}</p>}

      <div aria-live="polite">
        {notice && (
          <div className="mb-3 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">
            ✓ {notice}
          </div>
        )}
        {error && (
          <div className="mb-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>
        )}
      </div>

      {isLoading && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {isError && (
        <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
          {t('errors.GENERIC')}
          <Button variant="secondary" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}

      {items && (
        <Card className="p-0">
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">{t('lookup.empty')}</p>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                <ul>
                  {items.map((item) => (
                    <LookupRow
                      key={item.id}
                      item={item}
                      onToggle={(v) => toggleActive(item, v)}
                      onEdit={() => setDialog({ kind: 'edit', item })}
                      onDelete={() => setDialog({ kind: 'delete', item })}
                      busy={update.isPending}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </Card>
      )}
      {items && items.length > 1 && <p className="mt-2 text-xs text-muted">{t('lookup.dragHint')}</p>}

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <LookupFormDialog
          kind={kind}
          item={dialog.kind === 'edit' ? dialog.item : null}
          singular={singular}
          onClose={closeDialog}
          onSaved={(m) => {
            setDialog(null)
            showNotice(m)
          }}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title={t('lookup.deleteTitle', { what: singular })}
        message={dialog?.kind === 'delete' ? t('lookup.deleteConfirm', { name: dialog.item.nameGu }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() =>
          dialog?.kind === 'delete' &&
          del.mutate(dialog.item.id, {
            onSuccess: () => {
              const name = dialog.item.nameGu
              setDialog(null)
              showNotice(t('lookup.deleted', { name }))
            },
          })
        }
        onClose={closeDialog}
      />
    </section>
  )
}

function LookupRow({
  item,
  onToggle,
  onEdit,
  onDelete,
  busy,
}: {
  item: Lookup
  onToggle: (active: boolean) => void
  onEdit: () => void
  onDelete: () => void
  busy: boolean
}) {
  const { t } = useTranslation()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id })
  const missing = missingLanguages(item)

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-surface-border px-3 py-3 first:border-t-0 sm:flex-nowrap sm:px-4',
        isDragging && 'relative z-10 rounded-lg bg-surface shadow-lg',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t('lookup.dragHandle', { name: item.nameGu })}
        className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded text-lg text-muted hover:bg-brand-soft active:cursor-grabbing"
      >
        ⠿
      </button>

      {/* full width on phones, so the buttons wrap onto their own line */}
      <div className={cn('min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-auto', !item.active && 'opacity-50')}>
        <div className="font-gu text-base font-semibold text-ink-900" lang="gu">
          {item.nameGu}
          {!item.active && (
            <span className="ml-2 rounded bg-muted/15 px-1.5 py-0.5 font-sans text-[0.7rem] font-medium text-muted">
              {t('lookup.hidden')}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-x-3 text-sm text-label">
          <span lang="hi" className="font-hi">
            {item.nameHi ?? <Missing />}
          </span>
          <span lang="en">{item.nameEn ?? <Missing />}</span>
        </div>
        {missing.length > 0 && (
          <div className="mt-0.5 text-xs text-amber-700">
            {t('lookup.missingHint', {
              langs: missing.map((l) => (l === 'hi' ? 'हिन्दी' : 'English')).join(', '),
            })}
          </div>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-auto">
        <label className="mr-2 flex items-center gap-2 text-xs text-muted">
          <span>{item.active ? t('lookup.shown') : t('lookup.hidden')}</span>
          <Switch
            checked={item.active}
            onChange={onToggle}
            label={t('lookup.showToggle', { name: item.nameGu })}
            disabled={busy}
          />
        </label>
        <Button variant="ghost" onClick={onEdit}>
          {t('common.edit')}
        </Button>
        <Button variant="dangerGhost" onClick={onDelete}>
          {t('common.delete')}
        </Button>
      </div>
    </li>
  )
}

function Missing() {
  return <span className="text-muted/70">—</span>
}
