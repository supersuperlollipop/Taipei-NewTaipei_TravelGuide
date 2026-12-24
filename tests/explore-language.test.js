import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogs } from '../src/i18n/catalog.js'
import { exploreMessages } from '../src/i18n/explore-messages.js'
import { getStory, stationLabel } from '../src/i18n/stories.js'
import { stories } from '../src/i18n/story-text.js'
import { hours } from '../src/i18n/hours.js'
import { fee } from '../src/i18n/fee.js'
import { streets } from '../src/i18n/streets.js'
import { areas, directions, extraStops, bites } from '../src/i18n/nearby-text.js'
import { nearbyByPlace } from '../src/nearby.js'
import { placePhotos } from '../src/place-photos.js'
import { byId, places, themes, searchPlaces } from '../src/travel.js'
import { groupsFor, filterGroups } from '../src/explore.js'
import { allStations } from '../src/metro-lines.js'
import { tripsAt } from '../src/metro-trips.js'

const all = Object.values(catalogs)
const foreign = all.slice(1)
function check(text, lang, key) {
  assert.ok(typeof text === 'string' && text.trim(), lang + ' ' + key)
  assert.doesNotMatch(text, /�|undefined|@[\w]+|[{}\n\u00ad]/, key)
  if (!['zh-TW', 'ja'].includes(lang)) assert.doesNotMatch(text, /\p{Script=Han}/u, key)
  for (const [code, script] of [['ko', /\p{Script=Hangul}/u], ['th', /\p{Script=Thai}/u], ['my', /\p{Script=Myanmar}/u]]) {
    if (code !== lang) assert.doesNotMatch(text, script, key)
  }
}

test('六語探索介面、全部主題和次分類都有顯示文字，篩選仍使用原本網址的值', () => {
  for (const [key, row] of Object.entries(exploreMessages)) {
    assert.equal(row.length, all.length, key)
    all.forEach(({ lang }, i) => check(row[i], lang, key))
  }
  for (const c of all) {
    for (const theme of ['', ...themes.map(item => item.name)]) {
      const groups = groupsFor(theme)
      for (const group of groups) {
        for (const key of [theme, group.name, group.title].filter(Boolean)) check(c.t[key], c.lang, key)
        const [filtered] = filterGroups(groups, { group: group.name })
        assert.deepEqual(filtered.places, group.places)
      }
    }
  }
  assert.equal(catalogs.en.countPlaces(1, true), '1 place')
  assert.equal(catalogs.en.countPlaces(0), '0 places')
  assert.equal(catalogs['zh-TW'].countPlaces(60, true), '共 60 個景點')
})

test('60 景點 × 6 語言核對照片、三站路線、提醒、費用和開放時刻', () => {
  const ids = places.map(p => p.id).sort()
  assert.equal(ids.length, 60)
  for (const table of [stories, hours, fee, streets]) assert.deepEqual(Object.keys(table).sort(), ids)
  for (const p of places) {
    const original = getStory(p, 'zh-TW')
    assert.equal(original.alt, placePhotos[p.id].alt)
    for (const field of ['intro', 'tip', 'station', 'hours', 'fee', 'notice']) assert.equal(original[field], p[field])
    for (const table of [stories, hours, fee]) assert.equal(table[p.id].length, foreign.length, p.id)
    for (const c of all) {
      const s = getStory(p, c.lang)
      assert.equal(s.stops.length, 3)
      assert.equal(!!s.notice, !!p.notice)
      for (const text of [s.intro, s.tip, s.alt, ...s.stops, s.hours, s.fee, s.station,
        c.duration(p), c.t[p.type], ...(p.notice ? [s.notice] : [])]) check(text, c.lang, p.id)
      assert.deepEqual(s.hours.match(/\d\d:\d\d/g), p.hours.match(/\d\d:\d\d/g), p.id)
      assert.deepEqual(c.duration(p).match(/\d[\d.–]*/g), p.duration.match(/\d[\d.–]*/g))
      assert.ok(searchPlaces(places, c.name(p)).includes(p))
    }
    assert.ok(searchPlaces(places, streets[p.id]).includes(p), p.id)
  }
})

test('轉乘站保留正確站號、日文站名不使用行政區後綴，步行時間與公車號碼一致', () => {
  for (const c of all) {
    for (const station of allStations.filter(s => tripsAt(s).some(trip => trip.id))) {
      const label = stationLabel(station, c.lang)
      assert.ok(label.startsWith(station.code + ' '), label)
      check(label, c.lang, station.name)
    }
    assert.match(getStory(byId.sanxia, c.lang).station, /10–15/)
    assert.match(getStory(byId['yingge-street'], c.lang).station, /3–5/)
    assert.match(getStory(byId.juming, c.lang).station, /716/)
    assert.match(getStory(byId['ceramics-museum'], c.lang).station, /500/)
  }
  for (const label of ['剣潭駅', '젠탄역', 'สถานีเจี้ยนถาน', 'ကျန့်ထန် ဘူတာ']) {
    assert.ok(searchPlaces(places, label).includes(byId['shilin-night-market']), label)
  }
  assert.match(getStory(byId.jiufen, 'ja').station, /瑞芳 →/)
  assert.match(getStory(byId['shifen-falls'], 'en').hours, /30 min/)
  assert.match(getStory(byId.bitou, 'en').notice, /closed/)
  assert.match(getStory(byId.beitou, 'en').notice, /2027\/10/)
})

test('順路美食的八組選項、下一站和補充小景點有外語內容，原文查詢仍可用', () => {
  assert.equal(Object.keys(nearbyByPlace).length, 8)
  for (const [id, route] of Object.entries(nearbyByPlace)) {
    for (const c of foreign) {
      const stop = route.next
      const texts = [areas[id], directions[id], ...route.options.map(item => bites[item.name])]
      if (!byId[stop.id]) texts.push(extraStops[stop.id])
      for (const row of texts) check(c.translated(row), c.lang, id)
      check(c.nextStopName(stop), c.lang, id)
    }
  }
  for (const term of ['花生捲冰淇淋', 'Peanut ice cream rolls', 'บัวลอยเผือก', 'ပိန်းဥလုံး']) {
    assert.ok(searchPlaces(places, term).includes(byId.jiufen), term)
  }
})
