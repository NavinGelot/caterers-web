import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import { itemMatches, useDeleteItem, useItems, useUpdateItem, type Item } from '@/api/items'
import { useLookups, type Lookup } from '@/api/lookups'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { missingLanguages, pickName } from '@/lib/names'
import { ItemFormDialog } from './ItemFormDialog'
import { Link } from 'react-router-dom'
import { useRecipeSummary } from '@/api/recipes'

/** 'all', 'none' (no category) or a category id */
type CategoryFilter = 'all' | 'none' | 'norecipe' | number

type Dialog = { kind: 'add' } | { kind: 'edit'; item: Item } | { kind: 'delete'; item: Item } | null

/**
 * Admin → Dishes. Instant search in Gujarati / Hindi / English, category chips with counts,
 * Live tag, Shown/Hidden switch, add / edit / delete. Table on desktop, cards on phone.
 */
export function ItemsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { data: items, isLoading, isError, refetch } = useItems()
  const { data: categories = [] } = useLookups('categories')
  const { data: recipes } = useRecipeSummary()
  const update = useUpdateItem()
  const del = useDeleteItem()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<CategoryFilter>('all')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const counts = useMemo(() => {
    const m = new Map<CategoryFilter, number>([['all', items?.length ?? 0], ['none', 0], ['norecipe', 0]])
    for (const it of items ?? []) {
      if (!recipes?.has(it.id)) m.set('norecipe', (m.get('norecipe') ?? 0) + 1)
      const k: CategoryFilter = it.categoryId ?? 'none'
      m.set(k, (m.get(k) ?? 0) + 1)
    }
    return m
  }, [items, recipes])

  const visible = useMemo(
    () =>
      (items ?? []).filter(
        (it) =>
          itemMatches(it, query) &&
          (filter === 'all' ||
            (filter === 'none'
              ? it.categoryId === null
              : filter === 'norecipe'
                ? !recipes?.has(it.id)
                : it.categoryId === filter)),
      ),
    [items, query, filter, recipes],
  )

  const showNotice = (m: string) => {
    setError(null)
    setNotice(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(null), 3500)
  }

  const toggleActive = (it: Item, active: boolean) =>
    update.mutate(
      {
        id: it.id,
        nameGu: it.nameGu,
        nameHi: it.nameHi ?? '',
        nameEn: it.nameEn ?? '',
        categoryId: it.categoryId,
        live: it.live,
        active,
      },
      {
        onSuccess: () => showNotice(t(active ? 'lookup.nowShown' : 'lookup.nowHidden', { name: it.nameGu })),
        onError: (e) => setError(apiErrorMessage(e, t)),
      },
    )

  const closeDialog = () => {
    del.reset()
    setDialog(null)
  }

  const categoryName = (id: number | null) => {
    const c = id === null ? undefined : categoryById.get(id)
    return c ? pickName(c, lang) : t('items.noCategory')
  }

  return (
    <>
      <PageHeader
        title={t('items.title')}
        actions={<Button onClick={() => setDialog({ kind: 'add' })}>+ {t('items.add')}</Button>}
      />

      {/* Search + category chips */}
      <div className="mb-4 space-y-3">
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">🔍</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('items.searchPlaceholder')}
            aria-label={t('items.searchPlaceholder')}
            className="w-full rounded-lg border border-label/20 bg-white py-2.5 pl-10 pr-3 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
          />
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            {t('items.all')} <Count n={counts.get('all')} />
          </Chip>
          {categories.map((c: Lookup) => (
            <Chip key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)} dim={!c.active}>
              {pickName(c, lang)} <Count n={counts.get(c.id) ?? 0} />
            </Chip>
          ))}
          <Chip active={filter === 'none'} onClick={() => setFilter('none')}>
            {t('items.noCategory')} <Count n={counts.get('none')} />
          </Chip>
          {recipes && (
            <Chip active={filter === 'norecipe'} onClick={() => setFilter('norecipe')}>
              ⚠ {t('recipe.none')} <Count n={counts.get('norecipe')} />
            </Chip>
          )}
        </div>
      </div>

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
        <>
          <p className="mb-2 text-sm text-muted">{t('items.showing', { count: visible.length, total: items.length })}</p>

          {visible.length === 0 ? (
            <Card className="py-10 text-center text-sm text-muted">{t('items.noMatch')}</Card>
          ) : (
            <>
              {/* Desktop table */}
              <Card className="hidden overflow-hidden p-0 lg:block">
                <table className="w-full text-sm">
                  <thead className="bg-brand-soft text-left text-label">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">ગુજરાતી</th>
                      <th className="px-4 py-2.5 font-semibold">हिन्दी</th>
                      <th className="px-4 py-2.5 font-semibold">English</th>
                      <th className="px-4 py-2.5 font-semibold">{t('items.category')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('recipe.title')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('lookup.shown')}</th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((it) => (
                      <tr key={it.id} className={cn('border-t border-surface-border', !it.active && 'text-muted')}>
                        <td className="px-4 py-2.5">
                          <span lang="gu" className={cn('font-gu text-[0.95rem] font-semibold', it.active ? 'text-ink-900' : 'opacity-60')}>
                            {it.nameGu}
                          </span>
                          {it.live && <LiveTag />}
                          {!it.active && <HiddenTag />}
                          <MissingHint item={it} />
                        </td>
                        <td lang="hi" className="font-hi px-4 py-2.5 text-label">{it.nameHi ?? '—'}</td>
                        <td className="px-4 py-2.5 text-label">{it.nameEn ?? '—'}</td>
                        <td className="px-4 py-2.5">
                          <CategoryTag name={categoryName(it.categoryId)} none={it.categoryId === null} />
                        </td>
                        <td className="px-4 py-2.5">
                          <RecipeLink id={it.id} count={recipes?.get(it.id)} />
                        </td>
                        <td className="px-4 py-2.5">
                          <Switch
                            checked={it.active}
                            onChange={(v) => toggleActive(it, v)}
                            label={t('lookup.showToggle', { name: it.nameGu })}
                            disabled={update.isPending}
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', item: it })}>
                              {t('common.edit')}
                            </Button>
                            <Button variant="dangerGhost" onClick={() => setDialog({ kind: 'delete', item: it })}>
                              {t('common.delete')}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Phone / tablet cards */}
              <ul className="space-y-2 lg:hidden">
                {visible.map((it) => (
                  <li key={it.id}>
                    <Card className="space-y-2 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className={cn('min-w-0', !it.active && 'opacity-60')}>
                          <div lang="gu" className="font-gu text-base font-semibold text-ink-900">
                            {it.nameGu}
                            {it.live && <LiveTag />}
                            {!it.active && <HiddenTag />}
                          </div>
                          <div className="text-sm text-label">
                            <span lang="hi" className="font-hi">{it.nameHi ?? '—'}</span>
                            <span className="mx-1.5 text-muted">·</span>
                            {it.nameEn ?? '—'}
                          </div>
                          <MissingHint item={it} />
                        </div>
                        <Switch
                          checked={it.active}
                          onChange={(v) => toggleActive(it, v)}
                          label={t('lookup.showToggle', { name: it.nameGu })}
                          disabled={update.isPending}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <CategoryTag name={categoryName(it.categoryId)} none={it.categoryId === null} />
                          <RecipeLink id={it.id} count={recipes?.get(it.id)} />
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', item: it })}>
                            {t('common.edit')}
                          </Button>
                          <Button variant="dangerGhost" onClick={() => setDialog({ kind: 'delete', item: it })}>
                            {t('common.delete')}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <ItemFormDialog
          item={dialog.kind === 'edit' ? dialog.item : null}
          categories={categories}
          defaultCategoryId={typeof filter === 'number' ? filter : null}
          onClose={closeDialog}
          onSaved={(m) => {
            setDialog(null)
            showNotice(m)
          }}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title={t('items.deleteTitle')}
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
    </>
  )
}

function Chip({
  active,
  dim,
  onClick,
  children,
}: {
  active: boolean
  dim?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors',
        active ? 'bg-brand text-on-brand font-medium' : 'bg-brand-soft text-brand hover:bg-brand/15',
        dim && !active && 'opacity-60',
      )}
    >
      {children}
    </button>
  )
}

function Count({ n }: { n?: number }) {
  return <span className="ml-0.5 text-xs opacity-75">{n ?? 0}</span>
}

function RecipeLink({ id, count }: { id: number; count: number | undefined }) {
  const { t } = useTranslation()
  return (
    <Link
      to={`/admin/items/${id}/recipe`}
      className={cn(
        'whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium',
        count ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-amber-50 text-amber-800 hover:bg-amber-100',
      )}
    >
      {count ? `✓ ${t('recipe.lines', { count })}` : `+ ${t('recipe.add')}`}
    </Link>
  )
}

function LiveTag() {
  const { t } = useTranslation()
  return (
    <span className="ml-2 rounded bg-red-500 px-1.5 py-0.5 align-middle font-sans text-[0.65rem] font-bold text-white">
      {t('items.liveTag')}
    </span>
  )
}

function HiddenTag() {
  const { t } = useTranslation()
  return (
    <span className="ml-2 rounded bg-muted/15 px-1.5 py-0.5 align-middle font-sans text-[0.65rem] font-medium text-muted">
      {t('lookup.hidden')}
    </span>
  )
}

function CategoryTag({ name, none }: { name: string; none: boolean }) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium',
        none ? 'border border-dashed border-muted/40 text-muted' : 'bg-gold-100 text-[#7a5413]',
      )}
    >
      {name}
    </span>
  )
}

function MissingHint({ item }: { item: Item }) {
  const { t } = useTranslation()
  const missing = missingLanguages(item)
  if (missing.length === 0) return null
  return (
    <div className="mt-0.5 font-sans text-xs font-normal text-amber-700">
      {t('lookup.missingHint', { langs: missing.map((l) => (l === 'hi' ? 'हिन्दी' : 'English')).join(', ') })}
    </div>
  )
}
