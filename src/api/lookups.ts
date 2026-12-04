import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

/** The three small master lists share one API shape. */
export type LookupKind = 'categories' | 'function-types' | 'times-of-day' | 'material-groups'

export interface Lookup {
  id: number
  nameGu: string
  nameHi: string | null
  nameEn: string | null
  sortOrder: number
  /** false = hidden: kept on old orders, not offered for new ones */
  active: boolean
}

export interface LookupInput {
  nameGu: string
  nameHi: string
  nameEn: string
  active: boolean
}

const key = (kind: LookupKind) => ['lookups', kind]

/** Admin list (all, including hidden). */
export function useLookups(kind: LookupKind) {
  return useQuery({
    queryKey: key(kind),
    queryFn: async () => (await api.get<Lookup[]>(`/${kind}`)).data,
  })
}

function useInvalidate(kind: LookupKind) {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: key(kind) })
}

export function useCreateLookup(kind: LookupKind) {
  const invalidate = useInvalidate(kind)
  return useMutation({
    mutationFn: async (input: LookupInput) => (await api.post<Lookup>(`/${kind}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useUpdateLookup(kind: LookupKind) {
  const invalidate = useInvalidate(kind)
  return useMutation({
    mutationFn: async ({ id, ...input }: LookupInput & { id: number }) =>
      (await api.put<Lookup>(`/${kind}/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useDeleteLookup(kind: LookupKind) {
  const invalidate = useInvalidate(kind)
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/${kind}/${id}`)
    },
    onSuccess: invalidate,
  })
}

/** Saves a new order. The list is updated on screen at once and rolled back if saving fails. */
export function useReorderLookups(kind: LookupKind) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ordered: Lookup[]) =>
      (await api.put<Lookup[]>(`/${kind}/order`, { ids: ordered.map((l) => l.id) })).data,
    onMutate: async (ordered) => {
      await qc.cancelQueries({ queryKey: key(kind) })
      const previous = qc.getQueryData<Lookup[]>(key(kind))
      qc.setQueryData(key(kind), ordered)
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key(kind), ctx.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(kind) }),
  })
}
