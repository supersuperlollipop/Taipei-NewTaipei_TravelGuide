import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { places } from '../src/travel.js'
import { storyArt, storyIcons, walkIcons } from '../src/story-art.js'

test('每個景點的散步站點都有對應插畫，標題與漫漫的圖檔可用', () => {
  const hasImage = name => existsSync(new URL('../public/art/' + name + '.webp', import.meta.url))
  assert.ok(hasImage('story/bay') && hasImage('story/walk'))
  assert.equal(storyIcons.length, 25)
  assert.equal(new Set(storyIcons).size, 25)
  assert.deepEqual(Object.keys(walkIcons).sort(), places.map(place => place.id).sort())
  for (const place of places) {
    const { stops, title, bear } = storyArt(place)
    assert.equal(stops.length, place.stops.length, place.name)
    for (const icon of [title, bear, ...stops]) {
      assert.ok(storyIcons.includes(icon) || hasImage(icon), place.name + ' 缺少 ' + icon)
    }
  }
})
