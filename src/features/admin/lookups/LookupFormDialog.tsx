import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { TextField } from '@/components/ui/TextField'
import { FillFromEnglish } from '@/components/FillFromEnglish'
import { useCreateLookup, useUpdateLookup, type Lookup, type LookupKind } from '@/api/lookups'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'

const schema = z.object({
  nameGu: z.string().trim().min(1, 'validation.required').max(100, 'validation.tooLong'),
  nameHi: z.string().trim().max(100, 'validation.tooLong'),
  nameEn: z.string().trim().max(100, 'validation.tooLong'),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

interface Props {
  kind: LookupKind
  /** null = add */
  item: Lookup | null
  /** e.g. "category" in the current language, used in the title */
  singular: string
  onClose: () => void
  onSaved: (message: string) => void
}

export function LookupFormDialog({ kind, item, singular, onClose, onSaved }: Props) {
  const { t } = useTranslation()
  const create = useCreateLookup(kind)
  const update = useUpdateLookup(kind)
  const [formError, setFormError] = useState<string | null>(null)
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
      active: item?.active ?? true,
    },
  })
  const active = useWatch({ control, name: 'active' })

  const onSubmit = async (v: Values) => {
    setFormError(null)
    try {
      const saved = item
        ? await update.mutateAsync({ id: item.id, ...v })
        : await create.mutateAsync(v)
      onSaved(t(item ? 'lookup.saved' : 'lookup.added', { name: saved.nameGu }))
    } catch (e) {
      if (apiErrorCode(e) === 'NAME_TAKEN') setError('nameGu', { message: 'errors.NAME_TAKEN' })
      else setFormError(apiErrorMessage(e, t))
    }
  }

  const [nameGu, nameHi, nameEn] = useWatch({ control, name: ['nameGu', 'nameHi', 'nameEn'] })

  const msg = (k?: string) => (k ? t(k) : undefined)

  return (
    <Modal
      open
      title={item ? t('lookup.editTitle', { what: singular }) : t('lookup.addTitle', { what: singular })}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="lookup-form" disabled={isSubmitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="lookup-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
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
        <div className="flex items-center justify-between gap-3 rounded-lg bg-brand-soft/60 px-3 py-2.5">
          <div>
            <div className="text-sm font-medium text-label">{t('lookup.showInBuilder')}</div>
            <div className="text-xs text-muted">{t('lookup.showInBuilderHint')}</div>
          </div>
          <Switch
            checked={active}
            onChange={(v) => setValue('active', v, { shouldDirty: true })}
            label={t('lookup.showInBuilder')}
          />
        </div>
        {formError && <p className="text-sm text-red-600">{formError}</p>}
      </form>
    </Modal>
  )
}
