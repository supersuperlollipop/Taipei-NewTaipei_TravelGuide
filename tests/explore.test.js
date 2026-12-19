import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { groupsFor, filterGroups } from '../src/explore.js'
import { places, themes } from '../src/travel.js'

test('全部主題及六種玩法各自完整分區，同一景點不重複', () => {
  for (const theme of ['', ...themes.map(t => t.name)]) {
    const groups = groupsFor(theme)
    const expected = places.filter(p => !theme || p.themes.includes(theme))
    const actual = groups.flatMap(g => g.places)
    assert.equal(groups.length, new Set(groups.map(g => g.name)).size, theme)
    assert.equal(actual.length, expected.length, theme)
    assert.deepEqual(new Set(actual), new Set(expected), theme)
    for (const group of groups) {
      assert.ok(group.icon >= 0 && group.icon < 16)
      assert.deepEqual(filterGroups(groups, { group: group.name }), [group])
    }
  }
})

test('約會主題的七區與每區前三張預覽', () => {
  const groups = groupsFor('情侶約會')
  assert.deepEqual(groups.map(g => g.name), ['公園', '老街', '海岸', '夜景', '藝術', '夜市', '自然'])
  assert.deepEqual(groups[0].places.slice(0, 3).map(p => p.name), ['大安森林公園', '大湖公園', '臺北植物園'])
  assert.equal(groups.flatMap(g => g.places).length, 37)
  for (const group of groups) assert.ok(group.places.length >= 3)
})

test('地區、關鍵字與分類可交叉查找，保留舊連結的類型條件', () => {
  const groups = groupsFor('情侶約會')
  const find = options => filterGroups(groups, options).flatMap(g => g.places.map(p => p.id))
  assert.deepEqual(find({ group: '老街', city: '新北市', district: '瑞芳區', query: '九份' }), ['jiufen'])
  assert.deepEqual(find({ group: '老街', city: '臺北市', query: '九份' }), [])
  assert.deepEqual(find({ type: '城市地標', query: '台北101' }), ['taipei-101'])
  assert.ok(find({ group: '公園', query: '林本源' }).includes('lin-garden'))
})

test('踏青可找到步道、公園與瀑布，全站景點都有橫幅插畫', () => {
  const ids = groupsFor('自然踏青').flatMap(g => g.places.map(p => p.id))
  for (const id of ['xiangshan', 'daan-park', 'shifen-falls']) assert.ok(ids.includes(id))
  for (const place of places) {
    const name = place.view || 'journey/' + place.id
    assert.ok(existsSync(new URL('../public/art/' + name + '.webp', import.meta.url)), name)
  }
})
