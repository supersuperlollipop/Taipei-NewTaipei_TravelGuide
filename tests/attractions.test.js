import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { byId, landmarks, places, searchPlaces, themes } from '../src/travel.js'

test('雙北各三十站，八大地標保留獨立的建築插畫尺寸', () => {
  assert.equal(places.length, 60)
  assert.equal(Object.keys(byId).length, places.length)
  for (const city of ['臺北市', '新北市']) {
    assert.equal(places.filter(place => place.area.startsWith(city)).length, 30)
  }
  assert.equal(landmarks.length, 8)
  assert.deepEqual(places.filter(place => place.position), landmarks)
})

test('逐站檢查景點資料、插畫和查核紀錄', () => {
  const record = readFileSync(new URL('../docs/景點查核.md', import.meta.url), 'utf8')
  for (const place of places) {
    assert.ok(place.address.startsWith(place.area.replace('・', '')), place.id)
    for (const key of ['intro', 'station', 'duration', 'tip', 'fee', 'hours', 'stops', 'themes']) {
      assert.ok(place[key]?.length, place.id + ' ' + key)
    }
    assert.ok(place.themes.every(name => themes.some(theme => theme.name === name)), place.id)
    assert.ok(existsSync(new URL('../public/art/' + (place.view || place.id) + '.webp', import.meta.url)), place.id)
    const row = record.split('\n').find(line => line.startsWith('| ' + place.name + ' | '))
    assert.ok(row?.includes(place.address) && row.includes('](https://'), place.id)
    if (place.mapName) assert.ok(row.includes(place.mapName), place.id)
  }
})

test('搜尋完整名稱優先，也能用地址和轉乘站找景點', () => {
  for (const place of places) {
    assert.equal(searchPlaces(places, place.name)[0], place)
    assert.ok(searchPlaces(places, place.address).includes(place))
  }
  assert.equal(searchPlaces(places, '台北101')[0], byId['taipei-101'])
  assert.ok(searchPlaces(places, '士林站 故宮').includes(byId['palace-museum']))
  assert.deepEqual(searchPlaces(places, '鶯歌').length, 3)
})
