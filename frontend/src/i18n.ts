import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import it from './locales/it'
import en from './locales/en'

const browser = navigator.language.slice(0, 2)

void i18n.use(initReactI18next).init({
  resources: { it: { translation: it }, en: { translation: en } },
  lng: browser === 'en' ? 'en' : 'it',
  fallbackLng: 'it',
  interpolation: { escapeValue: false },
})

export default i18n
