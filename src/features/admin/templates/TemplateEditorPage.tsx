import { useEffect, useReducer, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Switch } from '@/components/ui/Switch'
import { TextField } from '@/components/ui/TextField'
import { useCreateTemplate, useTemplate, useUpdateTemplate, type MenuTemplate } from '@/api/templates'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'
import { emptyDraft, newFunction, newKey, type Draft } from '@/features/builder/editor/draft'
import { reducer } from '@/features/builder/editor/reducer'
import { SectionsEditor } from '@/features/builder/editor/SectionsEditor'
import { templateInput } from '@/features/builder/editor/templateSections'
import { useMenuData } from '@/features/builder/editor/useMenuData'
import { MobilePreviewSheet } from '@/features/builder/preview/MobilePreviewSheet'
import { PreviewSidebar } from '@/features/builder/preview/PreviewSidebar'
import type { PdfLanguage } from '@/features/builder/preview/types'

/** The template is edited as an order with one function, so the same dish editor and preview work. */
function draftFor(tpl: MenuTemplate | null): Draft {
  const fn = newFunction()
  if (tpl) {
    fn.functionTypeId = tpl.functionTypeId
    fn.timeOfDayId = tpl.timeOfDayId
    fn.sections = tpl.sections.map((s) => ({
      key: newKey(),
      categoryId: s.categoryId,
      lines: s.lines.map((l) => ({
        key: newKey(),
        itemId: l.itemId,
        live: l.live,
        choiceWithPrevious: l.choiceWithPrevious,
        note: l.note ?? '',
      })),
    }))
  }
  return { ...emptyDraft(), invocation: '', functions: [fn] }
}

const fingerprint = (d: Draft, name: string, active: boolean) => JSON.stringify(templateInput(d.functions[0], name, active))

const fieldClass =
  'w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:py-2 sm:text-sm'

