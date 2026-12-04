import { z } from 'zod'

// Same rules as the backend (UserDtos). Messages are i18n keys.
const USERNAME = /^[A-Za-z0-9._-]{3,60}$/
const MOBILE = /^$|^[0-9]{10}$/

export const userDetailsSchema = z.object({
  name: z.string().trim().min(1, 'validation.required').max(100, 'validation.tooLong'),
  username: z.string().trim().regex(USERNAME, 'validation.username'),
  mobile: z.string().trim().regex(MOBILE, 'validation.mobile'),
})

export const newUserSchema = userDetailsSchema.extend({
  password: z.string().min(6, 'validation.password').max(72, 'validation.password'),
})

export const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'validation.password').max(72, 'validation.password'),
})

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.required'),
    newPassword: z.string().min(6, 'validation.password').max(72, 'validation.password'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordsDontMatch',
  })

export type UserDetailsValues = z.infer<typeof userDetailsSchema>
export type NewUserValues = z.infer<typeof newUserSchema>
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
export type ChangeOwnPasswordValues = z.infer<typeof changeOwnPasswordSchema>
