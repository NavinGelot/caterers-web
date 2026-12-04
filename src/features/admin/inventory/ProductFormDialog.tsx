import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { TranslatedField } from '@/components/TranslatedField'
import { money, useProductRates, useSaveProduct, type Product, type Supplier, type Unit } from '@/api/inventory'
import type { Lookup } from '@/api/lookups'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { pickName } from '@/lib/names'

interface Props {
  product: Product | null
  groups: Lookup[]
  units: Unit[]
  suppliers: Supplier[]
  defaultGroupId: number | null
  onClose: () => void
  onSaved: (message: string) => void
}

const fieldClass =
  'w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:py-2 sm:text-sm'

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const num = (s: string) => (s.trim() === '' ? null : Number(s))

/** Add / edit a raw material: names (English first, Gujarati / Hindi fill in), unit, pack, rate, min stock, supplier. */
export function ProductFormDialog({ product, groups, units, suppliers, defaultGroupId, onClose, onSaved }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const id = useId()
  const save = useSaveProduct()
  const rates = useProductRates(product?.id ?? null)

  const [nameEn, setNameEn] = useState(product?.nameEn ?? '')
  const [nameGu, setNameGu] = useState(product?.nameGu ?? '')
  const [nameHi, setNameHi] = useState(product?.nameHi ?? '')
  const [groupId, setGroupId] = useState<number | null>(product ? product.groupId : defaultGroupId)
  const baseUnits = useMemo(() => units.filter((u) => u.base), [units])
  const packs = useMemo(() => units.filter((u) => u.kind === 'PACK'), [units])
  const [unitId, setUnitId] = useState<number | null>(product?.unitId ?? baseUnits.find((u) => u.code === 'kg')?.id ?? null)
  const [packId, setPackId] = useState<number | null>(product?.purchaseUnitId ?? null)
  const [packSize, setPackSize] = useState(product?.purchaseSize?.toString() ?? '')
  const [rate, setRate] = useState(product?.rate?.toString() ?? '')
  const [rateFrom, setRateFrom] = useState(todayIso())
  const [minStock, setMinStock] = useState(product?.minStock?.toString() ?? '')
  const [supplierId, setSupplierId] = useState<number | null>(product?.supplierId ?? null)
  const [active, setActive] = useState(product?.active ?? true)
  const [tried, setTried] = useState(false)
  const [serverError, setServerError] = useState<{ nameGu?: string; form?: string }>({})

  const unit = units.find((u) => u.id === unitId)
  const unitName = unit ? pickName(unit, lang) : ''
  const rateChanged = rate.trim() !== '' && (product?.rate ?? null) !== num(rate)

  const errors = {
    nameGu: (tried && !nameGu.trim() ? t('validation.required') : undefined) ?? serverError.nameGu,
    unit: tried && unitId === null ? t('validation.required') : undefined,
    pack: tried && packId !== null && !(num(packSize)! > 0) ? t('inventory.packSizeNeeded') : undefined,
    rate: tried && rate.trim() !== '' && !(num(rate)! >= 0) ? t('inventory.badNumber') : undefined,
    minStock: tried && minStock.trim() !== '' && !(num(minStock)! >= 0) ? t('inventory.badNumber') : undefined,
  }

  const submit = async () => {
    setTried(true)
    setServerError({})
    const bad =
      !nameGu.trim() ||
      unitId === null ||
      (packId !== null && !(num(packSize)! > 0)) ||
      (rate.trim() !== '' && !(num(rate)! >= 0)) ||
      (minStock.trim() !== '' && !(num(minStock)! >= 0))
    if (bad) return
    try {
      const saved = await save.mutateAsync({
        id: product?.id ?? null,
        nameGu,
        nameHi,
        nameEn,
        groupId,
        unitId: unitId!,
        purchaseUnitId: packId,
        purchaseSize: packId === null ? null : num(packSize),
        rate: num(rate),
        rateFrom: rateChanged ? rateFrom : null,
        minStock: num(minStock),
        supplierId,
        active,
      })
      onSaved(t(product ? 'inventory.saved' : 'inventory.added', { name: saved.nameGu }))
    } catch (e) {
      if (apiErrorCode(e) === 'NAME_TAKEN') setServerError({ nameGu: t('errors.PRODUCT_NAME_TAKEN') })
      else setServerError({ form: apiErrorMessage(e, t) })
    }
  }

  const select = <T extends { id: number }>(
    label: string,
    value: number | null,
    onChange: (v: number | null) => void,
    options: T[],
    labelOf: (o: T) => string,
    empty?: string,
    error?: string,
  ) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-label">{label}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className={cn(fieldClass, error && 'border-red-500')}
      >
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {labelOf(o)}
          </option>
        ))}
      </select>
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  )

  return (
    <Modal
      open
      title={product ? t('inventory.editTitle') : t('inventory.addTitle')}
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
        <TranslatedField
          label={t('lookup.nameEn')}
          value={nameEn}
          onChange={setNameEn}
          gu={nameGu}
          hi={nameHi}
          onTranslated={(l, v) => (l === 'gu' ? setNameGu(v) : setNameHi(v))}
          boxLabels={{ gu: t('lookup.nameGu'), hi: t('lookup.nameHi') }}
          boxErrors={{ gu: errors.nameGu }}
          maxLength={150}
          showHint
        />

        {select(t('inventory.group'), groupId, setGroupId, groups.filter((g) => g.active || g.id === groupId), (g) => pickName(g, lang), t('inventory.noGroup'))}

        <div className="grid gap-3 sm:grid-cols-2">
          {select(t('inventory.unit'), unitId, setUnitId, baseUnits, (u) => pickName(u, lang), undefined, errors.unit)}
          {select(t('inventory.supplier'), supplierId, setSupplierId, suppliers.filter((s) => s.active || s.id === supplierId), (s) => s.name, t('inventory.noSupplier'))}
        </div>
        <p className="-mt-1 text-xs text-muted">{t('inventory.unitHint')}</p>

        <fieldset className="space-y-2 rounded-lg bg-brand-soft/50 p-3">
          <legend className="sr-only">{t('inventory.pack')}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {select(t('inventory.pack'), packId, setPackId, packs, (u) => pickName(u, lang), t('inventory.noPack'))}
            <label className="block space-y-1">
              <span className="text-sm font-medium text-label">
                {t('inventory.packSize', { unit: unitName || '…' })}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={packSize}
                disabled={packId === null}
                onChange={(e) => setPackSize(e.target.value)}
                className={cn(fieldClass, errors.pack && 'border-red-500', packId === null && 'opacity-50')}
              />
              {errors.pack && <span className="block text-xs text-red-600">{errors.pack}</span>}
            </label>
          </div>
          <p className="text-xs text-muted">{t('inventory.packHint')}</p>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-label">{t('inventory.rate', { unit: unitName || '…' })}</span>
            <input
              id={`${id}-rate`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className={cn(fieldClass, errors.rate && 'border-red-500')}
            />
            {errors.rate && <span className="block text-xs text-red-600">{errors.rate}</span>}
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-label">{t('inventory.minStock', { unit: unitName || '…' })}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className={cn(fieldClass, errors.minStock && 'border-red-500')}
            />
            {errors.minStock && <span className="block text-xs text-red-600">{errors.minStock}</span>}
          </label>
        </div>
        {rateChanged && (
          <label className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span>{t('inventory.rateFrom')}</span>
            <input
              type="date"
              value={rateFrom}
              onChange={(e) => setRateFrom(e.target.value || todayIso())}
              className="rounded-md border border-amber-300 bg-white px-2 py-1"
            />
            <span className="text-xs">{t('inventory.rateFromHint')}</span>
          </label>
        )}

        {product && rates.data && rates.data.length > 0 && (
          <details className="rounded-lg border border-surface-border text-sm">
            <summary className="cursor-pointer px-3 py-2 font-medium text-label">
              {t('inventory.rateHistory', { count: rates.data.length })}
            </summary>
            <ul className="divide-y divide-surface-border border-t border-surface-border">
              {rates.data.map((r) => (
                <li key={r.id} className="flex justify-between px-3 py-1.5">
                  <span className="text-muted">{t('inventory.from', { date: r.effectiveFrom.split('-').reverse().join('-') })}</span>
                  <span className="font-medium">
                    {money(r.rate)} / {unitName}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-soft/60 px-3 py-2.5">
          <div>
            <div className="text-sm font-medium text-label">{t('inventory.inUse')}</div>
            <div className="text-xs text-muted">{t('inventory.inUseHint')}</div>
          </div>
          <Switch checked={active} onChange={setActive} label={t('inventory.inUse')} />
        </div>
        {serverError.form && <p className="text-sm text-red-600">{serverError.form}</p>}
      </div>
    </Modal>
  )
}
