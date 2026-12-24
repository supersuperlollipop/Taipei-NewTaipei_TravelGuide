import { menus } from '../dishes.js'
import { amount as originalAmount } from '../meal-plan.js'
import { menuPrice } from '../street-menu.js'
import { labels } from './food-labels.js'
import { stationNames } from './stations.js'
import { shopAddresses } from './shop-addresses.js'
import { shopIntros, rankReasons } from './shop-intros.js'
import { shopTips } from './shop-tips.js'
import { dishDescriptions } from './dish-descriptions.js'
import { priceNotes, quoteNotes } from './meal-notes.js'
import { hourPatterns, hourWarnings } from './shop-hours.js'
import { routes } from './shop-routes.js'

// 保留原始 ID、計價單位、店家座標與捷運路線物件，只替換顯示文字。
export function foodLanguage(catalog) {
  const { lang, t, original, translated, district, area } = catalog
  const term = key => t[key] || translated(labels(key), key)
  const shopName = food => term(food.name)
  const count = (n, dishes = false) => lang === 'en' && n === 1
    ? (dishes ? '1 dish' : '1 shop')
    : (dishes ? t.dishCount : t.shopCount).replace('#', n)
  const amount = range => original ? originalAmount(range)
    : 'NT$' + (range[0] === range[1] ? range[0] : range.join('–'))

  function hours(text) {
    if (original) return text
    // 時刻直接帶入店家資料，保留隔天、店休與不同來源的紀錄。
    const times = text.match(/\d\d:\d\d/g) || []
    const pattern = text.replace(/\d\d:\d\d/g, '#').replace(/。$/, '')
    let index = 0
    return translated(hourPatterns[pattern], pattern.replaceAll('、', ', '))
      .replaceAll('#', () => times[index++])
  }

  function walk(text) {
    if (original || !text) return text
    const route = key => translated(routes[key], key)
    const [, exit, path] = text.match(/^(?:(\d+) 號出口，?)?(.*)$/)
    const to = path.startsWith('往') ? route('往').replace('#', route(path.slice(1))) : route(path)
    return exit ? route('出口').replace('#', exit) + ' · ' + to : to
  }

  function quote(shop) {
    const raw = menuPrice(shop)
    if (original) return raw
    const menu = menus[shop.id]
    const first = menu.dishes[0]
    // 部分店家報價是搭配小菜或多人均攤，不能用單品價取代。
    const dish = raw.dish === shop.dish && raw.amount.includes('–')
      ? term(shop.dish)
      : [term(first.name), first.size === '一份' ? '' : term(first.size)].filter(Boolean).join(' · ')
    const cost = raw.amount.replace(/[^0-9,–]/g, '')
    const note = translated(quoteNotes[shop.id] || priceNotes[menu.note], '')
    return {
      dish, note,
      amount: (raw.amount.includes('約') ? t.約 + ' ' : '') + 'NT$' + cost + (raw.amount.endsWith('起') ? '+' : ''),
    }
  }

  function describe(shop) {
    const { id, stop } = shop
    const { dish, amount, note } = quote(shop)
    return {
      ...shop, name: shopName(shop), type: t[shop.type], area: area(shop), dist: district(shop),
      roman: shopAddresses[id], stopLabel: translated(stationNames[stop.name], shop.stopLabel),
      lineName: translated(routes[stop.line.name], stop.line.name), walk: walk(shop.walk),
      hours: hours(shop.hours), manualReview: translated(hourWarnings[id], shop.manualReview),
      intro: translated(shopIntros[id], shop.intro), reason: translated(rankReasons[id], shop.reason),
      tip: shop.tip && translated(shopTips[id], shop.tip), order: translated(shopTips[id], shop.order),
      price: original ? shop.price : [dish, amount, note].filter(Boolean).join(' · '),
    }
  }

  function mealData(shop) {
    const menu = menus[shop.id]
    const dishes = menu.dishes.map(item => ({
      ...item, plain: item.size === '一份', name: term(item.name), size: term(item.size),
      description: translated(dishDescriptions[item.name], item.description),
    }))
    return {
      info: describe(shop),
      menu: { ...menu, dishes, note: translated(priceNotes[menu.note], menu.note) },
    }
  }
  return { ...catalog, term, shopName, count, amount, quote, describe, mealData }
}
