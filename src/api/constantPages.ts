import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export type PagesPosition = 'FRONT' | 'BACK'

/** One version of the pages before (FRONT) or after (BACK) the menu. */
export interface PagesVersion {
  id: number
  position: PagesPosition
  fileName: string
  pageCount: number
  sizeBytes: number
  /** the version used for new PDFs */
  active: boolean
  uploadedAt: string
  uploadedByName: string | null
  /** customer PDFs made with it (then it can't be deleted) */
  usedByPdfs: number
}

const KEY = ['constant-pages']

export function usePagesVersions() {
  return useQuery({ queryKey: KEY, queryFn: async () => (await api.get<PagesVersion[]>('/constant-pages')).data })
}

export function useUploadPages() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ position, file }: { position: PagesPosition; file: File }) => {
      const form = new FormData()
      form.append('file', file)
      const res = await api.post<{ version: PagesVersion; notA4Pages: number[] }>('/constant-pages', form, {
        params: { position },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return res.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useActivatePages() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => (await api.put<PagesVersion>(`/constant-pages/${id}/activate`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeletePages() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/constant-pages/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/**
 * Picture of one page. Loaded through the API client (it needs the login token) and kept as a
 * blob URL – a version never changes, so it is never fetched twice.
 */
export function usePageImage(id: number, page: number) {
  return useQuery({
    queryKey: [...KEY, id, 'page', page],
    queryFn: async () => {
      const res = await api.get<Blob>(`/constant-pages/${id}/pages/${page}.png`, { responseType: 'blob' })
      return URL.createObjectURL(res.data)
    },
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

/** Opens the PDF of a version in a new tab. */
export async function openPagesPdf(id: number) {
  // open the tab right away (inside the click), so the browser doesn't block it as a pop-up
  const tab = window.open('', '_blank')
  const res = await api.get<Blob>(`/constant-pages/${id}/file`, { responseType: 'blob' })
  const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
  if (tab) tab.location.href = url
  else window.location.href = url
}
