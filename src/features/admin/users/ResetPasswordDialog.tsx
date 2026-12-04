import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { TextField } from '@/components/ui/TextField'
import { useResetPassword, type User } from '@/api/users'
import { apiErrorMessage } from '@/lib/apiError'
import { resetPasswordSchema, type ResetPasswordValues } from './userSchemas'

interface Props {
  user: User
  onClose: () => void
  onSaved: (message: string) => void
}

export function ResetPasswordDialog({ user, onClose, onSaved }: Props) {
  const { t } = useTranslation()
  const reset = useResetPassword()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '' },
  })

  const onSubmit = async (values: ResetPasswordValues) => {
    setFormError(null)
    try {
      await reset.mutateAsync({ id: user.id, newPassword: values.newPassword })
      onSaved(t('users.passwordReset', { name: user.name }))
    } catch (e) {
      setFormError(apiErrorMessage(e, t))
    }
  }

  return (
    <Modal
      open
      title={t('users.resetTitle', { name: user.name })}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="reset-form" disabled={isSubmitting}>
            {t('users.resetPassword')}
          </Button>
        </>
      }
    >
      <form id="reset-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <p className="text-sm text-muted">{t('users.resetHint')}</p>
        <TextField
          label={t('users.newPassword')}
          type="password"
          autoComplete="new-password"
          error={!!errors.newPassword}
          message={errors.newPassword?.message ? t(errors.newPassword.message) : t('validation.password')}
          {...register('newPassword')}
        />
        {formError && <p className="text-sm text-red-600">{formError}</p>}
      </form>
    </Modal>
  )
}
