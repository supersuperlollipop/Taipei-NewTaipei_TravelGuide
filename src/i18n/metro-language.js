import { allStations } from '../metro-lines.js'
import { lineEnds } from '../metro-map.js'
import { tripsAt, isNearby } from '../metro-trips.js'
import { byId, searchFields, searchTerms } from '../travel.js'
import { languages } from './messages.js'
import { stationNames } from './stations.js'
import { names } from './places.js'
import { localNames } from './metro-places.js'
import { tripDirections } from './metro-directions.js'
import { metroMessages, lineNames } from './metro-messages.js'

export const stationChinese = name => name.endsWith('站') ? name : name + '站'

export function metroLanguage(catalog) {
  const { original, lang, translated, name } = catalog
  const index = languages.findIndex(([code]) => lang === code) - 1
  const m = key => translated(metroMessages[key], key)
  const lineName = line => translated(lineNames[line.name], line.name)
  const stopName = s => translated(stationNames[s.name], s.name)
  const stationName = s => original ? stationChinese(s.name) : stopName(s)
  const destination = trip => trip.id ? name(byId[trip.id]) : translated(localNames[trip.title], trip.title)
  const endpoints = line => lineEnds(line, stopName, original || lang === 'ja' ? '、' : ' / ')
  return { ...catalog, m, lineName, endpoints, stationName, stopName, destination,
    directions: (station, trip) => tripDirections(station, trip, index),
    roman: s => stationNames[s.name][0],
    stationCount: n => m('# 站').replace('#', n),
  }
}

// 只在第一次查詢時建立跨語言索引。查詢字串和站號不隨介面語言改變。
let index
const aliases = {
  台北車站: ['台北站', '北車', '타이베이 중앙역'], 鶯歌車站: ['鶯歌站', '잉거역'], 三峽: ['싼샤역'],
  民權西路: ['Minquan West Road'], 劍南路: ['Jiannan Road'], 龍山寺: ['Lungshan Temple'],
  '台北101/世貿': ['台北101世界貿易中心', 'Taipei 101 WTC', 'Taipei 101 TWTC', '台北101世貿駅'],
  徐匯中學: ['Xuhui'], 唭哩岸: ['Qili’an'], 輔大: ['Fuda'], 陶瓷老街: ['도자기 거리'],
}
function stationIndex(s) {
  const [en, ja, ko, th, my] = stationNames[s.name]
  const station = searchFields([s.code, stationChinese(s.name), en.endsWith(' Station') ? en : en + ' Station',
    ja.endsWith('駅') ? ja : ja + '駅', ko.endsWith('역') ? ko : ko + '역',
    'สถานี' + th, my.endsWith('ဘူတာ') ? my : my + ' ဘူတာ', ...(aliases[s.name] || [])])
  const line = searchFields([s.line.name, s.line.english, ...lineNames[s.line.name]])
  const trips = tripsAt(s).map(trip => ({
    trip, fields: searchFields(trip.id ? [byId[trip.id].name, ...names[trip.id]] : [trip.title, ...localNames[trip.title]]),
  }))
  return { s, station, line, trips }
}

export function searchStations(query, { lineName, destination }) {
  const terms = searchTerms(query.replace(/[–—]/g, '-')).filter(t => t !== 'mrt')
  if (/^[rg]-3$/i.test(query.trim())) {
    return allStations.filter(s => s.line.id === query.trim().toUpperCase())
      .map(s => ({ s, rank: 3, hint: lineName(s.line) }))
  }
  if (!terms.length) return []
  const code = terms.find(term => /^(?:br|r|g|o|bl|y|lb)\d{2}a?$/.test(term))
  index ??= allStations.map(stationIndex)
  return index.flatMap(({ s, station, line, trips }) => {
    // R03 不應命中 BR03，G03 和 G03A 也要分開。
    if (code && s.code.toLowerCase() !== code) return []
    const rest = terms.filter(term => !station.some(value => value.includes(term)))
    if (!rest.length) return [{ s, rank: 0, hint: lineName(s.line) }]
    const places = rest.filter(term => !line.some(value => value.includes(term)))
    if (!places.length) return [{ s, rank: 3, hint: lineName(s.line) }]
    const match = trips.find(({ fields }) => places.every(term => fields.some(value => value.includes(term))))
    return match ? [{ s, rank: isNearby(match.trip) ? 1 : 2, hint: destination(match.trip) }] : []
  }).sort((a, b) => a.rank - b.rank)
}
