import type { Order, OrderRequest } from '@/api/orders'

/**
 * The editor's working copy of an order. Every function / section / line has a local `key`
 * (stable while dragging); everything else mirrors the API request.
 */
export interface DraftLine {
  key: string
  itemId: number
  live: boolean
  choiceWithPrevious: boolean
  note: string
}
export interface DraftSection {
  key: string
  categoryId: number | null
  lines: DraftLine[]
}
export interface DraftFunction {
  key: string
  date: string
  timeOfDayId: number | null
  functionTypeId: number | null
  customTitle: string
  /** '' while the field is empty */
  persons: number | ''
  sections: DraftSection[]
}
/** Party name, locality and venue in one PDF language (Gujarati or Hindi). '' = print what was typed. */
export interface PartyText {
  partyName: string
  locality: string
  venue: string
}
export type PartyTextField = keyof PartyText
const emptyPartyText = (): PartyText => ({ partyName: '', locality: '', venue: '' })

export interface Draft {
  partyName: string
  locality: string
  venue: string
  mobile: string
  invocation: string
  notes: string
  gu: PartyText
  hi: PartyText
  functions: DraftFunction[]
}

let counter = 0
export const newKey = () => `k${Date.now().toString(36)}${(counter++).toString(36)}`

export const DEFAULT_INVOCATION = 'શ્રી ગણેશાય નમઃ'

export function emptyDraft(): Draft {
  return { partyName: '', locality: '', venue: '', mobile: '', invocation: DEFAULT_INVOCATION, notes: '',
    gu: emptyPartyText(), hi: emptyPartyText(), functions: [] }
}

export function newFunction(): DraftFunction {
  return { key: newKey(), date: '', timeOfDayId: null, functionTypeId: null, customTitle: '', persons: '', sections: [] }
}

export function draftFromOrder(o: Order): Draft {
  return {
    partyName: o.partyName,
    locality: o.locality ?? '',
    venue: o.venue ?? '',
    mobile: o.mobile ?? '',
    invocation: o.invocation ?? '',
    notes: o.notes ?? '',
    gu: { partyName: o.gu?.partyName ?? '', locality: o.gu?.locality ?? '', venue: o.gu?.venue ?? '' },
    hi: { partyName: o.hi?.partyName ?? '', locality: o.hi?.locality ?? '', venue: o.hi?.venue ?? '' },
    functions: o.functions.map((f) => ({
      key: newKey(),
      date: f.date,
      timeOfDayId: f.timeOfDayId,
      functionTypeId: f.functionTypeId,
      customTitle: f.customTitle ?? '',
      persons: f.persons,
      sections: f.sections.map((s) => ({
        key: newKey(),
        categoryId: s.categoryId,
        lines: s.lines.map((l) => ({
          key: newKey(),
          itemId: l.itemId,
          live: l.live,
          choiceWithPrevious: l.choiceWithPrevious,
          note: l.note ?? '',
        })),
      })),
    })),
  }
}

export function toRequest(d: Draft, version: number | null): OrderRequest {
  return {
    partyName: d.partyName.trim(),
    locality: d.locality,
    venue: d.venue,
    mobile: d.mobile.trim(),
    invocation: d.invocation,
    notes: d.notes,
    gu: { partyName: d.gu.partyName.trim(), locality: d.gu.locality.trim(), venue: d.gu.venue.trim() },
    hi: { partyName: d.hi.partyName.trim(), locality: d.hi.locality.trim(), venue: d.hi.venue.trim() },
    version,
    functions: d.functions.map((f) => ({
      date: f.date,
      timeOfDayId: f.timeOfDayId,
      functionTypeId: f.functionTypeId,
      customTitle: f.customTitle,
      persons: f.persons === '' ? 0 : f.persons,
      sections: f.sections.map((s) => ({
        categoryId: s.categoryId,
        lines: s.lines.map((l, i) => ({
          itemId: l.itemId,
          live: l.live,
          choiceWithPrevious: i > 0 && l.choiceWithPrevious,
          note: l.note,
        })),
      })),
    })),
  }
}

/** Comparable form (without keys) to know if there are unsaved changes. */
export function fingerprint(d: Draft): string {
  return JSON.stringify(toRequest(d, null))
}

export interface DraftErrors {
  partyName?: string
  mobile?: string
  functions: Record<string, { date?: string; persons?: string; dishes?: string }>
  /** first problem as a sentence key, for the banner */
  first?: string
}

/** Checks before saving (same rules as the server). Messages are i18n keys. */
export function validate(d: Draft): DraftErrors {
  const e: DraftErrors = { functions: {} }
  if (!d.partyName.trim()) e.partyName = 'validation.required'
  for (const f of d.functions) {
    const fe: { date?: string; persons?: string; dishes?: string } = {}
    if (!f.date) fe.date = 'validation.required'
    if (f.persons === '' || f.persons < 1) fe.persons = 'order.personsRule'
    if (!f.sections.some((s) => s.lines.length > 0)) fe.dishes = 'order.needsDish'
    if (fe.date || fe.persons || fe.dishes) e.functions[f.key] = fe
  }
  if (!/^$|^[0-9]{10}$/.test(d.mobile.trim())) e.mobile = 'validation.mobile'
  if (e.partyName || e.mobile) e.first = 'order.fixParty'
  else if (Object.keys(e.functions).length) e.first = 'order.fixFunctions'
  return e
}

/** What a PDF language prints for party name / locality / venue: its own version, else what was typed. */
export function partyFor(d: Draft, lang: 'gu' | 'hi' | 'en', field: PartyTextField): string {
  const own = lang === 'en' ? '' : d[lang][field].trim()
  return own || d[field].trim()
}

export const hasErrors = (e: DraftErrors) => !!e.first
