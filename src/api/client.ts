import axios from 'axios'
import { tokenStore } from '@/lib/tokenStore'

/**
 * One axios instance for the whole app.
 * Dev: VITE_API_URL is empty, so /api goes through the Vite proxy to Spring Boot (localhost:8080).
 * Production: the site is on Cloudflare and the API on https://api.deepakcaterers.site (CORS allowed there).
 */
export const API_ROOT = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`

export const api = axios.create({
  baseURL: API_ROOT,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 401) {
      tokenStore.clear()
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)
