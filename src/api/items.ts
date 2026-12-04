import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export interface Item {
  id: number
  nameGu: string
  nameHi: string | null
  nameEn: string | null
  /** default category; null = none (e.g. breakfast items) */
  categoryId: number | null
  /** "લાઈવ" counter */
  live: boolean
  /** false = hidden: kept on old orders, not offered for new ones */
  active: boolean
}

export interface ItemInput {
  nameGu: string
  nameHi: string
  nameEn: string
  categoryId: number | null
  live: boolean
  active: boolean
}

const KEY = ['items']

/** All dishes (a few hundred at most), in menu order. Filtering happens in the browser for instant search. */
export function useItems() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.get<Item[]>('/items')).data,
  })
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: KEY })
}

export function useCreateItem() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: ItemInput) => (await api.post<Item>('/items', input)).data,
    onSuccess: invalidate,
  })
}

export function useUpdateItem() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...input }: ItemInput & { id: number }) =>
      (await api.put<Item>(`/items/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useDeleteItem() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/items/${id}`)
    },
    onSuccess: invalidate,
  })
}

/** Same rule as the server: case-insensitive "contains" on any of the three names. */
export function itemMatches(item: Item, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [item.nameGu, item.nameHi, item.nameEn].some((n) => n?.toLowerCase().includes(q))
}
