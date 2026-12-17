import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'
import { allStations, lines, metroPath, transfersAt } from '../src/metro-lines.js'
import { isNearby, stationForPlace, tripsAt } from '../src/metro-trips.js'
import { places, byId } from '../src/travel.js'

const station = code => allStations.find(s => s.code === code)
const at = (code, id) => tripsAt(station(code)).find(t => t.id === id)

test('九條路線每站可選、每筆走法有查核紀錄', () => {
  const record = readFileSync(new URL('../docs/捷運查核.md', import.meta.url), 'utf8').split('\n')
  assert.equal(lines.length, 9)
  assert.equal(allStations.length, 150)
  assert.equal(new Set(allStations.map(s => s.name)).size, 130)
  assert.equal(new Set(allStations.map(metroPath)).size, allStations.length)
  for (const s of allStations) {
    const trips = tripsAt(s)
    assert.ok(trips.length, s.code)
    assert.equal(new Set(trips.map(t => t.id || t.title)).size, trips.length)
    for (const t of trips) {
      const name = t.id ? byId[t.id]?.name : t.title
      assert.ok(name && t.mode && t.route, s.code)
      assert.ok(record.some(row => row.includes('| ' + s.name + ' | ' + name + ' | ' + t.mode + ' |') &&
        row.includes('](http')), s.code + name)
    }
  }
})

test('所有完整景點能回查車站，且有沿線插畫', () => {
  for (const p of places) {
    const s = stationForPlace(p.id)
    assert.ok(s && tripsAt(s).some(t => t.id === p.id), p.name)
    assert.ok(existsSync(new URL('../public/art/' + (p.view || 'journey/' + p.id) + '.webp', import.meta.url)))
  }
  assert.equal(stationForPlace('sanxia').line.id, 'LB')
  assert.equal(stationForPlace('jiufen', { line: 'BL', code: 'BL11' }).code, 'BL11')
})

test('轉乘雙向相通，站外轉乘區分新埔及新埔民生', () => {
  for (const s of allStations) {
    for (const other of transfersAt(s)) {
      assert.ok(transfersAt(other).includes(s))
      if (s.name === other.name) assert.equal(tripsAt(s), tripsAt(other))
    }
  }
  for (const [a, b] of [['BL08', 'Y17'], ['BL01', 'LB01'], ['BL07', 'Y16'], ['R08', 'G10']]) {
    assert.ok(transfersAt(station(a)).includes(station(b)))
  }
  assert.notEqual(tripsAt(station('BL08')), tripsAt(station('Y17')))
})

test('步行與轉乘分開，易混淆的支線與景點正確對應', () => {
  assert.ok(isNearby(at('G01', 'bitan')))
  assert.ok(!at('G03A', 'bitan'))
  assert.ok(isNearby(at('R28', 'tamsui-old-street')))
  assert.ok(isNearby(at('LB09', 'yingge-street')))
  assert.ok(isNearby(at('LB07', 'sanxia')))
  assert.ok(!isNearby(at('R28', 'tamsui')))
  assert.ok(!isNearby(at('BR02', 'shifen')))
  assert.ok(!isNearby(at('R16', 'palace-museum')))
  assert.ok(!isNearby(at('G01', 'wulai')))
})
