import assert from 'node:assert/strict'
import test from 'node:test'
import { priceSources } from '../src/dishes.js'
import { findFood } from '../src/food-explore.js'
import { foods } from '../src/food.js'
import { catalogs } from '../src/i18n/catalog.js'
import { metroLanguage, searchStations } from '../src/i18n/metro-language.js'
import { nearbySource } from '../src/i18n/nearby-sources.js'
import { shopSources } from '../src/i18n/shop-sources.js'
import { extraStreets } from '../src/i18n/streets.js'
import { allStations } from '../src/metro-lines.js'
import { tripsAt } from '../src/metro-trips.js'
import { nearbyByPlace, nextStops } from '../src/nearby.js'
import { byId, places, searchPlaces } from '../src/travel.js'

const locales = Object.values(catalogs)

test('六語景點卡的城市與行政區能直接貼回搜尋欄，地標譯名能找到對應的店家', () => {
  for (const locale of locales) {
    for (const place of places) {
      const area = locale.area(place)
      assert.ok(searchPlaces([place], area).includes(place), area)
    }
    for (const food of foods.filter(f => f.placeId)) {
      const query = locale.name(byId[food.placeId])
      assert.ok(findFood({ query }).list.includes(food), query)
    }
  }
})

test('完整站號搜尋只列出捷運頁連結的景點與該站店家，支線、相似站號及門牌不混入', () => {
  for (const station of allStations) {
    const query = station.code.toLowerCase()
    const expected = tripsAt(station).map(trip => trip.id).filter(Boolean)
    assert.deepEqual(searchPlaces(places, query).map(p => p.id).sort(), expected.sort(), query)
    assert.deepEqual(findFood({ query }).list.map(f => f.id),
      foods.filter(f => f.stop.code === station.code).map(f => f.id), query)
  }
  for (const query of ['MRT R02', 'Ｒ０２', 'R๐๒', 'R၀၂']) {
    assert.deepEqual(searchPlaces(places, query).map(p => p.id), ['xiangshan'], query)
    assert.equal(searchStations(query, metroLanguage(catalogs.en))[0].s.code, 'R02', query)
  }
  assert.deepEqual(searchPlaces(places, '北投站'), searchPlaces(places, 'Beitou Station'))
  assert.deepEqual(searchPlaces(places, '北投站').map(p => p.id), ['beitou'])
  assert.ok(searchPlaces(places, '木柵站').includes(byId.shifen))
  assert.ok(searchPlaces(places, '十分車站').includes(byId.shifen))
  assert.equal(findFood({ query: 'MRT R၀၃ xiaolongbao' }).list[0].id, 'xiaolongbao')
})

test('店家、料理價格和順路小吃的來源連結都有六語標題，保留原始網域名稱', () => {
  const titles = new Set(foods.flatMap(f => [f.sourceName,
    ...(f.extraSources || []).map(([label]) => label), ...priceSources(f).map(([label]) => label)]))
  function check(locale, label, translated) {
    assert.ok(translated?.trim(), label)
    if (locale.original || !/\p{Script=Han}/u.test(label)) assert.equal(translated, label)
    else {
      assert.notEqual(translated, label)
      if (locale.lang !== 'ja') assert.doesNotMatch(translated, /\p{Script=Han}/u)
      const numeric = translated.replace(/Oct|ต\.ค\.|အောက်တိုဘာ/, '10').replace(/Dec|ธ\.ค\.|ဒီဇင်ဘာ/, '12')
      for (const number of label.match(/\d+/g) || []) assert.ok(numeric.match(/\d+/g)?.includes(number), label)
    }
  }
  for (const locale of locales) {
    for (const label of titles) check(locale, label, locale.translated(shopSources[label], label))
    for (const route of Object.values(nearbyByPlace)) {
      for (const [label] of route.sources) check(locale, label, nearbySource(label, locale))
    }
  }
})

test('補充景點保留中文地址中的巷弄與門牌號碼', () => {
  for (const stop of Object.values(nextStops).filter(s => !byId[s.id])) {
    assert.match(extraStreets[stop.id], /[A-Za-z]/)
    assert.deepEqual(extraStreets[stop.id].match(/\d+/g), stop.address.replace('三段', '3段').match(/\d+/g)?.reverse(), stop.id)
  }
})
