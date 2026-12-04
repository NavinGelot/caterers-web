import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { itemMatches, type Item } from '@/api/items'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import type { MenuData } from './useMenuData'

interface Props {
  data: MenuData
  /** the section's category – its dishes are listed first */
  categoryId: number | null
  /** dishes already in this section (shown with ✓) */
  addedIds: Set<number>
  onAdd: (item: Item) => void
  onClose: () => void
}

/**
 * Search and add dishes to a section. Stays open so several dishes can be added in a row;
 * Enter adds the first match. Only shown (not hidden) dishes are offered.
 */
export function DishPicker({ data, categoryId, addedIds, onAdd, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [query, setQuery] = useState('')
  const [onlyThisCategory, setOnlyThisCategory] = useState(categoryId !== null)
  const [justAdded, setJustAdded] = useState<string | null>(null)

  const results = useMemo(() => {
    const list = data.items.filter(
      (it) => it.active && itemMatches(it, query) && (!onlyThisCategory || it.categoryId === categoryId),
    )
    // dishes of this section's category first, then the rest (list is already in menu order)
    return [...list.filter((it) => it.categoryId === categoryId), ...list.filter((it) => it.categoryId !== categoryId)]
  }, [data.items, query, onlyThisCategory, categoryId])

  const add = (it: Item) => {
    onAdd(it)
    setJustAdded(it.nameGu)
    setQuery('')
  }

  const categoryName = categoryId !== null ? data.categoryById.get(categoryId) : undefined

  return (
    <Modal
      open
      title={t('order.addDishes')}
      onClose={onClose}
      footer={<Button onClick={onClose}>{t('order.done')}</Button>}
    >
      <div className="space-y-3">
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) {
              e.preventDefault()
              add(results[0])
            }
          }}
          placeholder={t('items.searchPlaceholder')}
          aria-label={t('items.searchPlaceholder')}
          className="w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
        />
        {categoryName && (
          <div className="flex gap-1.5 text-sm">
            <button
              type="button"
              aria-pressed={onlyThisCategory}
              onClick={() => setOnlyThisCategory(true)}
              className={cn('rounded-full px-3 py-1', onlyThisCategory ? 'bg-brand text-on-brand' : 'bg-brand-soft text-brand')}
            >
              {pickName(categoryName, lang)}
            </button>
            <button
              type="button"
              aria-pressed={!onlyThisCategory}
              onClick={() => setOnlyThisCategory(false)}
              className={cn('rounded-full px-3 py-1', !onlyThisCategory ? 'bg-brand text-on-brand' : 'bg-brand-soft text-brand')}
            >
              {t('order.allDishes')}
            </button>
          </div>
        )}
        <div aria-live="polite" className="min-h-5 text-sm text-green-700">
          {justAdded && `✓ ${t('order.dishAdded', { name: justAdded })}`}
        </div>
        <ul className="max-h-[50vh] divide-y divide-surface-border overflow-y-auto rounded-lg border border-surface-border">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{t('items.noMatch')}</li>}
          {results.map((it) => {
            const added = addedIds.has(it.id)
            return (
              <li key={it.id}>
                <button
                  type="button"
                  onClick={() => add(it)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-brand-soft"
                >
                  <span className="min-w-0">
                    <span lang="gu" className="font-gu block font-semibold text-ink-900">
                      {it.nameGu}
                      {it.live && (
                        <span className="ml-2 rounded bg-red-500 px-1 text-[0.6rem] font-bold text-white">
                          {t('items.liveTag')}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {[it.nameHi, it.nameEn].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className={cn('shrink-0 text-sm', added ? 'text-green-700' : 'text-brand')}>
                    {added ? `✓ ${t('order.added')}` : '+'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Modal>
  )
}
