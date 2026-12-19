import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { landmarks, places } from '../src/travel.js'
import {
  chapters, cities, filterChapters, findStamp, hasClassic, rewards, spreadSize, stampArt, stampDay,
  totals, unlockedBy, validDates,
} from '../src/passport-data.js'

const ids = chapters.flat().map(place => place.id)
const artExists = name => existsSync(new URL('../public/art/' + name + '.webp', import.meta.url))

test('雙北各五頁，每站只出現一次，獎品圖片都存在', () => {
  assert.equal(totals, 60)
  assert.deepEqual([...ids].sort(), places.map(p => p.id).sort())
  assert.equal(new Set(ids).size, totals)
  chapters.forEach((list, city) => {
    assert.equal(list.length, 5 * spreadSize)
    list.forEach((place, index) => {
      assert.ok(place.area.startsWith(cities[city]))
      assert.deepEqual(findStamp(place.id), { city, page: Math.floor(index / spreadSize) })
    })
  })
  assert.equal(findStamp('invalid'), null)
  for (const r of rewards) assert.ok(artExists('passport/' + r.art))
})

test('每站都有獨立的護照彩章和線稿，不能退回景點插畫或重複使用同一張圖', () => {
  const images = new Map()
  for (const place of places) {
    for (const ink of [true, false]) {
      const art = stampArt(place, ink)
      assert.equal(art, 'passport/' + place.id + (ink ? '' : '-outline'))
      const data = readFileSync(new URL('../public/art/' + art + '.webp', import.meta.url))
      assert.equal(data.toString('ascii', 8, 12), 'WEBP', art)
      const digest = createHash('sha256').update(data).digest('hex')
      assert.ok(!images.has(digest), art + ' 與 ' + images.get(digest) + ' 重複')
      images.set(digest, art)
    }
  }
})

test('搜尋支援臺台、分區與收集狀態，兩個清單互補', () => {
  const saved = ['taipei-101', 'jiufen', 'ntpc-library']
  assert.equal(filterChapters(saved, '已收集', '台北 101').flat()[0].id, 'taipei-101')
  assert.equal(filterChapters(saved, '未收集', '九份老街').flat().length, 0)
  assert.deepEqual(filterChapters(saved, '已收集', '板橋').flat().map(p => p.id), ['ntpc-library'])
  assert.equal(filterChapters(saved, '未收集', '').flat().length, totals - saved.length)
  assert.equal(filterChapters([], '已收集', '').flat().length, 0)
})

test('六個里程碑只在達標時觸發，舊八景明信片獨立保留', () => {
  const targets = [1, 10, 20, 30, 45, 60]
  assert.deepEqual(rewards.map(r => r.count), targets)
  for (let i = 1; i <= totals; i++) {
    const items = unlockedBy(ids.slice(0, i), ids[i - 1])
    assert.deepEqual(items.filter(r => r.count).map(r => r.count), targets.includes(i) ? [i] : [])
  }
  const original = landmarks.map(p => p.id)
  assert.ok(hasClassic(original))
  assert.ok(!hasClassic(ids.slice(0, 8)))
  assert.equal(unlockedBy(original, original.at(-1))[0].art, 'postcard')
  assert.equal(unlockedBy([...original, 'miramar'], 'miramar').length, 0)
})

test('使用臺灣時間記錄蓋章日期，不替舊紀錄補造日期', () => {
  assert.equal(stampDay(new Date('2026-01-01T16:01:00Z')), '2026-01-02')
  assert.deepEqual(validDates(null), {})
  assert.deepEqual(validDates({ jiufen: '2026-01-02', beitou: 123, extra: '2026-01-02' }), { jiufen: '2026-01-02' })
})
