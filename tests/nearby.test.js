import test from 'node:test'
import assert from 'node:assert/strict'
import { nearbyByPlace, nextStops } from '../src/nearby.js'
import { foodById, foodByPlace } from '../src/food.js'
import { landmarks, byId, places, searchPlaces } from '../src/travel.js'

test('八景的順路美食可由小吃名及地區找到，店家連回現有詳情頁', () => {
  assert.equal(Object.keys(nearbyByPlace).length, landmarks.length)
  for (const place of landmarks) {
    const route = nearbyByPlace[place.id]
    assert.equal(foodById[route.options[0].id], foodByPlace[place.id])
    assert.equal(new Set(route.options.map(item => item.name)).size, route.options.length)
    assert.ok(route.sources.length && route.sources.every(([, url]) => url.startsWith('https://')))
    for (const query of [route.area, ...route.snacks]) {
      assert.ok(searchPlaces(places, query).includes(place), place.id + ' ' + query)
    }
  }
})

test('下一站能回到原地標，已收錄的景點沿用含相簿與集章的網址', () => {
  assert.equal(Object.keys(nextStops).length, landmarks.length)
  for (const stop of Object.values(nextStops)) {
    assert.equal(nearbyByPlace[stop.placeId].next.id, stop.id)
    assert.ok(stop.address && stop.directions && stop.intro && stop.source.startsWith('https://'))
    const match = places.find(place => place.name === stop.name)
    if (match) assert.equal(byId[stop.id], match)
  }
})
