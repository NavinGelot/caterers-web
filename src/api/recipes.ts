import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Product, Unit } from './inventory'

export interface RecipeLine {
  productId: number
  qty: number
  /** any unit that converts to the raw material's unit (g for kg …) */
  unitId: number
  wastagePct: number
  /** doesn't grow with persons (e.g. 1 gas cylinder per counter) */
  fixed: boolean
}

export interface Recipe {
  itemId: number
  /** false = the dish has no recipe yet */
  exists: boolean
  batchPersons: number
  notes: string | null
  updatedAt: string | null
  lines: RecipeLine[]
}

export interface RecipeSummary {
  itemId: number
  lineCount: number
}

export function useRecipe(itemId: number | null) {
  return useQuery({
    queryKey: ['recipes', itemId],
    queryFn: async () => (await api.get<Recipe>(`/items/${itemId}/recipe`)).data,
    enabled: itemId !== null,
  })
}

/** Which dishes have a recipe (dish id → number of raw materials). */
export function useRecipeSummary() {
  return useQuery({
    queryKey: ['recipes'],
    queryFn: async () => {
      const list = (await api.get<RecipeSummary[]>('/recipes')).data
      return new Map(list.map((r) => [r.itemId, r.lineCount]))
    },
  })
}

export function useSaveRecipe() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ itemId, ...body }: { itemId: number; batchPersons: number; notes: string; lines: RecipeLine[] }) =>
      (await api.put<Recipe>(`/items/${itemId}/recipe`, body)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recipes'] }),
  })
}

/** Quantity of a line in the raw material's own unit (e.g. 3000 g → 3 kg). */
export function baseQty(line: Pick<RecipeLine, 'qty' | 'unitId'>, unitById: Map<number, Unit>): number {
  return line.qty * (unitById.get(line.unitId)?.factor ?? 1)
}

/** Cost of a line for the recipe's batch, with wastage; null when the raw material has no rate. */
export function lineCost(line: RecipeLine, product: Product | undefined, unitById: Map<number, Unit>): number | null {
  if (!product || product.rate === null) return null
  return baseQty(line, unitById) * (1 + line.wastagePct / 100) * product.rate
}
