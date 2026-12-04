import { useMemo, useState, type Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { TextField } from '@/components/ui/TextField'
import { useCreateTemplate, useTemplates, type MenuTemplate } from '@/api/templates'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import type { DraftFunction } from './draft'
import type { Action } from './reducer'
import { sectionsFromTemplate, templateInput } from './templateSections'
import type { MenuData } from './useMenuData'

/** Pick a template and put its dishes into this function (replace or add). */
export function UseTemplateDialog({
  fn,
  data,
  dispatch,
  onClose,
}: {
  fn: DraftFunction
  data: MenuData
  dispatch: Dispatch<Action>
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { data: templates, isLoading, isError } = useTemplates()
  const [q, setQ] = useState('')
  const [chosen, setChosen] = useState<MenuTemplate | null>(null)
  const hasDishes = fn.sections.some((s) => s.lines.length > 0)

  // shown templates; the ones for this function's occasion first
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const shown = (templates ?? []).filter((x) => x.active && (!needle || x.name.toLowerCase().includes(needle)))
    const matches = (x: MenuTemplate) => fn.functionTypeId !== null && x.functionTypeId === fn.functionTypeId
    return [...shown.filter(matches), ...shown.filter((x) => !matches(x))]
  }, [templates, q, fn.functionTypeId])

  const apply = (tpl: MenuTemplate, mode: 'replace' | 'add') => {
    const { sections } = sectionsFromTemplate(tpl, data)
    dispatch({
      type: 'applyTemplate',
      fn: fn.key,
      sections,
      mode,
      functionTypeId: tpl.functionTypeId,
      timeOfDayId: tpl.timeOfDayId,
    })
    onClose()
  }

  const pick = (tpl: MenuTemplate) => (hasDishes ? setChosen(tpl) : apply(tpl, 'replace'))

  if (chosen) {
    return (
      <Modal
        open
        title={t('template.applyTitle', { name: chosen.name })}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={() => setChosen(null)}>
              {t('common.back')}
            </Button>
            <Button variant="secondary" onClick={() => apply(chosen, 'add')}>
              {t('template.addToDishes')}
            </Button>
            <Button onClick={() => apply(chosen, 'replace')}>{t('template.replaceDishes')}</Button>
          </>
        }
      >
        <p className="text-sm text-label">{t('template.alreadyHasDishes')}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>{t('template.replaceHint')}</li>
          <li>{t('template.addHint')}</li>
        </ul>
      </Modal>
    )
  }

  return (
    <Modal
      open
      title={t('template.useTitle')}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      }
    >
      <div className="space-y-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('template.search')}
          aria-label={t('template.search')}
          className="w-full rounded-lg border border-label/20 bg-white px-3 py-2 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:text-sm"
        />
        {isLoading && <p className="text-sm text-muted">{t('common.loading')}</p>}
        {isError && <p className="text-sm text-red-600">{t('errors.GENERIC')}</p>}
        {templates && list.length === 0 && (
          <p className="rounded-lg bg-brand-soft/50 px-3 py-4 text-center text-sm text-muted">
            {q ? t('template.noMatch') : t('template.none')}
          </p>
        )}
        <ul className="max-h-[55vh] space-y-2 overflow-y-auto">
          {list.map((tpl) => {
            const type = tpl.functionTypeId !== null ? data.typeById.get(tpl.functionTypeId) : undefined
            const dishes = tpl.sections.flatMap((s) => s.lines).map((l) => data.itemById.get(l.itemId))
            const { skipped } = sectionsFromTemplate(tpl, data)
            const forThis = fn.functionTypeId !== null && tpl.functionTypeId === fn.functionTypeId
            return (
              <li key={tpl.id}>
                <button
                  type="button"
                  onClick={() => pick(tpl)}
                  className={cn(
                    'w-full rounded-lg border px-3 py-2.5 text-left transition hover:border-brand hover:bg-brand-soft/40',
                    forThis ? 'border-brand/40 bg-brand-soft/30' : 'border-surface-border bg-white',
                  )}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-semibold text-brand-strong">{tpl.name}</span>
                    <span className="text-xs text-muted">
                      {type && `${pickName(type, lang)} · `}
                      {t('order.dishCount', { count: tpl.dishCount })}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 font-gu text-sm text-label" lang="gu">
                    {dishes
                      .filter((d) => d)
                      .map((d) => d!.nameGu)
                      .join(', ')}
                  </p>
                  {skipped > 0 && (
                    <p className="mt-0.5 text-xs text-amber-700">{t('template.hiddenSkipped', { count: skipped })}</p>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Modal>
  )
}

/** Save this function's dishes as a new template. */
export function SaveTemplateDialog({ fn, onClose }: { fn: DraftFunction; onClose: () => void }) {
  const { t } = useTranslation()
  const create = useCreateTemplate()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const save = async () => {
    if (!name.trim()) {
      setError(t('validation.required'))
      return
    }
    setError(null)
    try {
      const tpl = await create.mutateAsync(templateInput(fn, name))
      setSaved(tpl.name)
    } catch (e) {
      setError(apiErrorCode(e) === 'NAME_TAKEN' ? t('errors.TEMPLATE_NAME_TAKEN') : apiErrorMessage(e, t))
    }
  }

  if (saved) {
    return (
      <Modal open title={t('template.saveTitle')} onClose={onClose} footer={<Button onClick={onClose}>{t('common.close')}</Button>}>
        <p className="text-sm text-green-800">✓ {t('template.savedFromOrder', { name: saved })}</p>
      </Modal>
    )
  }

  return (
    <Modal
      open
      title={t('template.saveTitle')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="save-template" disabled={create.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form
        id="save-template"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        className="space-y-2"
      >
        <TextField
          label={t('template.name')}
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          error={!!error}
          message={error ?? t('template.nameHint')}
        />
        <p className="text-xs text-muted">{t('template.saveHint')}</p>
      </form>
    </Modal>
  )
}
