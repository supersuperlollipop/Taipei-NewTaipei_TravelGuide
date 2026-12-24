import { foodSearchTerms, normalizeDish } from './i18n/food-labels.js'
import { foods, mustDishes } from './food.js'
import { byId, matchesSearch } from './travel.js'

export const streetScenes = {
  sun: ['day', 'mobile'],
  sunset: ['sunset', 'mobile-sunset'],
  night: ['night', 'mobile-night'],
  rain: ['rain', 'mobile-rain'],
}

export const streetShops = [
  ['famous', '著名餐廳'], ['local', '國民美食'], ['sweet', '甜點飲品'], ['gift', '伴手禮'],
]

export function drawFood(previous) {
  const pool = previous ? foods.filter(shop => shop.id !== previous.id) : foods
  return pool[Math.floor(Math.random() * pool.length)]
}

export function findFood({ tab, dish, city = '', district, type, query = '', checked = [], saved = [] }) {
  const terms = normalizeDish(query)
  const source = tab === 'book' ? checked : tab === 'saved' ? saved : foods
  const list = source.filter(food => {
    if (tab === 'sweet' && !['甜品', '茶飲', '咖啡館'].includes(food.type)) return false
    if (tab === 'gift' && food.type !== '糕餅伴手禮') return false
    if (tab === 'rank' && !food.rank) return false
    if (tab === 'must' && !(dish ? food.dish === dish : mustDishes.includes(food.dish))) return false
    if ((tab === 'local' || tab === 'famous') && !food.collections.includes(tab)) return false
    return food.area.startsWith(city) && (!district || food.area.split('・')[1] === district)
      && (!type || food.type === type) && (!terms || matchesSearch([...foodSearchTerms(food), food.type, food.location,
        byId[food.placeId]?.name, food.area, food.order, food.intro, food.address, food.station, food.price], terms))
  })
  if (tab === 'rank') list.sort((a, b) => a.rank - b.rank)
  const choices = tab === 'must' && !dish ? mustDishes.map(name => ({ name, shops: list.filter(food => food.dish === name) }))
    .filter(group => group.shops.length) : []
  return { list, choices }
}
