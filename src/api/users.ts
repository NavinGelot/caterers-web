import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export interface User {
  id: number
  name: string
  username: string
  mobile: string | null
  /** "Protected": cannot be deleted until switched off */
  deleteLocked: boolean
  /** The logged-in user */
  me: boolean
  createdAt: string
}

export interface UserInput {
  name: string
  username: string
  mobile: string
}

export interface NewUserInput extends UserInput {
  password: string
}

const KEY = ['users']

export function useUsers() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.get<User[]>('/users')).data,
  })
}

function useInvalidateUsers() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: KEY })
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: async (input: NewUserInput) => (await api.post<User>('/users', input)).data,
    onSuccess: invalidate,
  })
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: async ({ id, ...input }: UserInput & { id: number }) =>
      (await api.put<User>(`/users/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ id, newPassword }: { id: number; newPassword: string }) => {
      await api.put(`/users/${id}/password`, { newPassword })
    },
  })
}

export function useSetDeleteLock() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: async ({ id, deleteLocked }: { id: number; deleteLocked: boolean }) =>
      (await api.put<User>(`/users/${id}/delete-lock`, { deleteLocked })).data,
    onSuccess: invalidate,
  })
}

export function useDeleteUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/users/${id}`)
    },
    onSuccess: invalidate,
  })
}

export function useChangeOwnPassword() {
  return useMutation({
    mutationFn: async (input: { currentPassword: string; newPassword: string }) => {
      await api.put('/auth/me/password', input)
    },
  })
}
