import { useId, useState, type Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { DndContext, closestCorners, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatDate } from '@/api/orders'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import type { DraftFunction } from './draft'
import type { Action } from './reducer'
import { useDragSensors } from './dnd'
import { SectionBlock } from './SectionBlock'
import type { MenuData } from './useMenuData'

interface Props {
  fn: DraftFunction
  index: number
  /** number of functions, to disable ↓ on the last one */
  count: number
  data: MenuData
  errors?: { date?: string; persons?: string }
  dispatch: Dispatch<Action>
  onRemove: () => void
}

const fieldClass =
  'w-full rounded-lg border bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:py-2 sm:text-sm'

/** One function: date, time, occasion (or own heading), persons, then category sections with dishes. */
export function FunctionCard({ fn, index, count, data, errors, dispatch, onRemove }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const uid = useId()
  const [collapsed, setCollapsed] = useState(false)
  const sensors = useDragSensors()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: fn.key,
  })
  const update = (patch: Partial<Pick<DraftFunction, 'date' | 'timeOfDayId' | 'functionTypeId' | 'customTitle' | 'persons'>>) =>
    dispatch({ type: 'updateFunction', fn: fn.key, patch })

  const dishCount = fn.sections.reduce((n, s) => n + s.lines.length, 0)
  const time = fn.timeOfDayId !== null ? data.timeById.get(fn.timeOfDayId) : undefined
  const type = fn.functionTypeId !== null ? data.typeById.get(fn.functionTypeId) : undefined
  const title = fn.customTitle || (type ? pickName(type, lang) : '')

  // next category not used yet in this function (in category order)
  const used = new Set(fn.sections.map((s) => s.categoryId))
  const nextCategory = data.categories.find((c) => c.active && !used.has(c.id))

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      dispatch({ type: 'moveSection', fn: fn.key, from: String(e.active.id), to: String(e.over.id) })
    }
  }

  const select = (value: number | null, list: typeof data.times, onChange: (v: number | null) => void, label: string, id: string) => (
    <select
      id={id}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      aria-label={label}
      className={cn(fieldClass, 'border-label/20')}
    >
      <option value="">—</option>
      {list
        .filter((x) => x.active || x.id === value)
        .map((x) => (
          <option key={x.id} value={x.id}>
            {pickName(x, lang)}
          </option>
        ))}
    </select>
  )

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      aria-label={t('order.functionN', { n: index + 1 })}
      className={cn(
        'rounded-xl border border-surface-border border-l-4 border-l-brand-strong bg-surface shadow-sm',
        isDragging && 'relative z-20 shadow-xl',
      )}
    >
      {/* header */}
      <div className="flex items-center gap-2 border-b border-dashed border-surface-border px-3 py-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('order.moveFunction', { n: index + 1 })}
          className="grid h-8 w-6 cursor-grab touch-none place-items-center rounded text-muted hover:bg-brand-soft"
        >
          ⠿
        </button>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="text-xs text-muted">{collapsed ? '▸' : '▾'}</span>
          <span className="truncate font-semibold text-brown-800">
            {fn.date ? formatDate(fn.date) : t('order.functionN', { n: index + 1 })}
            {time && ` · ${pickName(time, lang)}`}
            {title && ` · ${title}`}
          </span>
          {fn.persons !== '' && (
            <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
              {t('order.personsShort', { n: fn.persons })}
            </span>
          )}
          {collapsed && <span className="hidden shrink-0 text-xs text-muted sm:inline">{t('order.dishCount', { count: dishCount })}</span>}
        </button>
        <div className="flex">
          <button
            type="button"
            onClick={() => dispatch({ type: 'shiftFunction', fn: fn.key, by: -1 })}
            disabled={index === 0}
            aria-label={t('order.moveUp')}
            title={t('order.moveUp')}
            className="grid h-8 w-7 place-items-center rounded text-muted hover:bg-brand-soft disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'shiftFunction', fn: fn.key, by: 1 })}
            disabled={index === count - 1}
            aria-label={t('order.moveDown')}
            title={t('order.moveDown')}
            className="grid h-8 w-7 place-items-center rounded text-muted hover:bg-brand-soft disabled:opacity-30"
          >
            ↓
          </button>
        </div>
        <button
          type="button"
          onClick={() => dispatch({ type: 'copyFunction', fn: fn.key })}
          className="rounded-md px-2 py-1 text-sm text-brand hover:bg-brand-soft"
          title={t('order.copyFunctionHint')}
        >
          ⧉ <span className="hidden sm:inline">{t('order.copy')}</span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t('order.removeFunction')}
          title={t('order.removeFunction')}
          className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-red-50 hover:text-red-600"
        >
          🗑
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-3 p-3">
          {/* fields */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[9.5rem_8rem_1fr_6.5rem]">
            <div className="space-y-1">
              <label htmlFor={`${uid}-date`} className="text-xs font-medium text-label">
                {t('order.date')}
              </label>
              <input
                id={`${uid}-date`}
                type="date"
                value={fn.date}
                onChange={(e) => update({ date: e.target.value })}
                aria-invalid={!!errors?.date || undefined}
                className={cn(fieldClass, errors?.date ? 'border-red-500' : 'border-label/20')}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor={`${uid}-time`} className="text-xs font-medium text-label">
                {t('order.time')}
              </label>
              {select(fn.timeOfDayId, data.times, (v) => update({ timeOfDayId: v }), t('order.time'), `${uid}-time`)}
            </div>
            <div className="col-span-2 space-y-1 sm:col-span-1">
              <label htmlFor={`${uid}-type`} className="text-xs font-medium text-label">
                {t('order.occasion')}
              </label>
              {select(fn.functionTypeId, data.types, (v) => update({ functionTypeId: v }), t('order.occasion'), `${uid}-type`)}
            </div>
            <div className="space-y-1">
              <label htmlFor={`${uid}-persons`} className="text-xs font-medium text-label">
                {t('order.persons')}
              </label>
              <input
                id={`${uid}-persons`}
                type="number"
                inputMode="numeric"
                min={1}
                value={fn.persons}
                onChange={(e) => update({ persons: e.target.value === '' ? '' : Math.max(0, Math.floor(Number(e.target.value))) })}
                aria-invalid={!!errors?.persons || undefined}
                className={cn(fieldClass, errors?.persons ? 'border-red-500' : 'border-label/20')}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor={`${uid}-title`} className="text-xs font-medium text-label">
              {t('order.customTitle')}
            </label>
            <input
              id={`${uid}-title`}
              value={fn.customTitle}
              onChange={(e) => update({ customTitle: e.target.value })}
              placeholder={t('order.customTitleHint')}
              className={cn(fieldClass, 'border-label/20')}
            />
          </div>
          {(errors?.date || errors?.persons) && (
            <p className="text-xs text-red-600">
              {[errors.date && `${t('order.date')}: ${t(errors.date)}`, errors.persons && t(errors.persons)].filter(Boolean).join(' · ')}
            </p>
          )}

          {/* sections */}
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
            <SortableContext items={fn.sections.map((s) => s.key)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {fn.sections.map((s) => (
                  <SectionBlock key={s.key} fnKey={fn.key} section={s} data={data} dispatch={dispatch} />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <div className="flex flex-wrap gap-2">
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
          </div>
        </div>
      )}
    </section>
  )
}
