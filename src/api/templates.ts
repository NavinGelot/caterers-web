import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export interface TemplateLine {
  itemId: number
  live: boolean
  choiceWithPrevious: boolean
  note: string | null
}
export interface TemplateSection {
  /** null = dishes without a heading */
  categoryId: number | null
  lines: TemplateLine[]
}
/** A ready-made menu for one function ("Standard Gujarati Lunch"). */
export interface MenuTemplate {
  id: number
  name: string
  functionTypeId: number | null
  timeOfDayId: number | null
  /** false = hidden: not offered in the Menu Builder */
  active: boolean
  sortOrder: number
  dishCount: number
  updatedAt: string
  sections: TemplateSection[]
}
export interface TemplateInput {
  name: string
  functionTypeId: number | null
  timeOfDayId: number | null
  active: boolean
  sections: Array<{
    categoryId: number | null
    lines: Array<{ itemId: number; live: boolean; choiceWithPrevious: boolean; note: string }>
  }>
}

const KEY = ['templates']

/** All templates (Admin); the Builder filters out hidden ones itself. */
export function useTemplates() {
  return useQuery({ queryKey: KEY, queryFn: async () => (await api.get<MenuTemplate[]>('/templates')).data })
}

export function useTemplate(id: number | null) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: async () => (await api.get<MenuTemplate>(`/templates/${id}`)).data,
    enabled: id !== null,
  })
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: KEY })
}

export function useCreateTemplate() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: TemplateInput) => (await api.post<MenuTemplate>('/templates', input)).data,
    onSuccess: invalidate,
  })
}

export function useUpdateTemplate() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...input }: TemplateInput & { id: number }) =>
      (await api.put<MenuTemplate>(`/templates/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useDeleteTemplate() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/templates/${id}`)
    },
    onSuccess: invalidate,
  })
}

/** New display order; shown at once, rolled back if saving fails. */
export function useReorderTemplates() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ordered: MenuTemplate[]) =>
      (await api.put<MenuTemplate[]>('/templates/order', { ids: ordered.map((x) => x.id) })).data,
    onMutate: async (ordered) => {
      await qc.cancelQueries({ queryKey: KEY })
      const previous = qc.getQueryData<MenuTemplate[]>(KEY)
      qc.setQueryData(KEY, ordered)
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(KEY, ctx.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
