import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync } from 'node:fs'
import { foods, foodById, foodByPlace, mustDishes } from '../src/food.js'
import { findFood, streetScenes, streetShops, drawFood } from '../src/food-explore.js'
import { byId, matches } from '../src/travel.js'

test('雙北店家各有獨立識別碼、地址、時段、價目、插畫和查核連結', () => {
  assert.equal(Object.keys(foodById).length, foods.length)
  assert.equal(new Set(foods.map(food => food.address)).size, foods.length)
  for (const city of ['臺北市', '新北市']) assert.ok(findFood({ city }).list.length >= 30)
  for (const f of foods) {
    assert.ok(f.address.startsWith(f.area.replace('・', '')), f.name)
    assert.match(f.hours, /\d{2}:\d{2}|24 小時/)
    assert.match(f.price, /\d+\s*元/)
    assert.match(f.checkedOn, /^\d{4}-\d{2}-\d{2}$/)
    for (const [name, url] of [[f.sourceName, f.source], ...(f.extraSources || [])]) {
      assert.ok(name)
      assert.equal(new URL(url).protocol, 'https:')
    }
    assert.ok(f.collections.length && f.intro && f.order && f.dish)
    assert.ok(existsSync(new URL('../public/art/' + f.artSheet + '.webp', import.meta.url)))
    assert.ok(Number.isInteger(f.artIndex) && f.artIndex >= 0 && f.artIndex < 8)
  }
})

test('八處地標保留美食配對與舊關鍵字', () => {
  assert.equal(Object.keys(foodByPlace).length, 8)
  for (const [id, shop] of Object.entries(foodByPlace)) {
    assert.equal(shop, foodById[shop.id])
    assert.ok(matches(byId[id], shop.location))
  }
})

test('必吃料理可展開找店，縣市與行政區能交叉篩選', () => {
  const { choices } = findFood({ tab: 'must' })
  assert.equal(new Set(mustDishes).size, 24)
  assert.deepEqual(choices.map(choice => choice.name), mustDishes)
  for (const { name, shops } of choices) {
    assert.deepEqual(findFood({ tab: 'must', dish: name }).list, shops)
  }
  const { list } = findFood({ tab: 'must', dish: '滷肉飯', city: '新北市', district: '三重區' })
  assert.deepEqual(list.map(f => f.id), ['jin-da', 'dian-xiao-er'])
  assert.equal(findFood({ query: '台北 101' }).list[0].id, 'xiaolongbao')
  for (const [a, b] of [['魯肉飯', '滷肉飯'], ['割包', '刈包']]) {
    assert.deepEqual(findFood({ query: a }).list, findFood({ query: b }).list)
  }
})

test('推薦榜保留全榜名次，手帳只顯示個人打卡且維持順序', () => {
  const { list } = findFood({ tab: 'rank' })
  assert.deepEqual(list.map(f => f.rank), [1,2,3,4,5,6,7,8,9,10])
  assert.ok(list.every(f => f.reason))
  const city = '新北市'
  assert.deepEqual(findFood({ tab: 'rank', city }).list, list.filter(f => f.area.startsWith(city)))
  const checked = [list[2], list[1], list[0]]
  assert.deepEqual(findFood({ tab: 'book', checked }).list, checked)
  assert.deepEqual(findFood({ tab: 'book', checked, city }).list, checked.slice(0, 2))
  assert.equal(findFood({ tab: 'book' }).list.length, 0)
  for (const tab of ['local', 'famous']) {
    const shops = findFood({ tab }).list
    assert.ok(shops.length && shops.every(shop => shop.collections.includes(tab)))
  }
})

test('街景招牌對應店家，甜點飲品與伴手禮可再依縣市篩選', () => {
  for (const [tab] of streetShops) assert.ok(findFood({ tab }).list.length > 0)
  for (const [tab, types] of [['sweet', ['甜品', '茶飲', '咖啡館']], ['gift', ['糕餅伴手禮']]]) {
    for (const city of ['', '臺北市', '新北市']) {
      assert.deepEqual(findFood({ tab, city }).list,
        foods.filter(f => types.includes(f.type) && f.area.startsWith(city)))
    }
  }
})

test('收藏與打卡互相獨立，美食扭蛋重抽時避開上一家', () => {
  const saved = [foods[3], foods[0]]
  const checked = [foods[1]]
  assert.deepEqual(findFood({ tab: 'saved', saved, checked }).list, saved)
  assert.deepEqual(findFood({ tab: 'book', saved, checked }).list, checked)
  assert.deepEqual(findFood({ tab: 'saved', saved, query: '小籠包' }).list, [foods[0]])
  assert.ok(foods.includes(drawFood()))
  for (const shop of foods) {
    const picked = drawFood(shop)
    assert.ok(foods.includes(picked))
    assert.notEqual(picked.id, shop.id)
  }
})

test('美食街四種天氣各有獨立的桌機和手機街景', () => {
  assert.deepEqual(Object.keys(streetScenes), ['sun', 'sunset', 'night', 'rain'])
  const files = Object.values(streetScenes).flat()
  assert.equal(new Set(files).size, 8)
  for (const name of files) {
    assert.ok(existsSync(new URL('../public/art/street/' + name + '.webp', import.meta.url)), name)
  }
})
