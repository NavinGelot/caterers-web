/** Anything with names in the three languages (categories, dishes, function types…). */
export interface Multilingual {
  nameGu: string
  nameHi: string | null
  nameEn: string | null
}

/** Name in the wanted language; falls back to Gujarati (the PDF's main language). */
export function pickName(item: Multilingual, lang: string): string {
  if (lang === 'hi' && item.nameHi) return item.nameHi
  if (lang === 'en' && item.nameEn) return item.nameEn
  return item.nameGu
}

/** Which translations are missing, e.g. ['hi'] – shown as a hint in Admin. */
export function missingLanguages(item: Multilingual): Array<'hi' | 'en'> {
  const missing: Array<'hi' | 'en'> = []
  if (!item.nameHi) missing.push('hi')
  if (!item.nameEn) missing.push('en')
  return missing
}

/** Same for names stored on an order ({ gu, hi, en }). */
export function pickNames(n: { gu: string; hi: string | null; en: string | null } | null | undefined, lang: string): string {
  if (!n) return ''
  return pickName({ nameGu: n.gu, nameHi: n.hi, nameEn: n.en }, lang)
}
