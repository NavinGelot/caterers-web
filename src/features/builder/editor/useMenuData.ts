import { useMemo } from 'react'
import { useItems, type Item } from '@/api/items'
import { useLookups, type Lookup } from '@/api/lookups'

/** Everything the order editor and preview need from Admin, with id → entry maps. */
export function useMenuData() {
  const items = useItems()
  const categories = useLookups('categories')
  const types = useLookups('function-types')
  const times = useLookups('times-of-day')

  return useMemo(() => {
    const byId = <T extends { id: number }>(list: T[] = []) => new Map(list.map((x) => [x.id, x]))
    return {
      ready: !!(items.data && categories.data && types.data && times.data),
      error: items.isError || categories.isError || types.isError || times.isError,
      items: items.data ?? ([] as Item[]),
      categories: categories.data ?? ([] as Lookup[]),
      types: types.data ?? ([] as Lookup[]),
      times: times.data ?? ([] as Lookup[]),
      itemById: byId(items.data),
      categoryById: byId(categories.data),
      typeById: byId(types.data),
      timeById: byId(times.data),
    }
  }, [items.data, categories.data, types.data, times.data, items.isError, categories.isError, types.isError, times.isError])
}

export type MenuData = ReturnType<typeof useMenuData>