export function TemplateEditorPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const navigate = useNavigate()
  const { templateId } = useParams()
  const id = templateId ? Number(templateId) : null
  const { data: loaded, isLoading, isError } = useTemplate(id)
  const data = useMenuData()
  const create = useCreateTemplate()
  const update = useUpdateTemplate()
  const saving = create.isPending || update.isPending

  const [draft, dispatch] = useReducer(reducer, null, () => draftFor(null))
  const [name, setName] = useState('')
  const [active, setActive] = useState(true)
  const [savedFp, setSavedFp] = useState(() => fingerprint(draftFor(null), '', true))
  const [loadedFor, setLoadedFor] = useState<number | null>(null)
  /** after the first Save, the name / dish checks update while typing */
  const [tried, setTried] = useState(false)
  const [serverError, setServerError] = useState<{ name?: string; form?: string }>({})
  const [pdfLang, setPdfLang] = useState<PdfLanguage>('gu')
  const [previewOpen, setPreviewOpen] = useState(false)
  const justSaved = useRef(false)

  // put the saved template into the editor once
  if (loaded && loadedFor !== loaded.id) {
    const d = draftFor(loaded)
    dispatch({ type: 'load', draft: d })
    setName(loaded.name)
    setActive(loaded.active)
    setSavedFp(fingerprint(d, loaded.name, loaded.active))
    setLoadedFor(loaded.id)
  }

  const fn = draft.functions[0]
  const dirty = fingerprint(draft, name, active) !== savedFp
  const dishCount = fn.sections.reduce((n, s) => n + s.lines.length, 0)
  const errors = {
    name: (tried && !name.trim() ? t('validation.required') : undefined) ?? serverError.name,
    dishes: tried && dishCount === 0 ? t('template.needsDish') : undefined,
    form: serverError.form,
  }

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (justSaved.current) return false
    return dirty && currentLocation.pathname !== nextLocation.pathname
  })

  const save = async () => {
    setTried(true)
    setServerError({})
    if (!name.trim() || dishCount === 0) return
    const input = templateInput(fn, name, active)
    try {
      const saved = id === null ? await create.mutateAsync(input) : await update.mutateAsync({ id, ...input })
      justSaved.current = true
      navigate('/admin/templates', { state: { notice: t('template.saved', { name: saved.name }) } })
    } catch (err) {
      if (apiErrorCode(err) === 'NAME_TAKEN') setServerError({ name: t('errors.TEMPLATE_NAME_TAKEN') })
      else setServerError({ form: apiErrorMessage(err, t) })
    }
  }

  if (id !== null && isLoading) return <Card className="text-sm text-muted">{t('common.loading')}</Card>
  if (id !== null && isError)
    return (
      <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
        {t('errors.TEMPLATE_NOT_FOUND')}
        <Button variant="secondary" onClick={() => navigate('/admin/templates')}>
          {t('admin.nav.templates')}
        </Button>
      </Card>
    )

  const select = (value: number | null, list: typeof data.types, onChange: (v: number | null) => void, label: string) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-label">{label}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className={fieldClass}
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
    </label>
  )

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold text-brand">
          {id === null ? t('template.addTitle') : t('template.editTitle')}
        </h1>
        <span className={cn('text-xs', dirty ? 'text-amber-700' : 'text-green-700')}>
          {dirty ? t('order.unsaved') : id !== null ? `✓ ${t('order.allSaved')}` : ''}
        </span>
        <Button variant="secondary" onClick={() => navigate('/admin/templates')}>
          {t('common.cancel')}
        </Button>
        <Button onClick={() => void save()} disabled={saving || (!dirty && id !== null)}>
          {saving ? t('order.saving') : t('common.save')}
        </Button>
      </div>

      {errors.form && (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {errors.form}
        </div>
      )}

      {!data.ready && !data.error && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {data.error && <Card className="text-sm text-red-700">{t('errors.GENERIC')}</Card>}

      {data.ready && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-4">
            <Card className="space-y-3">
              <TextField
                label={t('template.name')}
                value={name}
                maxLength={100}
                onChange={(e) => {
                  setName(e.target.value)
                  if (serverError.name) setServerError({})
                }}
                error={!!errors.name}
                message={errors.name ?? t('template.nameHint')}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                {select(fn.functionTypeId, data.types, (v) => dispatch({ type: 'updateFunction', fn: fn.key, patch: { functionTypeId: v } }), t('order.occasion'))}
                {select(fn.timeOfDayId, data.times, (v) => dispatch({ type: 'updateFunction', fn: fn.key, patch: { timeOfDayId: v } }), t('order.time'))}
              </div>
              <p className="text-xs text-muted">{t('template.occasionHint')}</p>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-soft/60 px-3 py-2.5">
                <div>
                  <div className="text-sm font-medium text-label">{t('lookup.showInBuilder')}</div>
                  <div className="text-xs text-muted">{t('template.showHint')}</div>
                </div>
                <Switch checked={active} onChange={setActive} label={t('lookup.showInBuilder')} />
              </div>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold text-brand-strong">➜ {t('template.dishes')}</h2>
                <span className="text-xs text-muted">{t('order.dishCount', { count: dishCount })}</span>
              </div>
              <SectionsEditor fn={fn} data={data} dispatch={dispatch} />
              {errors.dishes && <p className="text-sm text-red-600">{errors.dishes}</p>}
            </Card>
          </div>

          <div className="hidden lg:block">
            <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
              <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} draft={draft} data={data} menuOnly />
            </div>
          </div>
        </div>
      )}

      {data.ready && (
        <MobilePreviewSheet open={previewOpen} onOpen={() => setPreviewOpen(true)} onClose={() => setPreviewOpen(false)}>
          <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} draft={draft} data={data} hideTitle menuOnly />
        </MobilePreviewSheet>
      )}

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title={t('order.leaveTitle')}
        message={t('order.leaveMessage')}
        confirmLabel={t('order.leave')}
        danger
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </>
  )
}
