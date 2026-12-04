import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { api } from '@/api/client'
import { tokenStore, type StoredUser } from '@/lib/tokenStore'

interface AuthState {
  user: StoredUser | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  /** Keep the top bar in sync after the user renames themself */
  updateName: (name: string) => void
}

const AuthContext = createContext<AuthState | null>(null)

export const MOCK_AUTH = import.meta.env.VITE_MOCK_AUTH === 'true'

interface LoginResponse {
  token: string
  name: string
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredUser | null>(() =>
    tokenStore.get() ? tokenStore.getUser() : null,
  )

  const login = useCallback(async (username: string, password: string) => {
    if (MOCK_AUTH) {
      // Temporary until Spring Boot /auth/login exists
      const u = { name: username }
      tokenStore.set('mock-token', u)
      setUser(u)
      return
    }
    const { data } = await api.post<LoginResponse>('/auth/login', { username, password })
    const u = { name: data.name }
    tokenStore.set(data.token, u)
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  const updateName = useCallback((name: string) => {
    const u = { name }
    tokenStore.setUser(u)
    setUser(u)
  }, [])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, login, logout, updateName }),
    [user, login, logout, updateName],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
