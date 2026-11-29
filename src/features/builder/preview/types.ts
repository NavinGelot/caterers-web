export type PdfLanguage = 'en' | 'gu' | 'hi'

export const PDF_LANGUAGES: { code: PdfLanguage; label: string }[] = [
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'en', label: 'English' },
]

export const INVOCATION: Record<PdfLanguage, string> = {
  gu: 'શ્રી ગણેશાય નમઃ',
  hi: 'श्री गणेशाय नमः',
  en: 'Shree Ganeshay Namah',
}

export interface PartyPreview {
  partyName: string
  locality: string
  venue: string
}
