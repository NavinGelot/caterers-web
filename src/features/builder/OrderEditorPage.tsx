import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DndContext, closestCorners, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TextField } from '@/components/ui/TextField'
import {
  ORDER_STATUSES,
  useCreateOrder,
  useOrder,
  useSaveOrder,
  useSetOrderStatus,
  type Order,
  type OrderStatus,
} from '@/api/orders'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import {
  draftFromOrder,
  emptyDraft,
  fingerprint,
  hasErrors,
  toRequest,
  validate,
  type DraftErrors,
  type PartyTextField,
} from './editor/draft'
import { TranslatedField } from '@/components/TranslatedField'
import { PdfDialog } from './editor/PdfDialog'
import { FunctionCard } from './editor/FunctionCard'
import { reducer } from './editor/reducer'
import { useDragSensors } from './editor/dnd'
import { STATUS_STYLE } from './editor/statusStyle'
import { useMenuData } from './editor/useMenuData'
import { MobilePreviewSheet } from './preview/MobilePreviewSheet'
import { PreviewSidebar } from './preview/PreviewSidebar'
import type { PdfLanguage } from './preview/types'

/**
 * Create / edit an order: party details, functions (date, time, occasion, persons) with
 * category sections and dishes. The live preview shows the menu as it will be printed.
 * Nothing is saved until "Save" (or Ctrl+S); leaving with unsaved changes asks first.
 */
