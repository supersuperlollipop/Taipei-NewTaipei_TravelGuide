import { languages, messages } from './messages.js'
import { exploreMessages } from './explore-messages.js'
import { foodMessages } from './food-messages.js'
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
  const t = Object.fromEntries(Object.entries({ ...messages, ...exploreMessages, ...foodMessages }).map(([key, row]) => [key, row[index] ?? row[0]]))
  const translated = (row, original) => row?.[index - 1] || original
  const sign = p => translated(names[p.id], p.name)
  const name = p => sign(p).replace('\n', lang === 'th' ? '' : ' ')
  const nextStopName = p => t[p.name] || name(p)
  const districtName = key => translated(districts[key], key)
  const district = p => districtName(p.area.split('・')[1])
  const cityName = key => {
    if (!index || !key) return key
    return (key === '臺北市' ? t.taipei : t.newTaipei) + (lang === 'ja' ? '市' : '')
  }
  const duration = p => p.duration.replace(' 小時', t.hourUnit).replace(' 分鐘', t.minuteUnit)
  const countPlaces = (n, total = false) => lang === 'en' && n === 1
    ? '1 place' : (total ? t.total : t.quantity).replace('#', n)
  const area = p => {
    if (!index) return p.area
    return cityName(p.area.split('・')[0]) + (lang === 'ja' ? '・' : ' · ') + district(p)
  }
  return { lang, label, short, t, translated, sign, name, nextStopName, district, area, districtName, cityName, duration, countPlaces, original: !index }
}
export const catalogs = Object.fromEntries(languages.map((entry, i) => [entry[0], dictionary(entry, i)]))
