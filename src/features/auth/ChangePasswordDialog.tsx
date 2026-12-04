import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { TextField } from '@/components/ui/TextField'
import { useChangeOwnPassword } from '@/api/users'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import {
  changeOwnPasswordSchema,
  type ChangeOwnPasswordValues,
} from '@/features/admin/users/userSchemas'

/** "Change my password" – opened from the top bar in both areas. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const change = useChangeOwnPassword()
  const [done, setDone] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangeOwnPasswordValues>({
    resolver: zodResolver(changeOwnPasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = async (v: ChangeOwnPasswordValues) => {
    setFormError(null)
    try {
      await change.mutateAsync({ currentPassword: v.currentPassword, newPassword: v.newPassword })
      setDone(true)
    } catch (e) {
      if (apiErrorCode(e) === 'WRONG_CURRENT_PASSWORD') {
        setError('currentPassword', { message: 'errors.WRONG_CURRENT_PASSWORD' })
      } else {
        setFormError(apiErrorMessage(e, t))
      }
    }
  }

  const msg = (key?: string) => (key ? t(key) : undefined)

  return (
    <Modal
      open
      title={t('account.changePassword')}
      onClose={onClose}
      footer={
        done ? (
          <Button onClick={onClose} data-autofocus>
            {t('common.close')}
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="own-password-form" disabled={isSubmitting}>
              {t('common.save')}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <p className="text-sm text-green-700">✓ {t('account.passwordChanged')}</p>
      ) : (
        <form id="own-password-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <TextField
            label={t('account.currentPassword')}
            type="password"
            autoComplete="current-password"
            error={!!errors.currentPassword}
            message={msg(errors.currentPassword?.message)}
            {...register('currentPassword')}
          />
          <TextField
            label={t('users.newPassword')}
            type="password"
            autoComplete="new-password"
            error={!!errors.newPassword}
            message={msg(errors.newPassword?.message) ?? t('validation.password')}
            {...register('newPassword')}
          />
          <TextField
            label={t('account.confirmPassword')}
            type="password"
            autoComplete="new-password"
            error={!!errors.confirmPassword}
            message={msg(errors.confirmPassword?.message)}
            {...register('confirmPassword')}
          />
          {formError && <p className="text-sm text-red-600">{formError}</p>}
        </form>
      )}
    </Modal>
  )
}
