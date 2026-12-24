import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { foods, foodById } from '../src/food.js'
import { findFood } from '../src/food-explore.js'
import { allStations, metroPath } from '../src/metro-lines.js'
import { shopPhotos } from '../src/shop-photos.js'

test('各店詳情都能連到捷運圖，可用站名搜尋，遠郊須標明接駁', () => {
  for (const food of foods) {
    const { stop, name } = food
    assert.ok(allStations.includes(stop), name)
    assert.ok(food.stopLabel.endsWith('站') && !food.station.includes('站站'), name)
    assert.equal(metroPath(stop), '/metro?line=' + stop.line.id + '&station=' + stop.code)
    assert.ok(findFood({ query: stop.name }).list.includes(food), name)
  }
  assert.equal(foodById.xiaolongbao.stop.code, 'R03')
  for (const [id, connection] of Object.entries({
    'jiufen-taro-balls': '1062', 'alan-kueh': '1062', jinzhi: '1062',
    'wulai-bamboo-rice': '849', 'shifen-stuffed-wing': '795', 'shenkeng-grill': '795',
    axia: '瑞芳車站', 'ruifang-pepper': '瑞芳車站', 'maokong-tea': '纜車',
    'jinbaoli-duck': '1815', 'jinshan-taro': '1815', 'yannick-wanli': '1815',
  })) assert.ok(foodById[id].walk.includes(connection), id)
})

test('實拍圖須有獨立檔案、作者、來源編號與授權，缺圖的店須有外部實拍連結', () => {
  const dir = new URL('../public/shop-photos/', import.meta.url)
  const files = []
  for (const id of Object.keys(shopPhotos)) assert.ok(foodById[id], id)
  for (const food of foods) {
    if (!food.photos.length) {
      assert.equal(new URL(food.photoStory).protocol, 'https:', food.name)
    }
    for (const photo of food.photos) {
      assert.ok(Number.isInteger(photo.id) && photo.id > 0 && photo.caption && photo.year && photo.author)
      assert.match(photo.license, /^CC(0| BY(-SA)? [\d.]+)$/)
      assert.equal(new URL(photo.terms).hostname, 'creativecommons.org')
      const file = photo.id + '.webp'
      files.push(file)
      const data = readFileSync(new URL(file, dir))
      assert.equal(data.toString('ascii', 8, 12), 'WEBP')
      assert.equal(data.readUInt32LE(4) + 8, data.length)
    }
  }
  assert.deepEqual(readdirSync(dir).sort(), files.sort())
})

test('鼎泰豐菜單與詳情一致，三道料理有對應插畫', () => {
  const { signaturePlate, price } = foodById.xiaolongbao
  assert.equal(signaturePlate.length, 3)
  const [dish, amount] = signaturePlate[0]
  assert.ok(price.includes(dish) && price.includes(amount + ' 元'))
  const art = readFileSync(new URL('../public/art/street/signatures.webp', import.meta.url))
  assert.equal(art.toString('ascii', 8, 12), 'WEBP')
})
