import type { Unit } from '@/api/inventory'
import { pickName } from './names'

const fmt = (n: number, digits: number) => n.toLocaleString('en-IN', { maximumFractionDigits: digits })

/** "10.5 kg"; below 1 kg / 1 L in grams / ml ("750 g"), like the kitchen sheet. */
export function formatQty(qty: number, unitCode: string, units: Unit[], lang: string): string {
  const byCode = (c: string) => units.find((u) => u.code === c)
  const small = unitCode === 'kg' ? 'g' : unitCode === 'L' ? 'ml' : null
  if (small && qty > 0 && qty < 1) {
    const u = byCode(small)
    if (u) return `${fmt(Math.round(qty * 1000), 0)} ${pickName(u, lang)}`
  }
  const u = byCode(unitCode)
  return `${fmt(qty, 2)} ${u ? pickName(u, lang) : unitCode}`
}
