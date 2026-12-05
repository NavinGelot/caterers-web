import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Names } from './orders'

/** A raw material needed; qty in its own unit with wastage. rate / cost null = no rate. */
export interface NeededMaterial {
  productId: number
  nameGu: string
  nameHi: string | null
  nameEn: string | null
  groupId: number | null
  unitId: number
  unitCode: string
  qty: number
  rate: number | null
  cost: number | null
  purchaseUnitId: number | null
  purchaseSize: number | null
  packs: number | null
  supplierId: number | null
}

export interface NeededDish {
  itemId: number
  name: Names
  hasRecipe: boolean
  recipeNotes: string | null
}

export interface FunctionNeeds {
  number: number
  date: string | null
  timeName: Names | null
  typeName: Names | null
  customTitle: string | null
  persons: number
  dishes: NeededDish[]
  materials: NeededMaterial[]
  cost: number
  costPerPlate: number | null
}

export interface Requirements {
  orderId: number
  orderNo: string
  partyName: string
  totalPersons: number
  totalCost: number
  costPerPlate: number | null
  functions: FunctionNeeds[]
  total: NeededMaterial[]
  dishesWithoutRecipe: NeededDish[]
  withoutRate: NeededMaterial[]
}

/** Raw materials and cost of the saved order – always fresh (recipes and rates may have changed). */
export function useRequirements(orderId: number | null) {
  return useQuery({
    queryKey: ['orders', orderId, 'requirements'],
    queryFn: async () => (await api.get<Requirements>(`/orders/${orderId}/requirements`)).data,
    enabled: orderId !== null,
    staleTime: 0,
  })
}
