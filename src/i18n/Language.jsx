import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { catalogs, languageKey, readLanguage } from './catalog'

const Language = createContext(null)
export const useLanguage = () => useContext(Language)

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(readLanguage)
  const catalog = catalogs[language]

  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.title = catalog.t.brand + (catalog.original ? '｜手繪旅行地圖' : ' · ' + catalog.t.map)
  }, [catalog, language])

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
