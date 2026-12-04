import { useMemo, useState, type Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import { useDragSensors } from './dnd'
import { DishPicker } from './DishPicker'
import type { DraftLine, DraftSection } from './draft'
import type { Action } from './reducer'
import type { MenuData } from './useMenuData'

interface Props {
  fnKey: string
  section: DraftSection
  data: MenuData
  dispatch: Dispatch<Action>
}

/** "➡ સ્વીટ" heading (or no heading) with its dishes as draggable chips. */
export function SectionBlock({ fnKey, section, data, dispatch }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [picking, setPicking] = useState(false)
  const sensors = useDragSensors()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.key,
  })
  const addedIds = useMemo(() => new Set(section.lines.map((l) => l.itemId)), [section.lines])

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      dispatch({ type: 'moveLine', fn: fnKey, section: section.key, from: String(e.active.id), to: String(e.over.id) })
    }
  }

  // categories offered: shown ones, plus the current one even if it was hidden later
  const options = data.categories.filter((c) => c.active || c.id === section.categoryId)

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('rounded-lg border border-surface-border bg-white/60 p-2.5', isDragging && 'relative z-10 shadow-lg')}
    >
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('order.moveSection')}
          className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded text-muted hover:bg-brand-soft"
        >
          ⠿
        </button>
        <span className="text-brand-strong" aria-hidden>
          ➡
        </span>
        <select
          value={section.categoryId ?? ''}
          onChange={(e) =>
            dispatch({
              type: 'setSectionCategory',
              fn: fnKey,
              section: section.key,
              categoryId: e.target.value === '' ? null : Number(e.target.value),
            })
          }
          aria-label={t('items.category')}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent py-1 font-semibold text-brand-strong outline-none hover:border-label/20 focus:border-brand-strong sm:flex-none"
        >
          <option value="">{t('order.noHeading')}</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {pickName(c, lang)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => dispatch({ type: 'removeSection', fn: fnKey, section: section.key })}
          aria-label={t('order.removeSection')}
          title={t('order.removeSection')}
          className="ml-auto grid h-8 w-8 place-items-center rounded text-muted hover:bg-red-50 hover:text-red-600"
        >
          🗑
        </button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={section.lines.map((l) => l.key)} strategy={rectSortingStrategy}>
          <div className="flex flex-wrap items-center gap-1.5">
            {section.lines.map((line, i) => (
              <LineChip key={line.key} line={line} index={i} fnKey={fnKey} sectionKey={section.key} data={data} dispatch={dispatch} />
            ))}
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="rounded-md border border-dashed border-label/30 px-2.5 py-1 text-sm text-muted hover:border-brand hover:text-brand"
            >
              + {t('order.addDish')}
            </button>
          </div>
        </SortableContext>
      </DndContext>

      {picking && (
        <DishPicker
          data={data}
          categoryId={section.categoryId}
          addedIds={addedIds}
          onAdd={(it) => dispatch({ type: 'addLine', fn: fnKey, section: section.key, itemId: it.id, live: it.live })}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

function LineChip({
  line,
  index,
  fnKey,
  sectionKey,
  data,
  dispatch,
}: {
  line: DraftLine
  index: number
  fnKey: string
  sectionKey: string
  data: MenuData
  dispatch: Dispatch<Action>
}) {
  const { t, i18n } = useTranslation()
  const item = data.itemById.get(line.itemId)
  const name = item ? pickName(item, i18n.language) : `#${line.itemId}`
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: line.key,
  })
  const ids = { fn: fnKey, section: sectionKey, line: line.key }

  return (
    <span
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group inline-flex items-center gap-1 rounded-md border bg-white py-0.5 pl-0.5 pr-1 text-sm',
        line.choiceWithPrevious ? 'border-dashed border-gold-500 bg-gold-100' : 'border-label/20',
        isDragging && 'relative z-10 shadow-lg',
      )}
    >
      {line.choiceWithPrevious && (
        <span className="pl-1 font-bold text-gold-500" aria-hidden>
          /
        </span>
      )}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t('order.moveDish', { name })}
        className="cursor-grab touch-none rounded px-0.5 text-xs text-muted/70 hover:bg-brand-soft"
      >
        ⠿
      </button>
      <span lang={i18n.language} className="font-semibold text-navy-700">
        {name}
      </span>
      <button
        type="button"
        aria-pressed={line.live}
        onClick={() => dispatch({ type: 'toggleLive', ...ids })}
        title={t('order.toggleLive')}
        className={cn(
          'rounded px-1 text-[0.6rem] font-bold',
          line.live
            ? 'bg-red-500 text-white'
            : 'border border-label/20 text-muted hover:border-red-400 hover:text-red-500 [@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:inline [@media(hover:hover)]:group-focus-within:inline',
        )}
      >
        {t('items.liveTag')}
      </button>
      {index > 0 && (
        <button
          type="button"
          aria-pressed={line.choiceWithPrevious}
          onClick={() => dispatch({ type: 'toggleChoice', ...ids })}
          title={t('order.toggleChoice')}
          aria-label={t('order.toggleChoice')}
          className={cn(
            'rounded px-1 text-xs font-bold',
            line.choiceWithPrevious
              ? 'bg-gold-500 text-white'
              : 'text-muted hover:text-gold-500 [@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:inline [@media(hover:hover)]:group-focus-within:inline',
          )}
        >
          /
        </button>
      )}
      <button
        type="button"
        onClick={() => dispatch({ type: 'removeLine', ...ids })}
        aria-label={t('order.removeDish', { name })}
        className="rounded px-0.5 text-xs text-muted hover:text-red-600"
      >
        ✕
      </button>
    </span>
  )
}
