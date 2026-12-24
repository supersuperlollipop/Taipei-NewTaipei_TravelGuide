import test from 'node:test'
import assert from 'node:assert/strict'
import { foods, foodById } from '../src/food.js'
import { menus, priceSources } from '../src/dishes.js'
import { amount, estimate, readPlan } from '../src/meal-plan.js'

function order(id, quantities, people = 2, tea) {
  const menu = menus[id]
  const counts = Object.fromEntries(menu.dishes.map(({ key }, i) => [key, quantities[i]]))
  return estimate(menu, readPlan(menu, { counts, people, tea }))
}

test('每家店有可查價的料理，每項有份量、價格、介紹與唯一識別', () => {
  assert.deepEqual(Object.keys(menus).sort(), Object.keys(foodById).sort())
  for (const food of foods) {
    const { dishes } = menus[food.id]
    assert.ok(dishes.length && priceSources(food).length, food.name)
    for (const [title, url] of priceSources(food)) {
      assert.ok(title && new URL(url).protocol === 'https:', food.name)
    }
    assert.equal(new Set(dishes.map(d => d.key)).size, dishes.length, food.name)
    for (const d of dishes) {
      assert.ok(d.name && d.size && d.description && d.low > 0 && d.high >= d.low, food.name)
      assert.ok(Number.isInteger(d.low) && Number.isInteger(d.high))
    }
    if (food.signaturePlate) {
      assert.deepEqual(food.signaturePlate.map(([, price]) => price), dishes.map(d => d.low))
    }
    assert.deepEqual(order(food.id, []).total, [0, 0])
  }
})

test('鼎泰豐按整筆計服務費，每人預算四捨五入，移除料理後重算', () => {
  const bill = order('xiaolongbao', [1, 1, 1])
  assert.equal(amount(bill.subtotal), '850 元')
  assert.equal(amount(bill.fees), '85 元')
  assert.equal(amount(bill.total), '935 元')
  assert.equal(amount(bill.average), '468 元')
  assert.deepEqual(order('xiaolongbao', [1, 0, 1]).total, [583, 583])
})

test('整桌與單人分開，低消差額只提醒，無憑據不加費', () => {
  assert.equal(amount(order('shin-yeh-zhongxiao', [0, 1], 4).average), '1320 元')
  assert.equal(amount(order('ponlai-beitou', [1], 6).total), '3630 元')
  const coffee = order('mr-brown-zhongshan', [1])
  assert.match(coffee.warning, /200 元/)
  assert.equal(amount(coffee.total), '100 元')
  assert.equal(order('shuanglian-sweet-rice-balls', [1, 1]).warning, '')
})

test('多個價位保留區間，茶水費按時段及人數計算', () => {
  assert.equal(amount(order('ay-chung-ximen', [2, 1]).total), '210–225 元')
  assert.equal(amount(order('maokong-tea', [1]).total), '560–660 元')
  assert.equal(amount(order('maokong-tea', [1], 3, 110).total), '710 元')
  assert.equal(amount(order('maokong-tea', [], 3, 110).total), '0 元')
})

test('舊品項、無效份數與價格不帶入，現場單價可取代區間', () => {
  const menu = menus['jinbaoli-duck']
  const [a, b] = menu.dishes.map(d => d.key)
  const plan = readPlan(menu, {
    counts: { [a]: 2, [b]: -1, other: 3 }, people: 0, hearts: [a, 'other'],
    prices: { [a]: 265, [b]: 100000 }, tea: 90,
  })
  assert.deepEqual(plan, { counts: { [a]: 2 }, people: 2, hearts: [a], prices: { [a]: 265 }, tea: null })
  assert.equal(amount(estimate(menu, plan).total), '530 元')
})
