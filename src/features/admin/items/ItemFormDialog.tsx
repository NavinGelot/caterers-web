import { useId, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { TextField } from '@/components/ui/TextField'
import { FillFromEnglish } from '@/components/FillFromEnglish'
import { useCreateItem, useUpdateItem, type Item } from '@/api/items'
import type { Lookup } from '@/api/lookups'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { pickName } from '@/lib/names'

const schema = z.object({
  nameGu: z.string().trim().min(1, 'validation.required').max(150, 'validation.tooLong'),
  nameHi: z.string().trim().max(150, 'validation.tooLong'),
  nameEn: z.string().trim().max(150, 'validation.tooLong'),
  /** '' = no category */
  categoryId: z.string(),
  live: z.boolean(),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

interface Props {
  /** null = add */
  item: Item | null
  categories: Lookup[]
  /** category preselected when adding (the chip that is currently selected) */
  defaultCategoryId: number | null
  onClose: () => void
  onSaved: (message: string) => void
}

export function ItemFormDialog({ item, categories, defaultCategoryId, onClose, onSaved }: Props) {
  const { t, i18n } = useTranslation()
  const create = useCreateItem()
  const update = useUpdateItem()
  const [formError, setFormError] = useState<string | null>(null)
  const selectId = useId()
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      nameGu: item?.nameGu ?? '',
      nameHi: item?.nameHi ?? '',
      nameEn: item?.nameEn ?? '',
      categoryId: String(item ? (item.categoryId ?? '') : (defaultCategoryId ?? '')),
      live: item?.live ?? false,
      active: item?.active ?? true,
    },
  })
  const live = useWatch({ control, name: 'live' })
  const active = useWatch({ control, name: 'active' })

  const onSubmit = async (v: Values) => {
    setFormError(null)
    const input = { ...v, categoryId: v.categoryId === '' ? null : Number(v.categoryId) }
    try {
      const saved = item ? await update.mutateAsync({ id: item.id, ...input }) : await create.mutateAsync(input)
      onSaved(t(item ? 'items.saved' : 'items.added', { name: saved.nameGu }))
    } catch (e) {
      if (apiErrorCode(e) === 'NAME_TAKEN') setError('nameGu', { message: 'errors.DISH_NAME_TAKEN' })
      else setFormError(apiErrorMessage(e, t))
    }
  }

  const [nameGu, nameHi, nameEn] = useWatch({ control, name: ['nameGu', 'nameHi', 'nameEn'] })

  const msg = (k?: string) => (k ? t(k) : undefined)

  return (
    <Modal
      open
      title={item ? t('items.editTitle') : t('items.addTitle')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="item-form" disabled={isSubmitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="item-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <TextField
          label={t('lookup.nameGu')}
          lang="gu"
          className="font-gu"
          error={!!errors.nameGu}
          message={msg(errors.nameGu?.message) ?? t('lookup.nameGuHint')}
          {...register('nameGu')}
        />
        <TextField
          label={t('lookup.nameHi')}
          lang="hi"
          className="font-hi"
          error={!!errors.nameHi}
          message={msg(errors.nameHi?.message)}
          {...register('nameHi')}
        />
        <TextField
          label={t('lookup.nameEn')}
          lang="en"
          error={!!errors.nameEn}
          message={msg(errors.nameEn?.message)}
          {...register('nameEn')}
        />
        <FillFromEnglish
          english={nameEn}
          gu={nameGu}
          hi={nameHi}
          onFill={(lang, value) =>
            setValue(lang === 'gu' ? 'nameGu' : 'nameHi', value, { shouldDirty: true, shouldValidate: lang === 'gu' })
          }
        />

        <div className="space-y-1">
          <label htmlFor={selectId} className="block text-sm font-medium text-label">
            {t('items.category')}
          </label>
          <select
            id={selectId}
            className="w-full rounded-lg border border-label/20 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-strong focus:ring-2 focus:ring-brand-strong/15 sm:py-2 sm:text-sm"
            {...register('categoryId')}
          >
            <option value="">{t('items.noCategory')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {pickName(c, i18n.language)}
                {!c.active ? ` (${t('lookup.hidden')})` : ''}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted">{t('items.categoryHint')}</p>
        </div>

        <ToggleRow
          label={t('items.live')}
          hint={t('items.liveHint')}
          checked={live}
          onChange={(v) => setValue('live', v, { shouldDirty: true })}
        />
        <ToggleRow
          label={t('lookup.showInBuilder')}
          hint={t('lookup.showInBuilderHint')}
          checked={active}
          onChange={(v) => setValue('active', v, { shouldDirty: true })}
        />
        {formError && <p className="text-sm text-red-600">{formError}</p>}
      </form>
    </Modal>
  )
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-soft/60 px-3 py-2.5">
      <div>
        <div className="text-sm font-medium text-label">{label}</div>
        <div className="text-xs text-muted">{hint}</div>
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  )
}
