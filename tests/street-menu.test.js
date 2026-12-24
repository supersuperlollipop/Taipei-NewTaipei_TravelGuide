import test from 'node:test'
import assert from 'node:assert/strict'
import { findFood } from '../src/food-explore.js'
import { foods } from '../src/food.js'
import { menuPosition, menuPrice, menuSpreads, streetMenus } from '../src/street-menu.js'

test('四本菜單首頁對應分鏡，保留各分類所有原始店家且不重複', () => {
  assert.deepEqual(streetMenus.map(m => m.shops.slice(0, 2).map(s => s.id)), [
    ['xiaolongbao', 'lin-dong-fang'], ['jin-da', 'yuanhuan-oyster-omelette'],
    ['smoothie-house-yongkang', 'jiufen-taro-balls'], ['pan-bakery', 'fu-mei'],
  ])
  for (const { id, shops } of streetMenus) {
    const { list } = findFood({ tab: id })
    assert.equal(shops.length, list.length)
    assert.ok(list.every(shop => shops.includes(shop)))
  }
})

test('翻遍單頁和跨頁時，最後一間不會遺漏，切換尺寸保留所選店家', () => {
  for (const { shops } of streetMenus) {
    for (const size of [1, 2]) {
      const { pages } = menuPosition(shops.length, null, size)
      const seen = []
      for (let p = 0; p < pages; p++) {
        const { start } = menuPosition(shops.length, p * size + 1, size)
        seen.push(...shops.slice(start, start + size))
      }
      assert.deepEqual(seen, shops)
      for (const value of [null, -1, 0, 'oops', '1.5', shops.length + 1]) {
        assert.equal(menuPosition(shops.length, value, size).page, 0)
      }
    }
  }
  assert.equal(menuPosition(3, '2', 2).page, 0)
  assert.equal(menuPosition(3, '2', 1).page, 1)
})

test('翻頁依序保留目前頁和目標頁，換成單頁時不殘留重複的店家', () => {
  const forward = { from: 1, to: 2, single: false }
  assert.deepEqual(menuSpreads(2, 2, forward), [2, 4])
  assert.deepEqual(menuSpreads(2, 1, forward), [2])
  assert.deepEqual(menuSpreads(4, 1, null), [4])
  const back = { from: 0, to: 7, single: true }
  assert.deepEqual(menuSpreads(0, 1, back), [0, 7])
  assert.deepEqual(menuSpreads(0, 2, back), [0])
  assert.deepEqual(menuSpreads(6, 1, back), [6])
})

test('菜單保留原有價格、份量和備註，包含年份、套餐、服務費與價差', () => {
  const clean = str => str.replace(/[。()（），\s]/g, '')
  for (const shop of foods) {
    const { dish, amount, note } = menuPrice(shop)
    assert.match(amount, /元/)
    assert.ok(clean(dish + amount + note).endsWith(clean(shop.price)), shop.name)
  }
})
