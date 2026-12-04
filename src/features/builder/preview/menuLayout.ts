import { pickName } from '@/lib/names'
import type { Draft, DraftSection } from '../editor/draft'
import type { MenuData } from '../editor/useMenuData'
import { PRINT_WORDS, type PdfLanguage } from './types'

/** What one printed menu line looks like: "લાઈવ મોહનથાળ" or "અંગુર રબડી / સીતાફળ બાસુંદી / મઠો". */
export function printedLines(section: DraftSection, data: MenuData, lang: PdfLanguage): string[] {
  const out: string[] = []
  for (const line of section.lines) {
    const item = data.itemById.get(line.itemId)
    if (!item) continue
    const name = (line.live ? `${PRINT_WORDS[lang].live} ` : '') + pickName(item, lang)
    if (line.choiceWithPrevious && out.length > 0) out[out.length - 1] += ` / ${name}`
    else out.push(name)
  }
  return out
}

export interface PrintedSection {
  key: string
  heading: string | null
  lines: string[]
}

export interface PrintedFunction {
  key: string
  heading: string
  persons: string
  /** dishes without a category heading, printed first as a plain list */
  plain: string[]
  /** headed sections split into two columns, like the PDF */
  columns: [PrintedSection[], PrintedSection[]]
}

/**
 * Turns the draft into what is printed: function headings in the chosen language and
 * category sections balanced over two columns (keeping their order, left column first).
 */
export function layoutMenu(draft: Draft, data: MenuData, lang: PdfLanguage): PrintedFunction[] {
  const w = PRINT_WORDS[lang]
  return draft.functions.map((fn) => {
    const time = fn.timeOfDayId !== null ? data.timeById.get(fn.timeOfDayId) : undefined
    const type = fn.functionTypeId !== null ? data.typeById.get(fn.functionTypeId) : undefined
    const date = fn.date ? `${w.datePrefix}${fn.date.split('-').reverse().join('-')}` : ''
    const title = fn.customTitle.trim() || (type ? pickName(type, lang) : '')
    const heading = [date, time ? pickName(time, lang) : '', title].filter(Boolean).join(' ')

    const plain: string[] = []
    const headed: PrintedSection[] = []
    for (const s of fn.sections) {
      const lines = printedLines(s, data, lang)
      const category = s.categoryId !== null ? data.categoryById.get(s.categoryId) : undefined
      if (!category) plain.push(...lines)
      else headed.push({ key: s.key, heading: pickName(category, lang), lines })
    }

    // balance: fill the left column until it holds about half of all lines (+1 per heading)
    const weight = (s: PrintedSection) => s.lines.length + 1.5
    const total = headed.reduce((n, s) => n + weight(s), 0)
    const left: PrintedSection[] = []
    const right: PrintedSection[] = []
    let acc = 0
    for (const s of headed) {
      if (left.length === 0 || acc + weight(s) / 2 <= total / 2) {
        left.push(s)
        acc += weight(s)
      } else right.push(s)
    }
    return {
      key: fn.key,
      heading,
      persons: fn.persons !== '' ? `${fn.persons} ${w.persons}` : '',
      plain,
      columns: [left, right],
    }
  })
}
