import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { memberLanguage } from './member-language'
import { catalogs, languageKey, readLanguage } from './catalog'

const Language = createContext(null)
const memberTitles = { '/login': '旅行護照登記處', '/privacy': '隱私權政策', '/terms': '使用條款' }
export const useLanguage = () => useContext(Language)

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(readLanguage)
  const catalog = catalogs[language]
  const { pathname } = useLocation()
  const title = memberTitles[pathname]

  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.title = title
      ? memberLanguage(catalog)(title) + ' · ' + catalog.t.brand
      : catalog.t.brand + (catalog.original ? '｜手繪旅行地圖' : ' · ' + catalog.t.map)
  }, [catalog, language, title])

  useEffect(() => {
    function sync(event) {
      if (event.key === languageKey || event.key === null) setLanguage(readLanguage())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function selectLanguage(code) {
    if (!Object.hasOwn(catalogs, code)) return
    setLanguage(code)
    try { localStorage.setItem(languageKey, code) } catch { /* 仍可在本頁使用 */ }
  }
  return <Language.Provider value={{ ...catalog, selectLanguage }}>{children}</Language.Provider>
}
