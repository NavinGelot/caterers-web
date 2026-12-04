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

/** Words printed around the menu, per PDF language (as in the sample PDF). */
export const PRINT_WORDS: Record<PdfLanguage, { datePrefix: string; persons: string; live: string }> = {
  gu: { datePrefix: 'તા.', persons: 'માણસો', live: 'લાઈવ' },
  hi: { datePrefix: 'दि.', persons: 'व्यक्ति', live: 'लाइव' },
  en: { datePrefix: '', persons: 'Persons', live: 'Live' },
}
