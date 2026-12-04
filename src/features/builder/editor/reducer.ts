import { arrayMove } from '@dnd-kit/sortable'
import {
  newFunction,
  newKey,
  type Draft,
  type DraftFunction,
  type DraftLine,
  type DraftSection,
  type PartyTextField,
} from './draft'
import { mergeSections } from './templateSections'

type PartyField = 'partyName' | 'locality' | 'venue' | 'mobile' | 'invocation' | 'notes'
type FunctionField = Partial<Pick<DraftFunction, 'date' | 'timeOfDayId' | 'functionTypeId' | 'customTitle' | 'persons'>>

export type Action =
  | { type: 'load'; draft: Draft }
  | { type: 'party'; field: PartyField; value: string }
  | { type: 'partyText'; lang: 'gu' | 'hi'; field: PartyTextField; value: string }
  | { type: 'addFunction' }
  | { type: 'updateFunction'; fn: string; patch: FunctionField }
  | { type: 'removeFunction'; fn: string }
  | { type: 'copyFunction'; fn: string }
  | { type: 'moveFunction'; from: string; to: string }
  | { type: 'shiftFunction'; fn: string; by: -1 | 1 }
  | {
      type: 'applyTemplate'
      fn: string
      sections: DraftSection[]
      mode: 'replace' | 'add'
      functionTypeId: number | null
      timeOfDayId: number | null
    }
  | { type: 'addSection'; fn: string; categoryId: number | null }
  | { type: 'setSectionCategory'; fn: string; section: string; categoryId: number | null }
  | { type: 'removeSection'; fn: string; section: string }
  | { type: 'moveSection'; fn: string; from: string; to: string }
  | { type: 'addLine'; fn: string; section: string; itemId: number; live: boolean }
  | { type: 'removeLine'; fn: string; section: string; line: string }
  | { type: 'toggleLive'; fn: string; section: string; line: string }
  | { type: 'toggleChoice'; fn: string; section: string; line: string }
  | { type: 'moveLine'; fn: string; section: string; from: string; to: string }

const mapFn = (d: Draft, key: string, f: (fn: DraftFunction) => DraftFunction): Draft => ({
  ...d,
  functions: d.functions.map((fn) => (fn.key === key ? f(fn) : fn)),
})

const mapSection = (fn: DraftFunction, key: string, f: (s: DraftSection) => DraftSection): DraftFunction => ({
  ...fn,
  sections: fn.sections.map((s) => (s.key === key ? f(s) : s)),
})

const mapLine = (s: DraftSection, key: string, f: (l: DraftLine) => DraftLine): DraftSection => ({
  ...s,
  lines: s.lines.map((l) => (l.key === key ? f(l) : l)),
})

const move = <T extends { key: string }>(list: T[], from: string, to: string): T[] => {
  const a = list.findIndex((x) => x.key === from)
  const b = list.findIndex((x) => x.key === to)
  return a < 0 || b < 0 ? list : arrayMove(list, a, b)
}

/** Deep copy with fresh keys (for "copy function"). */
const cloneFunction = (fn: DraftFunction): DraftFunction => ({
  ...fn,
  key: newKey(),
  sections: fn.sections.map((s) => ({ ...s, key: newKey(), lines: s.lines.map((l) => ({ ...l, key: newKey() })) })),
})

export function reducer(d: Draft, a: Action): Draft {
  switch (a.type) {
    case 'load':
      return a.draft
    case 'party':
      return { ...d, [a.field]: a.value }
    case 'partyText':
      return { ...d, [a.lang]: { ...d[a.lang], [a.field]: a.value } }
    case 'addFunction': {
      // a new function starts on the same date as the last one – most weddings run over a few days
      const last = d.functions.at(-1)
      return { ...d, functions: [...d.functions, { ...newFunction(), date: last?.date ?? '' }] }
    }
    case 'updateFunction':
      return mapFn(d, a.fn, (fn) => ({ ...fn, ...a.patch }))
    case 'removeFunction':
      return { ...d, functions: d.functions.filter((fn) => fn.key !== a.fn) }
    case 'copyFunction': {
      const i = d.functions.findIndex((fn) => fn.key === a.fn)
      if (i < 0) return d
      const functions = [...d.functions]
      functions.splice(i + 1, 0, cloneFunction(d.functions[i]))
      return { ...d, functions }
    }
    case 'moveFunction':
      return { ...d, functions: move(d.functions, a.from, a.to) }
    case 'shiftFunction': {
      const i = d.functions.findIndex((fn) => fn.key === a.fn)
      const j = i + a.by
      if (i < 0 || j < 0 || j >= d.functions.length) return d
      return { ...d, functions: arrayMove(d.functions, i, j) }
    }
    case 'applyTemplate':
      // occasion / time from the template only fill empty fields – never change what was chosen
      return mapFn(d, a.fn, (fn) => ({
        ...fn,
        functionTypeId: fn.functionTypeId ?? a.functionTypeId,
        timeOfDayId: fn.timeOfDayId ?? a.timeOfDayId,
        sections: a.mode === 'replace' ? a.sections : mergeSections(fn.sections, a.sections),
      }))
    case 'addSection':
      return mapFn(d, a.fn, (fn) => ({
        ...fn,
        sections: [...fn.sections, { key: newKey(), categoryId: a.categoryId, lines: [] }],
      }))
    case 'setSectionCategory':
      return mapFn(d, a.fn, (fn) => mapSection(fn, a.section, (s) => ({ ...s, categoryId: a.categoryId })))
    case 'removeSection':
      return mapFn(d, a.fn, (fn) => ({ ...fn, sections: fn.sections.filter((s) => s.key !== a.section) }))
    case 'moveSection':
      return mapFn(d, a.fn, (fn) => ({ ...fn, sections: move(fn.sections, a.from, a.to) }))
    case 'addLine':
      return mapFn(d, a.fn, (fn) =>
        mapSection(fn, a.section, (s) => ({
          ...s,
          lines: [...s.lines, { key: newKey(), itemId: a.itemId, live: a.live, choiceWithPrevious: false, note: '' }],
        })),
      )
    case 'removeLine':
      return mapFn(d, a.fn, (fn) =>
        mapSection(fn, a.section, (s) => {
          const lines = s.lines.filter((l) => l.key !== a.line)
          // the first remaining dish can't be "or previous"
          return { ...s, lines: lines.map((l, i) => (i === 0 ? { ...l, choiceWithPrevious: false } : l)) }
        }),
      )
    case 'toggleLive':
      return mapFn(d, a.fn, (fn) => mapSection(fn, a.section, (s) => mapLine(s, a.line, (l) => ({ ...l, live: !l.live }))))
    case 'toggleChoice':
      return mapFn(d, a.fn, (fn) =>
        mapSection(fn, a.section, (s) => mapLine(s, a.line, (l) => ({ ...l, choiceWithPrevious: !l.choiceWithPrevious }))),
      )
    case 'moveLine':
      return mapFn(d, a.fn, (fn) =>
        mapSection(fn, a.section, (s) => {
          const lines = move(s.lines, a.from, a.to)
          return { ...s, lines: lines.map((l, i) => (i === 0 ? { ...l, choiceWithPrevious: false } : l)) }
        }),
      )
  }
}
