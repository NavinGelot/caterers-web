/** Gujarati (૦–૯) and Hindi (०–९) digits → 0–9 */
const toLatinDigits = (s: string) =>
  s.replace(/[૦-૯]/g, (c) => String(c.charCodeAt(0) - 0x0ae6)).replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x0966))

/** "+91 98765 43210" → "9876543210"; null when it isn't an Indian mobile number. Same rule as the API. */
export function parseMobile(input: string): string | null {
  const digits = toLatinDigits(input)
    .replace(/\D/g, '')
    .replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? digits : null
}

/** "9876543210" → "98765 43210" */
export const formatMobile = (mobile: string) => mobile.replace(/^(\d{5})(\d{5})$/, '$1 $2')
