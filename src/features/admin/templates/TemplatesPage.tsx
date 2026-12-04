import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import { useLookups } from '@/api/lookups'
import {
  useDeleteTemplate,
  useReorderTemplates,
  useTemplates,
  useUpdateTemplate,
  type MenuTemplate,
} from '@/api/templates'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import { useDragSensors } from '@/features/builder/editor/dnd'

/** Admin list of menu templates: show/hide, drag to set the order, edit, delete. */
export function TemplatesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { data: templates, isLoading, isError, refetch } = useTemplates()
  const types = useLookups('function-types')
  const update = useUpdateTemplate()
  const reorder = useReorderTemplates()
  const del = useDeleteTemplate()
  const sensors = useDragSensors()
  const [toDelete, setToDelete] = useState<MenuTemplate | null>(null)
  const location = useLocation()
  // "Saved …" coming back from the editor
  const [notice, setNotice] = useState<string | null>((location.state as { notice?: string } | null)?.notice ?? null)

  const typeName = (id: number | null) => {
    const ty = id !== null ? types.data?.find((x) => x.id === id) : undefined
    return ty ? pickName(ty, i18n.language) : null
  }

  const toggle = (tpl: MenuTemplate, active: boolean) =>
    update.mutate(
      {
        id: tpl.id,
        name: tpl.name,
        functionTypeId: tpl.functionTypeId,
        timeOfDayId: tpl.timeOfDayId,
        active,
        sections: tpl.sections.map((s) => ({
          categoryId: s.categoryId,
          lines: s.lines.map((l) => ({ ...l, note: l.note ?? '' })),
        })),
      },
      { onSuccess: () => setNotice(t(active ? 'lookup.nowShown' : 'lookup.nowHidden', { name: tpl.name })) },
    )

  const onDragEnd = (e: DragEndEvent) => {
    if (!templates || !e.over || e.active.id === e.over.id) return
    const from = templates.findIndex((x) => x.id === e.active.id)
    const to = templates.findIndex((x) => x.id === e.over!.id)
    reorder.mutate(arrayMove(templates, from, to))
  }

  return (
    <>
      <PageHeader
        title={t('admin.nav.templates')}
        actions={<Button onClick={() => navigate('/admin/templates/new')}>+ {t('template.add')}</Button>}
      />
      <p className="-mt-2 mb-4 text-sm text-muted">{t('template.pageHint')}</p>

      <div aria-live="polite">
        {notice && (
          <div className="mb-3 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">✓ {notice}</div>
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

      {templates && (
        <Card className="p-0">
          {templates.length === 0 ? (
            <div className="space-y-1 px-4 py-8 text-center text-sm text-muted">
              <p>{t('template.none')}</p>
              <p>{t('template.emptyHint')}</p>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={templates.map((x) => x.id)} strategy={verticalListSortingStrategy}>
                <ul>
                  {templates.map((tpl) => (
                    <Row
                      key={tpl.id}
                      tpl={tpl}
                      occasion={typeName(tpl.functionTypeId)}
                      onToggle={(v) => toggle(tpl, v)}
                      onDelete={() => setToDelete(tpl)}
                      busy={update.isPending}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </Card>
      )}
      {templates && templates.length > 1 && <p className="mt-2 text-xs text-muted">{t('template.dragHint')}</p>}

      <ConfirmDialog
        open={!!toDelete}
        title={t('template.deleteTitle')}
        message={toDelete ? t('template.deleteConfirm', { name: toDelete.name }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              setNotice(t('template.deleted', { name: toDelete.name }))
              setToDelete(null)
            },
          })
        }
        onClose={() => {
          setToDelete(null)
          del.reset()
        }}
      />
    </>
  )
}

function Row({
  tpl,
  occasion,
  onToggle,
  onDelete,
  busy,
}: {
  tpl: MenuTemplate
  occasion: string | null
  onToggle: (active: boolean) => void
  onDelete: () => void
  busy: boolean
}) {
  const { t } = useTranslation()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: tpl.id,
  })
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
        aria-label={t('lookup.dragHandle', { name: tpl.name })}
        className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded text-lg text-muted hover:bg-brand-soft"
      >
        ⠿
      </button>
      <Link to={`/admin/templates/${tpl.id}`} className="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-auto">
        <div className={cn('font-semibold text-brand-strong', !tpl.active && 'opacity-60')}>{tpl.name}</div>
        <div className="text-xs text-muted">
          {occasion && `${occasion} · `}
          {t('order.dishCount', { count: tpl.dishCount })}
          {!tpl.active && ` · ${t('lookup.hidden')}`}
        </div>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <Switch checked={tpl.active} onChange={onToggle} label={t('lookup.showInBuilder')} disabled={busy} />
        <Link to={`/admin/templates/${tpl.id}`} className="rounded-md px-2 py-1 text-sm text-brand hover:bg-brand-soft">
          {t('common.edit')}
        </Link>
        <Button variant="dangerGhost" onClick={onDelete}>
          {t('common.delete')}
        </Button>
      </div>
    </li>
  )
}
