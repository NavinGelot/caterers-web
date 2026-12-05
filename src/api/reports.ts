import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Names, OrderStatus } from './orders'

export interface ReportCards {
  functionsNext7: number
  personsNext7: number
  functionsNext30: number
  personsNext30: number
  /** Draft / Quoted orders that still have a function from today on */
  waiting: number
  /** Confirmed orders that still have a function from today on */
  confirmed: number
}

export interface UpcomingFunction {
  orderId: number
  orderNo: string
  partyName: string
  partyNameGu: string | null
  partyNameHi: string | null
  status: OrderStatus
  date: string
  timeName: Names | null
  typeName: Names | null
  customTitle: string | null
  persons: number
}

export interface MonthTotals {
  month: number
  orders: number
  functions: number
  persons: number
}

export interface TopDish {
  itemId: number
  name: Names
  times: number
  persons: number
}

export interface Dashboard {
  today: string
  cards: ReportCards
  upcoming: UpcomingFunction[]
  year: number
  years: number[]
  months: MonthTotals[]
  topDishes: TopDish[]
}

/** Dashboard numbers; cancelled orders are never counted. year = null → this year. */
export function useDashboard(year: number | null) {
  return useQuery({
    queryKey: ['reports', 'dashboard', year],
    queryFn: async () => (await api.get<Dashboard>('/reports/dashboard', { params: year ? { year } : {} })).data,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}
