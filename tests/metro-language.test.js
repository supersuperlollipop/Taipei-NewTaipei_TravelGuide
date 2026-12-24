import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogs } from '../src/i18n/catalog.js'
import { metroLanguage, searchStations } from '../src/i18n/metro-language.js'
import { lineNames, metroMessages } from '../src/i18n/metro-messages.js'
import { localNames } from '../src/i18n/metro-places.js'
import { stationNames } from '../src/i18n/stations.js'
import { lines, allStations, metroPath } from '../src/metro-lines.js'
import { networkStops } from '../src/metro-map.js'
import { tripsAt } from '../src/metro-trips.js'
import { byId } from '../src/travel.js'

const languages = Object.values(catalogs).map(metroLanguage)
const trips = [...new Set(allStations.flatMap(tripsAt))]
const codes = new Set(allStations.map(s => s.code))

function check(text, lang) {
  assert.ok(text?.trim())
  assert.doesNotMatch(text, /undefined|�|@\w|[{}\n]/)
  if (!['ja', 'zh-TW'].includes(lang)) assert.doesNotMatch(text, /\p{Script=Han}/u)
  for (const [code, chars] of [['ko', /\p{Script=Hangul}/u], ['th', /\p{Script=Thai}/u], ['my', /\p{Script=Myanmar}/u]]) {
    if (code !== lang) assert.doesNotMatch(text, chars)
  }
}

test('站名、路線、站邊去處和介面都有完整六語對照', () => {
  assert.equal(languages.length, 6)
  assert.equal(codes.size, 148)
  assert.deepEqual(new Set(Object.keys(stationNames)), new Set(allStations.map(s => s.name)))
  assert.deepEqual(new Set(Object.keys(lineNames)), new Set(lines.map(l => l.name)))
  assert.deepEqual(new Set(Object.keys(localNames)), new Set(trips.filter(t => t.title).map(t => t.title)))
  for (const table of [stationNames, lineNames, localNames, metroMessages]) {
    for (const [key, values] of Object.entries(table)) {
      assert.equal(values.length, 5, key)
      values.forEach((v, i) => check(v, languages[i + 1].lang))
    }
  }
  for (const c of languages) {
    for (const line of lines) {
      check(c.lineName(line), c.lang)
      check(c.endpoints(line), c.lang)
      if (line.branch) assert.ok(c.endpoints(line).includes(c.stopName(line.branch.stations.at(-1))))
    }
    for (const { stops } of networkStops) {
      assert.equal(new Set(stops.map(c.stopName)).size, 1)
      for (const stop of stops) {
        check(c.stationName(stop), c.lang)
        assert.match(metroPath(stop), /station=[A-Z]+\d\dA?$/)
      }
    }
  }
})

test('176 筆走法及轉乘共站保留原景點、交通方式、車號、出口、步行時間與距離', () => {
  assert.equal(trips.length, 176)
  for (const c of languages) {
    for (const s of allStations) {
      for (const t of tripsAt(s)) {
        const route = c.directions(s, t)
        const label = c.destination(t)
        check(route, c.lang)
        check(label, c.lang)
        check(c.m(t.mode), c.lang)
        if (c.original) {
          assert.equal(route, t.route)
          assert.equal(label, t.id ? byId[t.id].name : t.title)
        }
        for (const number of t.route.match(/[AV]?\d+(?:[.,–]\d+)?[A-Z]?/g) || []) {
          assert.ok(route.includes(number), [s.code, route, number].join(' '))
        }
      }
    }
  }
  const [zh, en, ja, ko] = languages
  const stop = code => allStations.find(s => s.code === code)
  assert.equal(zh.stationName(stop('R10')), '台北車站')
  assert.equal(ja.stationName(stop('R10')), '台北駅')
  assert.equal(ko.stationName(stop('LB08')), '잉거기차역')
  assert.equal(en.stopName(stop('R03')), 'Taipei 101/World Trade Center')
  assert.equal(en.stopName(stop('BR24')), 'Taipei Nangang Exhibition Center')
  assert.equal(en.stopName(stop('O52')), 'St. Ignatius High School')
  const jiufen = s => en.directions(s, tripsAt(s).find(t => t.id === 'jiufen'))
  assert.match(jiufen(stop('BL06')), /Fuzhong Rd.*965/)
  assert.match(jiufen(stop('Y16')), /Banqiao.*965/)
  assert.equal(jiufen(stop('Y16')), jiufen(stop('BL07')))
})

test('跨語言搜尋全部站名、景點和路線，完整站號不會混入其他車站', () => {
  const en = metroLanguage(catalogs.en)
  for (const code of codes) {
    assert.deepEqual(searchStations(code.toLowerCase(), en).map(r => r.s), allStations.filter(s => s.code === code))
  }
  for (const c of languages) {
    for (const s of allStations) {
      for (const term of [c.lineName(s.line), c.stationName(s), ...tripsAt(s).map(c.destination)]) {
        const result = searchStations(term, en).find(r => r.s === s)
        assert.ok(result, term + ' ' + s.code)
        check(result.hint, 'en')
      }
    }
  }
  assert.equal(searchStations('台北１０１', en)[0].s.code, 'R03')
  assert.equal(searchStations('MRT Jiannan Road', en)[0].s.code, 'BR15')
  assert.equal(searchStations('G-3', en).length, 2)
  assert.equal(searchStations('R03 九份', en).length, 0)
  assert.equal(searchStations('BR03', en)[0].s.code, 'BR03')
  assert.equal(searchStations('西門 Jiufen', en)[0].hint, 'Jiufen Old Street')
})
