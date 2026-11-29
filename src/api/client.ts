import axios from 'axios'
import { tokenStore } from '@/lib/tokenStore'

/**
 * One axios instance for the whole app.
 * baseURL is relative: in dev Vite proxies /api to Spring Boot (localhost:8080),
 * in production CloudFront routes /api/* to EC2 — same domain, no CORS.
 */
export const api = axios.create({
  baseURL: '/api/v1',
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
