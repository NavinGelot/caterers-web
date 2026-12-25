import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { API_ROOT, api } from './client'

// ---------- Landing page (no login) ----------

/**
 * Without the token: an expired login must not turn the public form into a 401 (and a jump to /login).
 * The timeout matters at night: the server is off then and simply doesn't answer.
 */
const publicApi = axios.create({
  baseURL: `${API_ROOT}/public`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 8000,
})

export interface Occasion {
  id: number
  nameGu: string
  nameHi: string | null
  nameEn: string | null
}

export interface InquiryInput {
  name: string
  mobile: string
  /** null = other / not chosen */
  functionTypeId: number | null
}

export function useOccasions() {
  return useQuery({
    queryKey: ['public', 'occasions'],
    queryFn: async () => (await publicApi.get<Occasion[]>('/function-types')).data,
    staleTime: 10 * 60_000,
  })
}

export function useSendInquiry() {
  return useMutation({
    mutationFn: async (input: InquiryInput) => {
      await publicApi.post('/inquiries', input)
    },
  })
}

// ---------- Inquiries page (after login) ----------

export type InquiryStatus = 'NEW' | 'CALLED'

export interface Inquiry {
  id: number
  name: string | null
  mobile: string
  typeGu: string | null
  typeHi: string | null
  typeEn: string | null
  status: InquiryStatus
  createdAt: string
}

const KEY = ['inquiries']

/** Newest first; status = null → all. */
export function useInquiries(status: InquiryStatus | null) {
  return useQuery({
    queryKey: [...KEY, 'list', status],
    queryFn: async () => (await api.get<Inquiry[]>('/inquiries', { params: status ? { status } : {} })).data,
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}

/** The number in the menu; looks for new ones every minute while the app is open. */
export function useNewInquiryCount() {
  return useQuery({
    queryKey: [...KEY, 'newCount'],
    queryFn: async () => (await api.get<{ count: number }>('/inquiries/new-count')).data.count,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
}

export function useSetInquiryStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: InquiryStatus }) => {
      await api.put(`/inquiries/${id}/status`, { status })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteInquiry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/inquiries/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
