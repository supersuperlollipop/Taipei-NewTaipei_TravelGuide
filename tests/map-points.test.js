import assert from 'node:assert/strict'
import test from 'node:test'
import { places, byId, landmarks } from '../src/travel.js'
import { WIDTH, HEIGHT, mapPoints, mapPosition, maxZoom, visiblePoints } from '../src/map-points.js'

test('手繪地圖涵蓋全部景點，圖釘與八大地標分開定位', () => {
  assert.deepEqual(Object.keys(mapPoints).sort(), places.filter(p => !p.position).map(p => p.id).sort())
  for (const place of landmarks) assert.equal(mapPosition(place), place.position)
  for (const [id, [x, y, level]] of Object.entries(mapPoints)) {
    assert.ok(byId[id].view)
    assert.ok(x > 0 && x < WIDTH && y > 0 && y < HEIGHT, id)
    assert.ok([1.5, 2, 2.5].includes(level))
  }
})

test('縮小隱藏圖釘，放大分批顯示，手機優先保留搜尋選中的景點', () => {
  const desktop = { w: 1280, h: 800 }
  const mobile = { w: 320, h: 224 }
  assert.deepEqual([1, 1.5, 2, 2.5].map(scale => visiblePoints(scale, desktop).length), [0, 12, 29, 52])
  for (const id of Object.keys(mapPoints)) assert.ok(visiblePoints(2.5, mobile, id).includes(id))
  assert.equal(visiblePoints(maxZoom, mobile).length, 52)
  for (const scale of [1.5, 2, 2.5, 3, maxZoom]) {
    const pins = visiblePoints(scale, mobile)
    pins.forEach((id, i) => {
      const [x, y] = mapPoints[id]
      for (const other of pins.slice(i + 1)) {
        const [ox, oy] = mapPoints[other]
        const distance = Math.hypot((x - ox) * mobile.w / WIDTH, (y - oy) * mobile.h / HEIGHT)
        assert.ok(distance * scale >= 44, id + ' / ' + other)
      }
    })
  }
})
