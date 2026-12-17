import { foods, mustDishes } from './food.js'
import { byId, matchesSearch } from './travel.js'

export function findFood({ tab, dish, city = '', district, type, query = '', checked = [] }) {
  const terms = query.replaceAll('魯肉飯', '滷肉飯').replaceAll('割包', '刈包').replaceAll('芒果雪花冰', '芒果冰')
  const list = (tab === 'book' ? checked : foods).filter(food => {
    if (tab === 'rank' && !food.rank) return false
    if (tab === 'must' && !(dish ? food.dish === dish : mustDishes.includes(food.dish))) return false
    if ((tab === 'local' || tab === 'famous') && !food.collections.includes(tab)) return false
    return food.area.startsWith(city) && (!district || food.area.split('・')[1] === district)
      && (!type || food.type === type) && matchesSearch([food.name, food.dish, food.type, food.location,
        byId[food.placeId]?.name, food.area, food.order, food.intro, food.address, food.station, food.price], terms)
  })
  if (tab === 'rank') list.sort((a, b) => a.rank - b.rank)
  const choices = tab === 'must' && !dish ? mustDishes.map(name => ({ name, shops: list.filter(food => food.dish === name) }))
    .filter(group => group.shops.length) : []
  return { list, choices }
}
