import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { TextField } from '@/components/ui/TextField'
import { useCreateUser, useUpdateUser, type User } from '@/api/users'
import { apiErrorCode, apiErrorMessage } from '@/lib/apiError'
import { useAuth } from '@/features/auth/AuthContext'
import { newUserSchema, userDetailsSchema, type NewUserValues } from './userSchemas'

interface Props {
  /** null = add a new user */
  user: User | null
  onClose: () => void
  onSaved: (message: string) => void
}

/** Add / edit user. Password is only asked when adding (use "Reset password" later). */
export function UserFormDialog({ user, onClose, onSaved }: Props) {
  const { t } = useTranslation()
  const { updateName } = useAuth()
  const isNew = user === null
  const create = useCreateUser()
  const update = useUpdateUser()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewUserValues>({
    // the edit form has no password field, so it validates without it
    resolver: zodResolver((isNew ? newUserSchema : userDetailsSchema) as typeof newUserSchema),
    defaultValues: {
      name: user?.name ?? '',
      username: user?.username ?? '',
      mobile: user?.mobile ?? '',
      password: '',
    },
  })

  const onSubmit = async (values: NewUserValues) => {
    setFormError(null)
    try {
      if (isNew) {
        await create.mutateAsync(values)
        onSaved(t('users.added', { name: values.name.trim() }))
      } else {
        const saved = await update.mutateAsync({
          id: user.id,
          name: values.name,
          username: values.username,
          mobile: values.mobile,
        })
        if (saved.me) updateName(saved.name)
        onSaved(t('users.saved', { name: saved.name }))
      }
    } catch (e) {
      const code = apiErrorCode(e)
      if (code === 'USERNAME_TAKEN') setError('username', { message: 'errors.USERNAME_TAKEN' })
      else if (code === 'MOBILE_TAKEN') setError('mobile', { message: 'errors.MOBILE_TAKEN' })
      else setFormError(apiErrorMessage(e, t))
    }
  }

  const msg = (key?: string) => (key ? t(key) : undefined)

  return (
    <Modal
      open
      title={isNew ? t('users.addTitle') : t('users.editTitle')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="user-form" disabled={isSubmitting}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <TextField
          label={t('users.name')}
          error={!!errors.name}
          message={msg(errors.name?.message)}
          {...register('name')}
        />
        <TextField
          label={t('users.username')}
          autoCapitalize="none"
          autoCorrect="off"
          error={!!errors.username}
          message={msg(errors.username?.message) ?? t('users.usernameHint')}
          {...register('username')}
        />
        <TextField
          label={t('users.mobileOptional')}
          inputMode="numeric"
          maxLength={10}
          error={!!errors.mobile}
          message={msg(errors.mobile?.message)}
          {...register('mobile')}
        />
        {isNew && (
          <TextField
            label={t('users.password')}
            type="password"
            autoComplete="new-password"
            error={!!errors.password}
            message={msg(errors.password?.message) ?? t('validation.password')}
            {...register('password')}
          />
        )}
        {formError && <p className="text-sm text-red-600">{formError}</p>}
      </form>
    </Modal>
  )
}
