import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from './client'

/** One typed word and the spellings offered for it, best first. */
export interface TrWord {
  source: string
  options: string[]
}
export interface TrResult {
  text: string
  words: TrWord[]
}
export interface Transliteration {
  /** false when the suggestion service couldn't be reached (then text = what was typed) */
  available: boolean
  gu: TrResult
  hi: TrResult
}
export type TrLang = 'gu' | 'hi'
export const TR_LANGS: TrLang[] = ['gu', 'hi']

/** Only English letters are converted; Gujarati / Hindi typed directly is left alone. */
export const hasLatin = (s: string) => /[A-Za-z]/.test(s)

export const transliterationKey = (text: string) => ['transliterate', text.toLowerCase()]

export async function fetchTransliteration(text: string): Promise<Transliteration> {
  const { data } = await api.get<Transliteration>('/transliterate', { params: { text } })
  return data
}

/** Gujarati + Hindi for `text`, asked for once the user pauses typing. */
export function useTransliteration(text: string, delayMs = 450) {
  const trimmed = text.trim()
  const [settled, setSettled] = useState(trimmed)
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(trimmed), delayMs)
    return () => window.clearTimeout(id)
  }, [trimmed, delayMs])

  const query = useQuery({
    queryKey: transliterationKey(settled),
    queryFn: () => fetchTransliteration(settled),
    enabled: settled.length > 0 && settled.length <= 250 && hasLatin(settled),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
  })
  return { ...query, settled, upToDate: settled === trimmed }
}

/**
 * Picking another spelling of one word: replaces whichever spelling of that word is in `value`.
 * Returns `value` unchanged if the user has already edited that word away.
 */
export function swapSpelling(value: string, word: TrWord, choice: string): string {
  const current = word.options.filter((o) => o !== choice).find((o) => value.includes(o))
  return current ? value.replace(current, choice) : value
}
