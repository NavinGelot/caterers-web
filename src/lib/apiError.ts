import axios from 'axios'
import type { TFunction } from 'i18next'

/** The backend's problem+json body (see GlobalExceptionHandler). */
interface Problem {
  code?: string
  detail?: string
  errors?: Record<string, string>
}

function problemOf(error: unknown): Problem | null {
  if (axios.isAxiosError(error) && error.response?.data && typeof error.response.data === 'object') {
    return error.response.data as Problem
  }
  return null
}

/** Translated message for an API error, using its stable code (e.g. USERNAME_TAKEN). */
export function apiErrorMessage(error: unknown, t: TFunction): string {
  const p = problemOf(error)
  if (p?.code) {
    const key = `errors.${p.code}`
    const msg = t(key)
    if (msg !== key) return msg
  }
  if (axios.isAxiosError(error) && !error.response) return t('errors.NETWORK')
  return t('errors.GENERIC')
}

/** Field errors from a 400 VALIDATION response, keyed by field name. */
export function apiFieldErrors(error: unknown): Record<string, string> {
  return problemOf(error)?.errors ?? {}
}

/** Error code only, for screens that react to a specific code. */
export function apiErrorCode(error: unknown): string | undefined {
  return problemOf(error)?.code
}
