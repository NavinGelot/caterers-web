import axios from 'axios'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { PdfLanguage } from '@/features/builder/preview/types'

/** A PDF made earlier for an order (the file itself is downloaded separately). */
export interface PdfInfo {
  id: number
  language: PdfLanguage
  fileName: string
  orderVersion: number
  menuPageCount: number
  createdAt: string
  createdByName: string | null
}

const historyKey = (orderId: number) => ['orders', orderId, 'pdfs']

export function usePdfHistory(orderId: number | null) {
  return useQuery({
    queryKey: historyKey(orderId ?? 0),
    queryFn: async () => (await api.get<PdfInfo[]>(`/orders/${orderId}/pdfs`)).data,
    enabled: orderId !== null,
  })
}

export function useInvalidatePdfHistory() {
  const qc = useQueryClient()
  return (orderId: number) => qc.invalidateQueries({ queryKey: historyKey(orderId) })
}

/** Makes a new PDF of the saved order and saves it to the device. */
export async function generatePdf(orderId: number, lang: PdfLanguage): Promise<string> {
  return download(() => api.post<Blob>(`/orders/${orderId}/pdf`, null, { params: { lang }, responseType: 'blob' }))
}

/** Downloads a PDF made earlier, exactly as it was. */
export async function downloadPdf(orderId: number, pdfId: number): Promise<string> {
  return download(() => api.get<Blob>(`/orders/${orderId}/pdfs/${pdfId}`, { responseType: 'blob' }))
}

/** Kitchen sheet of the saved order (not kept). */
export async function downloadKitchenSheet(orderId: number, lang: PdfLanguage): Promise<string> {
  return download(() => api.get<Blob>(`/orders/${orderId}/kitchen-sheet`, { params: { lang }, responseType: 'blob' }))
}

/** Purchase list of the saved order, with or without prices (not kept). */
export async function downloadPurchaseList(orderId: number, lang: PdfLanguage, prices: boolean): Promise<string> {
  return download(() =>
    api.get<Blob>(`/orders/${orderId}/purchase-list`, { params: { lang, prices }, responseType: 'blob' }),
  )
}

async function download(request: () => Promise<{ data: Blob; headers: Record<string, unknown> }>): Promise<string> {
  try {
    const res = await request()
    const name = fileNameOf(String(res.headers['content-disposition'] ?? '')) ?? 'DeepakCaterers.pdf'
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return name
  } catch (e) {
    // with responseType 'blob' the error body is a Blob too – turn it back into JSON for the error messages
    if (axios.isAxiosError(e) && e.response?.data instanceof Blob) {
      try {
        e.response.data = JSON.parse(await e.response.data.text())
      } catch {
        /* not JSON */
      }
    }
    throw e
  }
}

/** filename*=UTF-8''… or filename="…" */
function fileNameOf(disposition: string): string | null {
  const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  if (star) return decodeURIComponent(star[1])
  const plain = /filename="?([^";]+)"?/i.exec(disposition)
  return plain ? plain[1] : null
}
