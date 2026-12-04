import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export type OrderStatus = 'DRAFT' | 'QUOTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
export const ORDER_STATUSES: OrderStatus[] = ['DRAFT', 'QUOTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']

export interface Names {
  gu: string
  hi: string | null
  en: string | null
}

// ---------------------------------------------------------------- what the API returns

export interface OrderLine {
  itemId: number
  name: Names
  live: boolean
  choiceWithPrevious: boolean
  note: string | null
}
export interface OrderSection {
  categoryId: number | null
  name: Names | null
  lines: OrderLine[]
}
export interface OrderFunction {
  date: string // yyyy-MM-dd
  timeOfDayId: number | null
  timeName: Names | null
  functionTypeId: number | null
  typeName: Names | null
  customTitle: string | null
  persons: number
  sections: OrderSection[]
}
export interface Order {
  id: number
  orderNo: string
  partyName: string
  locality: string | null
  venue: string | null
  mobile: string | null
  invocation: string | null
  notes: string | null
  /** Gujarati / Hindi versions of party name, locality and venue */
  gu: PartyTextOut | null
  hi: PartyTextOut | null
  status: OrderStatus
  version: number
  createdAt: string
  updatedAt: string
  functions: OrderFunction[]
}
export interface PartyTextOut {
  partyName: string | null
  locality: string | null
  venue: string | null
}
export interface OrderSummary {
  id: number
  orderNo: string
  partyName: string
  locality: string | null
  mobile: string | null
  status: OrderStatus
  firstDate: string | null
  lastDate: string | null
  functionCount: number
  totalPersons: number
  updatedAt: string
}

// ---------------------------------------------------------------- what the API accepts

export interface OrderRequest {
  partyName: string
  locality: string
  venue: string
  mobile: string
  invocation: string
  notes: string
  gu: { partyName: string; locality: string; venue: string }
  hi: { partyName: string; locality: string; venue: string }
  version: number | null
  functions: Array<{
    date: string
    timeOfDayId: number | null
    functionTypeId: number | null
    customTitle: string
    persons: number
    sections: Array<{
      categoryId: number | null
      lines: Array<{ itemId: number; live: boolean; choiceWithPrevious: boolean; note: string }>
    }>
  }>
}

// ---------------------------------------------------------------- hooks

const LIST = ['orders']
const one = (id: number) => ['orders', id]

/** Orders list. {@code from} / {@code to} (yyyy-MM-dd, '' = open) keep orders with a function in that range. */
export function useOrders(q: string, status: OrderStatus | null, from = '', to = '') {
  return useQuery({
    queryKey: [...LIST, { q, status, from, to }],
    queryFn: async () =>
      (
        await api.get<OrderSummary[]>('/orders', {
          params: { q: q || undefined, status: status ?? undefined, from: from || undefined, to: to || undefined },
        })
      ).data,
  })
}

export function useOrder(id: number | null) {
  return useQuery({
    queryKey: one(id ?? 0),
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: id !== null,
    // the editor keeps its own copy; don't refetch underneath it
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  })
}

function useOrderMutation<V>(fn: (v: V) => Promise<Order>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (order) => {
      qc.setQueryData(one(order.id), order)
      qc.invalidateQueries({ queryKey: LIST, exact: false, refetchType: 'none' })
    },
  })
}

export const useCreateOrder = () =>
  useOrderMutation(async (req: OrderRequest) => (await api.post<Order>('/orders', req)).data)

export const useSaveOrder = () =>
  useOrderMutation(async ({ id, ...req }: OrderRequest & { id: number }) => (await api.put<Order>(`/orders/${id}`, req)).data)

export const useSetOrderStatus = () =>
  useOrderMutation(async ({ id, status }: { id: number; status: OrderStatus }) =>
    (await api.put<Order>(`/orders/${id}/status`, { status })).data)

export const useDuplicateOrder = () =>
  useOrderMutation(async (id: number) => (await api.post<Order>(`/orders/${id}/duplicate`)).data)

export function useDeleteOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/orders/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: LIST }),
  })
}

/** "2027-02-14" → "14-02-2027" (as printed on the menu) */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}
