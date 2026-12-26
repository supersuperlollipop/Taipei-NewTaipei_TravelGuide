import test from 'node:test'
import assert from 'node:assert/strict'
import { foods, mustDishes } from '../src/food.js'
import { menus } from '../src/dishes.js'
import { estimate, readPlan } from '../src/meal-plan.js'
import { receiptLines } from '../src/meal-receipt.js'
import { findFood } from '../src/food-explore.js'
import { menuPrice, streetMenus } from '../src/street-menu.js'
import { catalogs } from '../src/i18n/catalog.js'
import { foodLanguage } from '../src/i18n/food-language.js'
import { foodMessages } from '../src/i18n/food-messages.js'
import { hourPatterns } from '../src/i18n/shop-hours.js'

const locales = Object.values(catalogs).map(foodLanguage)
const times = text => text.match(/\d\d:\d\d/g) || []
const nums = text => text?.match(/\d+/g) || []

test('四間店、必吃分類和操作提示都有六種文字，數量欄位可代入', () => {
  assert.equal(locales.length, 6)
  assert.equal(streetMenus.length, 4)
  for (const [id, row] of Object.entries(foodMessages)) {
    assert.equal(row.length, 6, id)
    for (const value of row) {
      assert.ok(value.trim(), id)
      assert.equal(value.split('#').length, row[0].split('#').length, id)
    }
  }
  for (const c of locales) {
    for (const m of streetMenus) assert.ok(c.t[m.title])
    for (const dish of mustDishes) assert.ok(c.term(dish))
    assert.match(c.count(6), /6/)
    assert.match(c.count(6, true), /6/)
  }
})

test('60 間分店的營業時刻、路線、出口、地址、報價及另列的價格不因切換而改變', () => {
  assert.equal(foods.length, 60)
  for (const [key, row] of Object.entries(hourPatterns)) {
    for (const value of row) assert.equal(key.split('#').length, value.split('#').length, key)
  }
  for (const shop of foods) {
    for (const c of locales) {
      const info = c.describe(shop)
      const quote = c.quote(shop)
      const title = shop.id + ' ' + c.lang
      assert.equal(info.id, shop.id)
      assert.equal(info.address, shop.address)
      assert.deepEqual(nums(info.roman).sort(), nums(shop.address.replace(/([一二三四])(?=[段樓])/g, s => '一二三四'.indexOf(s) + 1)).sort(), title)
      assert.equal(info.stop, shop.stop)
      assert.deepEqual(times(info.hours), times(shop.hours), title)
      assert.deepEqual(times(info.manualReview || ''), times(shop.manualReview || ''), title)
      for (const n of nums(shop.walk)) assert.ok(info.walk.includes(n), title)
      assert.deepEqual(nums(quote.amount), nums(menuPrice(shop).amount), title)
      for (const n of nums(shop.price)) assert.ok(info.price.includes(n), title + ' ' + n)
      if (shop.rank) assert.ok(info.reason)
      if (c.original) {
        assert.equal(info.price, shop.price)
        assert.deepEqual(quote, menuPrice(shop))
      }
      const values = [info.name, info.area, info.type, info.intro, info.order, info.hours, info.price,
        info.stopLabel, info.lineName, quote.dish, quote.amount, ...shop.photos.map(p => c.term(p.caption))]
      assert.ok(values.every(Boolean), title)
      const text = [...values, info.tip, info.reason, info.manualReview, info.walk].join(' ')
      assert.doesNotMatch(text, /undefined|NaN|#/, title)
      if (!['zh-TW', 'ja'].includes(c.lang)) assert.doesNotMatch(text, /\p{Script=Han}/u, title)
    }
  }
})

test('105 個單品及份量保留原鍵值、收藏、自訂單價、服務費、低消與茶水費', () => {
  assert.equal(foods.reduce((sum, f) => sum + menus[f.id].dishes.length, 0), 105)
  for (const shop of foods) {
    const base = menus[shop.id]
    const keys = base.dishes.map(item => item.key)
    const saved = {
      counts: Object.fromEntries(keys.map((key, i) => [key, i + 1])),
      hearts: keys, people: 5, prices: { [keys[0]]: 38 }, tea: 110,
    }
    const plan = readPlan(base, saved)
    const expected = estimate(base, plan)
    for (const c of locales) {
      const { menu } = c.mealData(shop)
      assert.deepEqual(readPlan(menu, saved), plan)
      const bill = estimate(menu, plan)
      for (const key of ['total', 'subtotal', 'fees', 'water', 'warning', 'average']) {
        assert.deepEqual(bill[key], expected[key])
      }
      for (const [i, item] of menu.dishes.entries()) {
        assert.equal(item.key, keys[i])
        assert.ok(item.name && item.size && item.description)
        assert.equal(item.low, base.dishes[i].low)
        assert.equal(item.high, base.dishes[i].high)
        if (!['zh-TW', 'ja'].includes(c.lang)) {
          assert.doesNotMatch([item.name, item.size, item.description, menu.note].join(' '), /\p{Script=Han}/u)
        }
      }
    }
  }
})

test('搜尋可混用店家、餐點和區名的不同語言，結果沿用原始店家', () => {
  for (const c of locales) {
    for (const shop of foods) {
      const query = [c.shopName(shop), c.term(menus[shop.id].dishes[0].name)].join(' ')
      assert.ok(findFood({ tab: 'all', query }).list.includes(shop), query)
    }
  }
  for (const query of ['Din Tai Fung 信義區', '딘타이펑 เสี่ยวหลงเปา', 'Xinyi 小籠包', 'R03 xiaolongbao']) {
    assert.equal(findFood({ tab: 'all', query }).list[0]?.id, 'xiaolongbao')
  }
})

test('收據依紙寬換行，泰文與緬文不遺失文字', () => {
  const context = { measureText: text => ({ width: text.length }) }
  for (const { t, lang } of locales) {
    const lines = receiptLines(context, t.mealTerms, 14, lang)
    assert.ok(lines.length > 1)
    assert.equal(lines.join('').replaceAll(' ', ''), t.mealTerms.replaceAll(' ', ''))
  }
})
