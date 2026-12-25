import { useId, useState } from 'react'
import axios from 'axios'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useOccasions, useSendInquiry } from '@/api/inquiries'
import { apiErrorMessage } from '@/lib/apiError'
import { cn } from '@/lib/cn'
import { parseMobile } from '@/lib/mobile'
import { pickName } from '@/lib/names'

interface FormValues {
  name: string
  mobile: string
  occasion: string
}

const field =
  'min-h-13 w-full rounded-xl border-[1.5px] bg-white px-3.5 text-lg text-ink-900 outline-none focus:border-maroon-700 focus:ring-3 focus:ring-gold-500/50'
const heading = 'text-3xl leading-tight font-bold sm:text-4xl'
const mainButton =
  'min-h-13 w-full cursor-pointer rounded-xl bg-maroon-900 px-6 text-lg font-semibold text-white transition-colors hover:bg-maroon-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:cursor-wait disabled:opacity-60'

/** Name, mobile, occasion → an inquiry in the app. When the server is off (night) it asks to call instead. */
export function InquiryForm() {
  const { t, i18n } = useTranslation()
  const id = useId()
  const occasions = useOccasions()
  const send = useSendInquiry()
  const [sent, setSent] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { name: '', mobile: '', occasion: '' } })

  const onSubmit = (v: FormValues) =>
    send.mutate(
      { name: v.name.trim(), mobile: parseMobile(v.mobile) ?? v.mobile, functionTypeId: Number(v.occasion) || null },
      { onSuccess: () => setSent(true) },
    )

  if (sent)
    return (
      <div role="status" className="space-y-2">
        <h2 className={cn(heading, 'text-maroon-900')}>{t('landing.sent')}</h2>
        <p className="text-lg">{t('landing.sentText')}</p>
      </div>
    )

  if (occasions.isError && !send.isPending)
    return (
      <div role="status" className="space-y-4">
        <h2 className={heading}>{t('landing.book')}</h2>
        <p className="text-lg">{t('landing.closed')}</p>
        <button type="button" className={mainButton} onClick={() => occasions.refetch()} disabled={occasions.isFetching}>
          {t('common.retry')}
        </button>
      </div>
    )

  const noAnswer = axios.isAxiosError(send.error) && !send.error.response
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <h2 className={heading}>{t('landing.book')}</h2>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-name`} className="block font-semibold">
          {t('landing.name')} <span className="font-normal text-muted">({t('landing.optional')})</span>
        </label>
        <input
          id={`${id}-name`}
          autoComplete="name"
          maxLength={100}
          className={cn(field, 'border-[#8C7F77]')}
          {...register('name')}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-mobile`} className="block font-semibold">
          {t('landing.mobile')}
        </label>
        <input
          id={`${id}-mobile`}
          type="tel"
          autoComplete="tel"
          maxLength={20}
          aria-invalid={!!errors.mobile}
          aria-describedby={errors.mobile ? `${id}-mobile-error` : undefined}
          className={cn(field, errors.mobile ? 'border-red-700' : 'border-[#8C7F77]')}
          {...register('mobile', { validate: (v) => parseMobile(v) !== null })}
        />
        {errors.mobile && (
          <p id={`${id}-mobile-error`} role="alert" className="font-semibold text-red-700">
            {t('errors.BAD_MOBILE')}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-occasion`} className="block font-semibold">
          {t('landing.occasion')}
        </label>
        <select id={`${id}-occasion`} className={cn(field, 'border-[#8C7F77]')} {...register('occasion')}>
          <option value="">{t('landing.choose')}</option>
          {occasions.data?.map((o) => (
            <option key={o.id} value={o.id}>
              {pickName(o, i18n.language)}
            </option>
          ))}
          <option value="other">{t('landing.other')}</option>
        </select>
      </div>

      {send.isError && (
        <p role="alert" className="font-semibold text-red-700">
          {noAnswer ? t('landing.closed') : apiErrorMessage(send.error, t)}
        </p>
      )}
      <button type="submit" className={mainButton} disabled={send.isPending}>
        {t('landing.send')}
      </button>
    </form>
  )
}
