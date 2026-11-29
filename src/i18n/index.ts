import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import gu from './locales/gu.json'
import hi from './locales/hi.json'

export const UI_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'hi', label: 'हिन्दी' },
] as const

export type UiLanguage = (typeof UI_LANGUAGES)[number]['code']

const STORAGE_KEY = 'dc.uiLang'

function readSavedLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'gu' || saved === 'hi') return saved
  } catch {
    /* storage unavailable */
  }
  return 'en'
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, gu: { translation: gu }, hi: { translation: hi } },
  lng: readSavedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

// Keep <html lang> in sync so the right font is used, and remember the choice
function applyLanguage(lng: string) {
  document.documentElement.lang = lng
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    /* ignore */
  }
}
applyLanguage(i18n.language)
i18n.on('languageChanged', applyLanguage)

export default i18n
