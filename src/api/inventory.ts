import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export type UnitKind = 'WEIGHT' | 'VOLUME' | 'COUNT' | 'PACK'

/** Fixed list: base units (kg, L, piece, bunch …), units converting to them (g, ml, dozen …) and packs (tin, bag …). */
export interface Unit {
  id: number
  code: string
  nameGu: string
  nameHi: string | null
  nameEn: string | null
  kind: UnitKind
  baseCode: string | null
  factor: number | null
  base: boolean
}

/** A raw material. Quantities and the rate are per its base unit. */
export interface Product {
  id: number
  nameGu: string
  nameHi: string | null
  nameEn: string | null
  groupId: number | null
  unitId: number
  unitCode: string
  purchaseUnitId: number | null
  /** base units in one pack (e.g. 15 kg in a tin) */
  purchaseSize: number | null
  /** ₹ per base unit */
  rate: number | null
  /** date the current rate applies from */
  rateFrom: string | null
  minStock: number | null
  supplierId: number | null
  active: boolean
}

export interface ProductInput {
  nameGu: string
  nameHi: string
  nameEn: string
  groupId: number | null
  unitId: number
  purchaseUnitId: number | null
  purchaseSize: number | null
  rate: number | null
  rateFrom: string | null
  minStock: number | null
  supplierId: number | null
  active: boolean
}

export interface RateEntry {
  id: number
  rate: number
  effectiveFrom: string
  createdAt: string
}

export interface Supplier {
  id: number
  name: string
  mobile: string | null
  address: string | null
  notes: string | null
  active: boolean
  productCount: number
}

export interface SupplierInput {
  name: string
  mobile: string
  address: string
  notes: string
  active: boolean
}

const PRODUCTS = ['products']
const SUPPLIERS = ['suppliers']

export function useUnits() {
  return useQuery({
    queryKey: ['units'],
    queryFn: async () => (await api.get<Unit[]>('/units')).data,
    staleTime: Infinity,
  })
}

export function useProducts() {
  return useQuery({ queryKey: PRODUCTS, queryFn: async () => (await api.get<Product[]>('/products')).data })
}

export function useProductRates(id: number | null) {
  return useQuery({
    queryKey: [...PRODUCTS, id, 'rates'],
    queryFn: async () => (await api.get<RateEntry[]>(`/products/${id}/rates`)).data,
    enabled: id !== null,
  })
}

function useInvalidate(key: string[]) {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: key })
}

export function useSaveProduct() {
  const invalidate = useInvalidate(PRODUCTS)
  return useMutation({
    mutationFn: async ({ id, ...input }: ProductInput & { id: number | null }) =>
      id === null
        ? (await api.post<Product>('/products', input)).data
        : (await api.put<Product>(`/products/${id}`, input)).data,
    onSuccess: invalidate,
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidate(PRODUCTS)
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/products/${id}`)
    },
    onSuccess: invalidate,
  })
}

export function useSuppliers() {
  return useQuery({ queryKey: SUPPLIERS, queryFn: async () => (await api.get<Supplier[]>('/suppliers')).data })
}

export function useSaveSupplier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: SupplierInput & { id: number | null }) =>
      id === null
        ? (await api.post<Supplier>('/suppliers', input)).data
        : (await api.put<Supplier>(`/suppliers/${id}`, input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: SUPPLIERS }),
  })
}

export function useDeleteSupplier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/suppliers/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: SUPPLIERS }),
  })
}

/** "₹ 1,250.50" – Indian grouping, no decimals when whole. */
export function money(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return '₹ ' + n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })
}

/** "15" / "2.5" – up to 3 decimals, no trailing zeros. */
export function qty(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return n.toLocaleString('en-IN', { maximumFractionDigits: 3 })
}

export function productMatches(p: Product, q: string): boolean {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  return [p.nameGu, p.nameHi, p.nameEn].some((s) => s?.toLowerCase().includes(needle))
}
