import type { MenuTemplate, TemplateInput } from '@/api/templates'
import { newKey, type DraftFunction, type DraftSection } from './draft'
import type { MenuData } from './useMenuData'

/**
 * Template → editor sections. Dishes that were hidden (or deleted) since the template was made
 * are left out and counted, so the screen can say so.
 */
export function sectionsFromTemplate(t: MenuTemplate, data: MenuData): { sections: DraftSection[]; skipped: number } {
  let skipped = 0
  const sections: DraftSection[] = []
  for (const s of t.sections) {
    const lines = s.lines.filter((l) => {
      const ok = data.itemById.get(l.itemId)?.active === true
      if (!ok) skipped++
      return ok
    })
    if (lines.length === 0 && s.lines.length > 0) continue
    const category = s.categoryId !== null ? data.categoryById.get(s.categoryId) : undefined
    sections.push({
      key: newKey(),
      categoryId: category ? s.categoryId : null,
      lines: lines.map((l, i) => ({
        key: newKey(),
        itemId: l.itemId,
        live: l.live,
        choiceWithPrevious: i > 0 && l.choiceWithPrevious,
        note: l.note ?? '',
      })),
    })
  }
  return { sections, skipped }
}

/**
 * "Add to what's there": dishes go into the section with the same category (or a new one at the
 * end); a dish already in that section isn't added twice.
 */
export function mergeSections(existing: DraftSection[], incoming: DraftSection[]): DraftSection[] {
  const result = existing.map((s) => ({ ...s, lines: [...s.lines] }))
  for (const inc of incoming) {
    const target = result.find((s) => s.categoryId === inc.categoryId)
    if (!target) {
      result.push(inc)
      continue
    }
    const have = new Set(target.lines.map((l) => l.itemId))
    for (const l of inc.lines) {
      if (have.has(l.itemId)) continue
      target.lines.push({ ...l, choiceWithPrevious: target.lines.length > 0 && l.choiceWithPrevious })
      have.add(l.itemId)
    }
  }
  return result
}

/** A function (or the template editor's working copy) → what the API saves. */
export function templateInput(
  fn: Pick<DraftFunction, 'sections' | 'functionTypeId' | 'timeOfDayId'>,
  name: string,
  active = true,
): TemplateInput {
  return {
    name: name.trim(),
    functionTypeId: fn.functionTypeId,
    timeOfDayId: fn.timeOfDayId,
    active,
    sections: fn.sections
      .filter((s) => s.lines.length > 0)
      .map((s) => ({
        categoryId: s.categoryId,
        lines: s.lines.map((l, i) => ({
          itemId: l.itemId,
          live: l.live,
          choiceWithPrevious: i > 0 && l.choiceWithPrevious,
          note: l.note,
        })),
      })),
  }
}
