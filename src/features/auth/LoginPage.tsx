import axios from 'axios'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, MOCK_AUTH } from './AuthContext'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { BrandMark } from '@/components/BrandMark'

const schema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
})
type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const { t } = useTranslation()
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const from = (location.state as { from?: string } | null)?.from ?? '/app/orders'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  if (isAuthenticated) return <Navigate to={from} replace />

  const onSubmit = async (values: FormValues) => {
    setError(null)
    try {
      await login(values.username, values.password)
      navigate(from, { replace: true })
    } catch (e) {
      // No answer at all = server off (night) or no internet, not a wrong password
      setError(axios.isAxiosError(e) && !e.response ? t('errors.NETWORK') : t('auth.failed'))
    }
  }

  return (
    <div className="min-h-full flex flex-col">
      <div className="h-3 bg-maroon-900" />
      <div className="h-1 bg-gold-500" />
      <div className="flex justify-end p-4">
        <LanguageSwitcher />
      </div>
      <main className="flex-1 flex items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <BrandMark size="lg" />
          </div>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="bg-cream-25 rounded-xl shadow-sm border border-gold-500/30 p-6 space-y-4"
          >
            <h1 className="text-xl font-semibold text-maroon-900">{t('auth.title')}</h1>
            <TextField
              label={t('auth.username')}
              autoComplete="username"
              autoFocus
              error={!!errors.username}
              {...register('username')}
            />
            <TextField
              label={t('auth.password')}
              type="password"
              autoComplete="current-password"
              error={!!errors.password}
              {...register('password')}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {t('auth.submit')}
            </Button>
            {MOCK_AUTH && <p className="text-xs text-brown-800/70">{t('auth.mockNote')}</p>}
          </form>
        </div>
      </main>
      <div className="h-1 bg-gold-500" />
      <div className="h-6 bg-maroon-900" />
    </div>
  )
}
