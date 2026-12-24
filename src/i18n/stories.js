import { languages } from './messages.js'
import { stationNames } from './stations.js'
import { placePhotos } from '../place-photos.js'
import { routeFor } from './routes.js'
import { hours } from './hours.js'
import { fee } from './fee.js'
import { notice } from './notice.js'
import { stories } from './story-text.js'

export function stationLabel(station, lang) {
  if (lang === 'zh-TW') return station.code + ' ' + station.name
  const i = languages.findIndex(([code]) => lang === code) - 1
  const label = stationNames[station.name]?.[i]
  return label ? station.code + ' ' + label : station.code
}

export function getStory(place, lang) {
  const i = languages.findIndex(([code]) => lang === code) - 1
  const { id } = place
  if (i < 0) return {
    ...place, alt: placePhotos[id].alt,
    stops: id === 'jiufen' ? ['基山街吃芋圓', '豎崎路拍燈籠', '茶樓看山海'] : place.stops,
  }
  const [intro, stops, tip, alt] = stories[id][i]
  return { intro, stops, tip, alt, hours: hours[id][i], fee: fee[id][i],
    station: routeFor(id, i), notice: place.notice ? notice[id][i] : null }
}
