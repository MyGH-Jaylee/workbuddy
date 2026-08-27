import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import zh from './zh.json'
import en from './en.json'

// 多语言 UI 文案（UIUX §10）；业务数据双语由后端按 ?lang 返回（PRD §4.10）。
const stored = localStorage.getItem('hublit_lang')
i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: stored === 'en' ? 'en' : 'zh',
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
})

export default i18n
