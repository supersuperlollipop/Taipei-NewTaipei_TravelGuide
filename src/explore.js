import { byId, searchPlaces } from './travel.js'

// 同一主題內，每個景點只出現一次。順序也是各區預覽的優先順序。
const section = (name, title, icon, ids) => ({ name, title, icon, ids })
const parks = section('公園', '公園與庭園', 1, [
  'daan-park', 'dahu-park', 'botanical-garden', 'lin-garden', 'metropolitan-park', 'bali',
])
const streets = section('老街', '老街與巷弄', 2, [
  'jiufen', 'dihua-street', 'shifen', 'tamsui-old-street', 'pingxi', 'sanxia',
  'yingge-street', 'shenkeng', 'shiding', 'wulai-street', 'houtong',
])
const shores = section('水岸', '水岸與夕陽', 3, [
  'tamsui', 'dadaocheng-wharf', 'laomei', 'fugui', 'customs-wharf', 'bitan', 'yehliu',
])
const night = section('夜景', '城市與夜景', 4, ['taipei-101', 'miramar', 'xiangshan'])
const arts = section('藝術', '藝術與展覽', 5, [
  'tfam', 'songshan-cultural-park', 'ntcart', 'moca', 'huashan', 'juming',
])
const markets = section('夜市', '夜市與美食', 6, [
  'shilin-night-market', 'raohe-night-market', 'ningxia-night-market', 'yongkang-street',
])
const nature = section('自然', '溫泉與自然', 7, [
  'beitou', 'thermal-valley', 'maokong', 'yangmingshan', 'wulai', 'shifen-falls', 'bitou',
])
const play = section('樂園', '動物與樂園', 8, ['childrens-park', 'taipei-zoo'])
const museums = section('博物館', '博物館巡禮', 9, [
  'palace-museum', 'taiwan-museum', 'gold-museum', 'shihsanhang', 'ceramics-museum', 'sanzhi',
])
const learn = section('知識', '科學與閱讀', 12, ['astronomy-museum', 'ntpc-library'])
const history = section('古蹟', '歷史與文化', 15, [
  'memorial-hall', 'longshan-temple', 'fort-san-domingo', 'four-four', 'red-house', 'bopiliao',
])

const all = [parks, streets, shores, night, arts, markets, nature, play, museums, learn, history]
const layouts = {
  情侶約會: [
    parks, { ...streets, ids: [...streets.ids, 'four-four', 'bopiliao'] },
    { ...shores, ids: [...shores.ids, 'fort-san-domingo'] }, night,
    { ...arts, ids: [...arts.ids, 'red-house'] }, markets, nature,
  ],
  親子出遊: [
    section('遊樂', '樂園與高空體驗', 8, ['childrens-park', 'miramar', 'maokong', 'taipei-101']),
    section('動物', '動物好朋友', 13, ['taipei-zoo', 'houtong']),
    parks, museums, learn, arts, shores, history,
    { ...streets, ids: streets.ids.filter(id => id !== 'houtong') },
    { ...nature, ids: nature.ids.filter(id => id !== 'maokong') },
  ],
  自然踏青: [
    parks, section('步道', '山林與步道', 7, ['xiangshan', 'yangmingshan', 'bitou', 'maokong']),
    section('海岸', '海岸風光', 3, ['yehliu', 'laomei', 'fugui']),
    section('瀑布', '瀑布與湖畔', 11, ['shifen-falls', 'wulai', 'bitan']),
    section('溫泉', '溫泉與地熱', 10, ['beitou', 'thermal-valley']),
    section('園區', '戶外園區', 13, ['taipei-zoo', 'juming']),
  ],
  美食探索: [
    markets, streets, { ...shores, name: '河岸', title: '河岸小吃' },
    section('山城', '山間茶點與小吃', 14, ['maokong', 'wulai']),
  ],
  雨天備案: [
    museums, arts, learn, { ...history, name: '歷史' },
    section('室內', '室內探索', 10, ['beitou', 'taipei-101', 'yangmingshan']),
  ],
  免費散步: [
    parks, streets, shores, history, arts, markets, learn,
    { ...nature, title: '山林與自然', ids: ['xiangshan', ...nature.ids] },
  ],
}

export function groupsFor(theme) {
  const layout = Object.hasOwn(layouts, theme) ? layouts[theme] : all
  return layout.map(({ ids, ...group }) => ({
    ...group, places: ids.map(id => byId[id]).filter(place => layout === all || place.themes.includes(theme)),
  })).filter(group => group.places.length)
}

export function filterGroups(groups, { group, city, district, query, type }) {
  return groups.filter(item => !group || item.name === group).map(item => {
    const local = item.places.filter(place => (!city || place.area.startsWith(city))
      && (!district || place.area.endsWith('・' + district)) && (!type || place.type === type))
    return { ...item, places: searchPlaces(local, query || '') }
  }).filter(item => item.places.length)
}

export function currentGroup(groups, name) {
  // 舊連結的「海岸」在自然踏青中仍是獨立的海岸分類。
  if (name === '海岸' && groups.some(item => item.name === '水岸')) return '水岸'
  return groups.some(item => item.name === name) ? name : ''
}

export function pickPlace(results, previous) {
  const matches = results.flatMap(item => item.places)
  const choices = matches.length > 1 ? matches.filter(place => place.id !== previous?.id) : matches
  return choices[Math.floor(Math.random() * choices.length)]
}