export function OrderEditorPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const params = useParams()
  const orderId = params.orderId ? Number(params.orderId) : null
  const { data: loaded, isLoading, isError, refetch } = useOrder(orderId)
  const data = useMenuData()

  const [draft, dispatch] = useReducer(reducer, undefined, emptyDraft)
  const [savedFp, setSavedFp] = useState(() => fingerprint(emptyDraft()))
  const [order, setOrder] = useState<Order | null>(null)
  const [errors, setErrors] = useState<DraftErrors | null>(null)
  const [banner, setBanner] = useState<{ kind: 'ok' | 'error' | 'conflict'; text: string } | null>(null)
  const [pdfLang, setPdfLang] = useState<PdfLanguage>('gu')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [pdfOpen, setPdfOpen] = useState(false)
  const [removeFn, setRemoveFn] = useState<string | null>(null)
  const sensors = useDragSensors()
  /** set right after a successful save, so moving to the new order's address isn't blocked */
  const justSaved = useRef(false)

  const create = useCreateOrder()
  const save = useSaveOrder()
  const setStatus = useSetOrderStatus()
  const saving = create.isPending || save.isPending

  // Put an existing order into the editor once, when it is opened. Later changes to the cached
  // copy (status change, our own saves) must never replace what the user is editing; after a
  // conflict only the "Reload order" button loads the server version.
  const [loadedFor, setLoadedFor] = useState<number | null>(null)
  /** bumped whenever a saved order is put into the editor, so the party fields start fresh */
  const [loadSeq, setLoadSeq] = useState(0)
  if (loaded && loadedFor !== loaded.id) {
    const d = draftFromOrder(loaded)
    dispatch({ type: 'load', draft: d })
    setLoadSeq((n) => n + 1)
    setSavedFp(fingerprint(d))
    setOrder(loaded)
    setLoadedFor(loaded.id)
  }

  const dirty = fingerprint(draft) !== savedFp
  const liveErrors = errors ? validate(draft) : null // once the user tried to save, errors update as they type

  const doSave = useCallback(async () => {
    const e = validate(draft)
    if (hasErrors(e)) {
      setErrors(e)
      setBanner({ kind: 'error', text: t(e.first!) })
      return false
    }
    setErrors(null)
    try {
      const req = toRequest(draft, order?.version ?? null)
      const saved = order ? await save.mutateAsync({ id: order.id, ...req }) : await create.mutateAsync(req)
      setOrder(saved)
      setSavedFp(fingerprint(draft))
      setLoadedFor(saved.id)
      setBanner({ kind: 'ok', text: t('order.saved', { no: saved.orderNo }) })
      if (!order) {
        justSaved.current = true
        navigate(`/app/orders/${saved.id}`, { replace: true })
      }
      return true
    } catch (err) {
      if (apiErrorCode(err) === 'ORDER_CHANGED') setBanner({ kind: 'conflict', text: t('errors.ORDER_CHANGED') })
      else setBanner({ kind: 'error', text: apiErrorMessage(err, t) })
      return false
    }
  }, [draft, order, save, create, navigate, t])

  // Ctrl+S / Cmd+S saves
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!saving) void doSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doSave, saving])

  // warn when closing the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  // ask before leaving the page inside the app with unsaved changes
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (justSaved.current) {
      justSaved.current = false
      return false
    }
    return dirty && currentLocation.pathname !== nextLocation.pathname
  })

  const changeStatus = async (status: OrderStatus) => {
    if (!order) return
    try {
      const saved = await setStatus.mutateAsync({ id: order.id, status })
      setOrder(saved)
      setBanner({ kind: 'ok', text: t('order.statusChanged', { status: t(`status.${status}`) }) })
    } catch (err) {
      setBanner({ kind: 'error', text: apiErrorMessage(err, t) })
    }
  }

  const reloadAfterConflict = async () => {
    const r = await refetch()
    if (r.data) {
      const d = draftFromOrder(r.data)
      dispatch({ type: 'load', draft: d })
      setLoadSeq((n) => n + 1)
      setSavedFp(fingerprint(d))
      setOrder(r.data)
      setBanner(null)
    }
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) dispatch({ type: 'moveFunction', from: String(e.active.id), to: String(e.over.id) })
  }

  const fnToRemove = useMemo(() => draft.functions.find((f) => f.key === removeFn), [draft.functions, removeFn])
  const askRemove = (key: string) => {
    const fn = draft.functions.find((f) => f.key === key)
    if (fn && fn.sections.some((s) => s.lines.length > 0)) setRemoveFn(key)
    else dispatch({ type: 'removeFunction', fn: key })
  }

  if (orderId !== null && isLoading) return <Card className="text-sm text-muted">{t('common.loading')}</Card>
  if (orderId !== null && isError)
    return (
      <Card className="flex items-center justify-between gap-3 text-sm text-red-700">
        {t('errors.ORDER_NOT_FOUND')}
        <Button variant="secondary" onClick={() => navigate('/app/orders')}>
          {t('builder.nav.orders')}
        </Button>
      </Card>
    )

  const party = (field: 'partyName' | 'locality' | 'venue' | 'mobile' | 'invocation' | 'notes') => ({
    value: draft[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => dispatch({ type: 'party', field, value: e.target.value }),
  })

  const translated = (field: PartyTextField) => ({
    value: draft[field],
    onChange: (value: string) => dispatch({ type: 'party', field, value }),
    gu: draft.gu[field],
    hi: draft.hi[field],
    onTranslated: (lang: 'gu' | 'hi', value: string) => dispatch({ type: 'partyText', lang, field, value }),
  })

  return (
    <>
      {/* title + actions, stays visible while scrolling */}
      <div className="sticky top-[3.6rem] z-20 -mx-3 mb-4 flex flex-wrap items-center gap-2 border-b border-surface-border bg-page/95 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4 md:top-[4.1rem]">
        <h1 className="mr-auto text-lg font-semibold text-brand sm:text-xl">
          {order ? (
            <>
              {order.partyName} <span className="text-sm font-normal text-muted">{order.orderNo}</span>
            </>
          ) : (
            t('builder.editor.titleNew')
          )}
        </h1>
        {order && (
          <select
            value={order.status}
            onChange={(e) => changeStatus(e.target.value as OrderStatus)}
            aria-label={t('order.status')}
            disabled={setStatus.isPending}
            className={cn('rounded-full border-0 px-3 py-1.5 text-sm font-semibold outline-none', STATUS_STYLE[order.status])}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        )}
        <span className={cn('text-xs', dirty ? 'text-amber-700' : 'text-green-700')} aria-live="polite">
          {dirty ? t('order.unsaved') : order ? `✓ ${t('order.allSaved')}` : ''}
        </span>
        <Button onClick={() => void doSave()} disabled={saving || (!dirty && !!order)} title="Ctrl+S">
          {saving ? t('order.saving') : t('common.save')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => setPdfOpen(true)}
          disabled={!order || !data.ready}
          title={order ? t('pdf.title') : t('pdf.saveFirst')}
        >
          ⬇ PDF
        </Button>
        <Button
          variant="secondary"
          onClick={() => order && navigate(`/app/orders/${order.id}/materials`)}
          disabled={!order || dirty}
          title={!order || dirty ? t('materials.saveFirst') : t('materials.title')}
        >
          🧮 {t('materials.button')}
        </Button>
      </div>

      {banner && (
        <div
          role={banner.kind === 'ok' ? 'status' : 'alert'}
          className={cn(
            'mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2 text-sm',
            banner.kind === 'ok' ? 'border-green-300 bg-green-50 text-green-800' : 'border-red-300 bg-red-50 text-red-700',
          )}
        >
          <span>{banner.kind === 'ok' ? `✓ ${banner.text}` : banner.text}</span>
          {banner.kind === 'conflict' && (
            <Button variant="secondary" onClick={() => void reloadAfterConflict()}>
              {t('order.reload')}
            </Button>
          )}
        </div>
      )}

      {!data.ready && !data.error && <Card className="text-sm text-muted">{t('common.loading')}</Card>}
      {data.error && <Card className="text-sm text-red-700">{t('errors.GENERIC')}</Card>}

      {data.ready && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-4">
            {/* party */}
            <Card className="space-y-3" key={loadSeq}>
              <h2 className="font-semibold text-brand-strong">➜ {t('builder.editor.party')}</h2>
              <TranslatedField
                label={t('builder.editor.partyName')}
                error={!!liveErrors?.partyName}
                message={liveErrors?.partyName ? t(liveErrors.partyName) : undefined}
                showHint
                {...translated('partyName')}
              />
              <TranslatedField label={t('builder.editor.locality')} {...translated('locality')} />
              <TranslatedField label={t('builder.editor.venue')} {...translated('venue')} />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={t('order.mobile')}
                  inputMode="numeric"
                  maxLength={10}
                  error={!!liveErrors?.mobile}
                  message={liveErrors?.mobile ? t(liveErrors.mobile) : undefined}
                  {...party('mobile')}
                />
                <TextField label={t('order.invocation')} lang="gu" {...party('invocation')} />
              </div>
              <TextField label={t('order.notes')} message={t('order.notesHint')} {...party('notes')} />
            </Card>

            {/* functions */}
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-brand-strong">➜ {t('builder.editor.functions')}</h2>
              <span className="text-xs text-muted">{t('order.functionsHint')}</span>
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
              <SortableContext items={draft.functions.map((f) => f.key)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                  {draft.functions.map((fn, i) => (
                    <FunctionCard
                      key={fn.key}
                      fn={fn}
                      index={i}
                      count={draft.functions.length}
                      data={data}
                      errors={liveErrors?.functions[fn.key]}
                      dispatch={dispatch}
                      onRemove={() => askRemove(fn.key)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            <button
              type="button"
              onClick={() => dispatch({ type: 'addFunction' })}
              className="w-full rounded-xl border-2 border-dashed border-brand-strong/40 py-3 font-semibold text-brand-strong hover:bg-brand-soft"
            >
              + {t('order.addFunction')}
            </button>
          </div>

          {/* desktop preview */}
          <div className="hidden lg:block">
            <div className="sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto pr-1">
              <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} draft={draft} data={data} />
            </div>
          </div>
        </div>
      )}

      {data.ready && (
        <MobilePreviewSheet open={previewOpen} onOpen={() => setPreviewOpen(true)} onClose={() => setPreviewOpen(false)}>
          <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} draft={draft} data={data} hideTitle />
        </MobilePreviewSheet>
      )}

      {pdfOpen && order && (
        <PdfDialog
          orderId={order.id}
          draft={draft}
          data={data}
          initialLang={pdfLang}
          dirty={dirty}
          save={doSave}
          onClose={() => setPdfOpen(false)}
        />
      )}

      <ConfirmDialog
        open={!!fnToRemove}
        title={t('order.removeFunction')}
        message={t('order.removeFunctionConfirm')}
        confirmLabel={t('common.delete')}
        danger
        onConfirm={() => {
          if (removeFn) dispatch({ type: 'removeFunction', fn: removeFn })
          setRemoveFn(null)
        }}
        onClose={() => setRemoveFn(null)}
      />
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
