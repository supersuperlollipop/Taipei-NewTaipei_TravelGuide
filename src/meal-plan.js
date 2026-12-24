export const teaRates = [[90, '09–18 時'], [110, '18–24 時'], [140, '00–09 時']]
export const limit = 99
const validCount = n => Number.isInteger(n) && n > 0 && n <= limit
export const validPrice = n => Number.isInteger(n) && n > 0 && n <= 99999
export const amount = ([low, high]) => (low === high ? low : low + '–' + high) + ' 元'

// 僅儲存使用者的選擇。頁面載入時，依該店現有品項重算價格。
export function readPlan(menu, saved) {
  const counts = {}, prices = {}, hearts = []
  for (const { key } of menu.dishes) {
    if (validCount(saved?.counts?.[key])) counts[key] = saved.counts[key]
    if (validPrice(saved?.prices?.[key])) prices[key] = saved.prices[key]
    if (Array.isArray(saved?.hearts) && saved.hearts.includes(key)) hearts.push(key)
  }
  return {
    counts, prices, hearts,
    people: validCount(saved?.people) ? saved.people : 2,
    tea: menu.tea && teaRates.some(([rate]) => rate === saved?.tea) ? saved.tea : null,
  }
}

export function estimate(menu, plan) {
  const { people, counts, prices, tea } = plan
  const items = menu.dishes.map((dish, index) => {
    const { key, low, high } = dish
    const custom = prices[key]
    const unit = custom ? [custom, custom] : [low, high]
    const count = counts[key] || 0
    return { ...dish, index, count, custom, unit, line: unit.map(value => value * count) }
  })
  const chosen = items.filter(item => item.count)
  const subtotal = [0, 1].map(i => chosen.reduce((sum, item) => sum + item.line[i], 0))
  const fees = subtotal.map(value => Math.round(value * (menu.service || 0) / 100))
  const water = (menu.tea && chosen.length ? [tea || 90, tea || 140] : [0, 0]).map(rate => rate * people)
  const total = subtotal.map((value, i) => value + fees[i] + water[i])
  const average = total.map(value => Math.round(value / people))
  const minimum = (menu.minimum || 0) * people
  const warning = chosen.length && subtotal[0] < minimum
    ? '內用低消共 ' + minimum + ' 元，請確認每位消費。差額未計入。' : ''
  return { items, chosen, subtotal, fees, water, total, average, warning }
}
