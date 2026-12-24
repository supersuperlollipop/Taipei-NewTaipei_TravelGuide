import { findFood, streetShops } from './food-explore.js'

// 只指定分鏡中的首頁組合。店家、圖像和價格都沿用美食探索的同一筆資料。
const featured = {
  famous: ['xiaolongbao', 'lin-dong-fang'],
  local: ['jin-da', 'yuanhuan-oyster-omelette'],
  sweet: ['smoothie-house-yongkang', 'jiufen-taro-balls'],
  gift: ['pan-bakery', 'fu-mei'],
}

export const streetMenus = streetShops.map(([id, title]) => {
  const { list } = findFood({ tab: id })
  const first = featured[id].map(key => list.find(shop => shop.id === key)).filter(Boolean)
  return { id, title, shops: [...first, ...list.filter(shop => !first.includes(shop))] }
})

// 網址記錄店家順序，手機與桌機切換時仍能找到同一家。
export function menuPosition(count, item, size) {
  const index = Number(item) - 1
  const valid = Number.isInteger(index) && index >= 0 && index < count
  const page = valid ? Math.floor(index / size) : 0
  return { page, pages: Math.ceil(count / size), start: page * size }
}

// 切換單雙頁時，舊頁碼可能剛好指向同一家店，不能再疊一份舊版面。
export function menuSpreads(start, size, turn) {
  if (!turn || turn.single !== (size === 1) || turn.from * size !== start) return [start]
  return [start, turn.to * size]
}

export function menuPrice(shop) {
  // 分開顯示第一個價格與備註，保留年份、服務費和不同份量的價格。
  const parts = shop.price.match(/^(.*?)(約?\s*[\d,]+(?:–[\d,]+)?\s*元起?)(.*)$/)
  if (!parts) return { dish: shop.dish, amount: shop.price, note: '' }
  const [, dish, amount, note] = parts
  return {
    dish: dish.trim() || shop.dish,
    amount: amount.trim(),
    note: note.replace(/^，|。$/g, '').replace(/^（(.*)）$/, '$1'),
  }
}
