import { catalogs } from './i18n/catalog.js'
import { byId, landmarks, matchesSearch, places } from './travel.js'

export const spreadSize = 6
export const totals = places.length
export const cities = ['臺北市', '新北市']
const featured = [
  ['taipei-101', 'memorial-hall', 'beitou', 'maokong', 'taipei-zoo', 'miramar'],
  ['jiufen', 'shifen', 'tamsui', 'wulai', 'yehliu', 'houtong'],
]

// 第一頁維持原護照的順序，其餘景點跟隨旅遊資料。
export const chapters = cities.map((city, i) => {
  const list = places.filter(place => place.area.startsWith(city))
  return [...featured[i].map(id => byId[id]), ...list.filter(place => !featured[i].includes(place.id))]
})

export function findStamp(id) {
  const city = chapters.findIndex(list => list.some(p => p.id === id))
  if (city < 0) return null
  return { city, page: Math.floor(chapters[city].findIndex(p => p.id === id) / spreadSize) }
}

// 查詢內容會跟著護照保留，換語言後仍要能找到原本輸入的地名或行政區。
const aliases = new Map()
function searchFields(place) {
  if (!aliases.has(place.id)) {
    const names = Object.values(catalogs).flatMap(locale => [locale.name(place), locale.area(place)])
    aliases.set(place.id, [place.keywords, ...names])
  }
  return aliases.get(place.id)
}

export function filterChapters(ids, filter, query) {
  return chapters.map(list => list.filter(p =>
    (filter === '全部' || ids.includes(p.id) === (filter === '已收集')) &&
    (!query || matchesSearch(searchFields(p), query))))
}

export function stampArt(place, ink = true) {
  return 'passport/' + place.id + (ink ? '' : '-outline')
}

export const rewards = [
  { count: 1, title: '初次出發', name: '漫漫歡迎貼紙', art: 'welcome' },
  { count: 10, title: '城市漫遊者', name: '雙北夕陽明信片', art: 'skyline' },
  { count: 20, title: '旅行探險家', name: '漫漫船長造型', art: 'captain', wearable: true },
  { count: 30, title: '山城尋寶家', name: '黃金指南針勳章', art: 'compass' },
  { count: 45, title: '雙北旅行達人', name: '星夜護照封面', art: 'midnight', wearable: true },
  { count: totals, title: '雙北傳奇旅人', name: '黃金漫漫獎盃', art: 'trophy' },
]

export const classic = { title: '雙北八景', name: '八景紀念明信片', art: 'postcard' }
export function hasClassic(ids) {
  return landmarks.every(p => ids.includes(p.id))
}

export function unlockedBy(ids, id) {
  const list = rewards.filter(r => r.count === ids.length)
  if (hasClassic(ids) && landmarks.some(p => p.id === id)) list.push(classic)
  return list
}

export function stampDay(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(date)
}

export function validDates(value) {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(Object.entries(value).filter(([id, day]) =>
    Object.hasOwn(byId, id) && typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))
}
