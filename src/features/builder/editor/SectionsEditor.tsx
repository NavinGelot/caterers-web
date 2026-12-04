import type { Dispatch, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DndContext, closestCorners, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { DraftFunction } from './draft'
import type { Action } from './reducer'
import { useDragSensors } from './dnd'
import { SectionBlock } from './SectionBlock'
import type { MenuData } from './useMenuData'

/**
 * Categories with their dishes for one function (or template): drag to reorder, add a category
 * or dishes without heading. {@code extra} = more buttons on the same row.
 */
export function SectionsEditor({
  fn,
  data,
  dispatch,
  extra,
}: {
  fn: Pick<DraftFunction, 'key' | 'sections'>
  data: MenuData
  dispatch: Dispatch<Action>
  extra?: ReactNode
}) {
  const { t } = useTranslation()
  const sensors = useDragSensors()

  // next category not used yet (in category order)
  const used = new Set(fn.sections.map((s) => s.categoryId))
  const nextCategory = data.categories.find((c) => c.active && !used.has(c.id))

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      dispatch({ type: 'moveSection', fn: fn.key, from: String(e.active.id), to: String(e.over.id) })
    }
  }

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <SortableContext items={fn.sections.map((s) => s.key)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {fn.sections.map((s) => (
              <SectionBlock key={s.key} fnKey={fn.key} section={s} data={data} dispatch={dispatch} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: 'addSection', fn: fn.key, categoryId: nextCategory?.id ?? null })}
          className="rounded-lg px-2 py-1 text-sm font-semibold text-brand-strong hover:bg-brand-soft"
        >
          + {t('order.addCategory')}
        </button>
        {!used.has(null) && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'addSection', fn: fn.key, categoryId: null })}
            className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-brand-soft"
          >
            + {t('order.addWithoutHeading')}
          </button>
        )}
        {extra}
      </div>
    </>
  )
}
