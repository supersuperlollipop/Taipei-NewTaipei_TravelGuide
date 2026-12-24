import { languages, messages } from './messages.js'
import { districts, names } from './places.js'

export const defaultLanguage = languages[0][0]
export const languageKey = 'shuangbei.language'

export function readLanguage() {
  try {
    const code = localStorage.getItem(languageKey)
    if (languages.some(([lang]) => lang === code)) return code
  } catch { /* 無法存取偏好設定時，沿用繁中首頁。 */ }
  return defaultLanguage
}

// 文字與顯示用的斷行分開。景點 ID、搜尋後的原始物件與主題網址不隨語言改變。
function dictionary([lang, label, short], index) {
  const t = Object.fromEntries(Object.entries(messages).map(([key, row]) => [key, row[index] ?? row[0]]))
  const sign = p => names[p.id]?.[index - 1] || p.name
  const name = p => sign(p).replace('\n', lang === 'th' ? '' : ' ')
  const district = p => {
    const key = p.area.split('・')[1]
    return districts[key]?.[index - 1] || key
  }
  const area = p => {
    if (!index) return p.area
    const city = p.area.startsWith('臺北') ? t.taipei : t.newTaipei
    return city + (lang === 'ja' ? '市・' : ' · ') + district(p)
  }
  return { lang, label, short, t, sign, name, district, area, original: !index }
}
export const catalogs = Object.fromEntries(languages.map((entry, i) => [entry[0], dictionary(entry, i)]))
