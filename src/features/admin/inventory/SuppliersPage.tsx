import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { Switch } from '@/components/ui/Switch'
import { TextField } from '@/components/ui/TextField'
import { useDeleteSupplier, useSaveSupplier, useSuppliers, type Supplier } from '@/api/inventory'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'

type Dialog = { kind: 'add' } | { kind: 'edit'; supplier: Supplier } | { kind: 'delete'; supplier: Supplier } | null

/** Admin → Suppliers: shops / wholesalers raw materials are bought from. */
export function SuppliersPage() {
  const { t } = useTranslation()
  const { data: suppliers, isLoading, isError, refetch } = useSuppliers()
  const save = useSaveSupplier()
  const del = useDeleteSupplier()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const toggle = (s: Supplier, active: boolean) =>
    save.mutate(
      { id: s.id, name: s.name, mobile: s.mobile ?? '', address: s.address ?? '', notes: s.notes ?? '', active },
      { onSuccess: () => setNotice(t(active ? 'inventory.nowInUse' : 'inventory.nowHidden', { name: s.name })) },
    )

  return (
    <>
      <PageHeader
        title={t('admin.nav.suppliers')}
        actions={<Button onClick={() => setDialog({ kind: 'add' })}>+ {t('supplier.add')}</Button>}
      />
      <p className="-mt-2 mb-4 text-sm text-muted">{t('supplier.pageHint')}</p>
      <div aria-live="polite">
        {notice && <div className="mb-3 rounded-lg border border-green-300 bg-green-50 px-4 py-2 text-sm text-green-800">✓ {notice}</div>}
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
      {suppliers && suppliers.length === 0 && <Card className="py-10 text-center text-sm text-muted">{t('supplier.none')}</Card>}
      {suppliers && suppliers.length > 0 && (
        <Card className="p-0">
          <ul>
            {suppliers.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-surface-border px-4 py-3 first:border-t-0">
                <div className={cn('min-w-0 flex-1', !s.active && 'opacity-60')}>
                  <div className="font-semibold text-brand-strong">{s.name}</div>
                  <div className="text-xs text-muted">
                    {[s.mobile, s.address, t('supplier.products', { count: s.productCount })].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <Switch checked={s.active} onChange={(v) => toggle(s, v)} label={t('inventory.inUseToggle', { name: s.name })} disabled={save.isPending} />
                <Button variant="ghost" onClick={() => setDialog({ kind: 'edit', supplier: s })}>
                  {t('common.edit')}
                </Button>
                <Button variant="dangerGhost" onClick={() => setDialog({ kind: 'delete', supplier: s })}>
                  {t('common.delete')}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <SupplierDialog
          supplier={dialog.kind === 'edit' ? dialog.supplier : null}
          onClose={() => setDialog(null)}
          onSaved={(m) => {
            setDialog(null)
            setNotice(m)
          }}
        />
      )}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title={t('supplier.deleteTitle')}
        message={dialog?.kind === 'delete' ? t('supplier.deleteConfirm', { name: dialog.supplier.name }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={del.isPending}
        error={del.error ? apiErrorMessage(del.error, t) : null}
        onConfirm={() =>
          dialog?.kind === 'delete' &&
          del.mutate(dialog.supplier.id, {
            onSuccess: () => {
              setNotice(t('inventory.deleted', { name: dialog.supplier.name }))
              setDialog(null)
            },
          })
        }
        onClose={() => {
          setDialog(null)
          del.reset()
        }}
      />
    </>
  )
}

function SupplierDialog({ supplier, onClose, onSaved }: { supplier: Supplier | null; onClose: () => void; onSaved: (m: string) => void }) {
  const { t } = useTranslation()
  const save = useSaveSupplier()
  const [name, setName] = useState(supplier?.name ?? '')
  const [mobile, setMobile] = useState(supplier?.mobile ?? '')
  const [address, setAddress] = useState(supplier?.address ?? '')
  const [notes, setNotes] = useState(supplier?.notes ?? '')
  const [active, setActive] = useState(supplier?.active ?? true)
  const [tried, setTried] = useState(false)
  const [serverError, setServerError] = useState<{ name?: string; form?: string }>({})
  const nameError = (tried && !name.trim() ? t('validation.required') : undefined) ?? serverError.name
  const mobileError = tried && !/^$|^[0-9]{10}$/.test(mobile.trim()) ? t('validation.mobile') : undefined

  const submit = async () => {
    setTried(true)
    setServerError({})
    if (!name.trim() || !/^$|^[0-9]{10}$/.test(mobile.trim())) return
    try {
      const s = await save.mutateAsync({ id: supplier?.id ?? null, name, mobile: mobile.trim(), address, notes, active })
      onSaved(t(supplier ? 'inventory.saved' : 'inventory.added', { name: s.name }))
    } catch (e) {
      if (apiErrorCode(e) === 'NAME_TAKEN') setServerError({ name: t('errors.SUPPLIER_NAME_TAKEN') })
      else setServerError({ form: apiErrorMessage(e, t) })
    }
  }

  return (
    <Modal
      open
      title={supplier ? t('supplier.editTitle') : t('supplier.addTitle')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void submit()} disabled={save.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <TextField label={t('supplier.name')} value={name} maxLength={150} onChange={(e) => setName(e.target.value)} error={!!nameError} message={nameError} />
        <TextField label={t('order.mobile')} value={mobile} inputMode="numeric" maxLength={10} onChange={(e) => setMobile(e.target.value)} error={!!mobileError} message={mobileError} />
        <TextField label={t('supplier.address')} value={address} maxLength={300} onChange={(e) => setAddress(e.target.value)} />
        <TextField label={t('order.notes')} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-soft/60 px-3 py-2.5">
          <div className="text-sm font-medium text-label">{t('inventory.inUse')}</div>
          <Switch checked={active} onChange={setActive} label={t('inventory.inUse')} />
        </div>
        {serverError.form && <p className="text-sm text-red-600">{serverError.form}</p>}
      </div>
    </Modal>
  )
}
