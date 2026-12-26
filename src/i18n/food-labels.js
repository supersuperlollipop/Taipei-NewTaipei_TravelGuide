import { menus } from '../dishes.js'
import { catalogs } from './catalog.js'
import { bites } from './nearby-text.js'
import { foodTerms } from './food-terms.js'
import { shopNames } from './shop-names.js'
import { shopAddresses } from './shop-addresses.js'
import { stationNames } from './stations.js'
import { names } from './places.js'

export function labels(key) {
  return shopNames[key] || foodTerms[key] || bites[key === '魯肉飯' ? '滷肉飯' : key]
}

// 搜尋用原名和所有譯名，換語言時不必重設網址或改變篩選值。
export const normalizeDish = text => text.replaceAll('魯肉飯', '滷肉飯').replaceAll('割包', '刈包').replaceAll('芒果雪花冰', '芒果冰')
const cache = new WeakMap()
export function foodSearchTerms(food) {
  if (!cache.has(food)) {
    const dishes = menus[food.id]?.dishes ?? []
    const keys = new Set([food.name, food.dish, ...dishes.map(d => d.name)])
    cache.set(food, [
      ...[...keys].flatMap(key => [key, ...(labels(key) || [])].map(normalizeDish)),
      ...Object.values(catalogs).flatMap(c => [c.t[food.type], c.area(food)]),
      ...(names[food.placeId] || []), ...(stationNames[food.stop.name] || []),
      'MRT', food.stop.code, shopAddresses[food.id],
      ...(food.dish === '小籠包' ? ['xiaolongbao', 'soup dumplings'] : []),
      ...(food.dish === '滷肉飯' ? ['lu rou fan', 'luroufan'] : []),
    ])
  }
  return cache.get(food)
}
