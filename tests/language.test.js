import test from 'node:test'
import assert from 'node:assert/strict'
import { languages, messages } from '../src/i18n/messages.js'
import { catalogs, defaultLanguage, readLanguage, languageKey } from '../src/i18n/catalog.js'
import { districts, names } from '../src/i18n/places.js'
import { landmarks, places, searchPlaces, themes } from '../src/travel.js'
import { automaticScene } from '../src/scene-weather.js'

test('六種語言、導覽與主題都有完整的文案，不靠預設值掩蓋缺漏', () => {
  assert.deepEqual(Object.keys(catalogs), ['zh-TW', 'en', 'ja', 'ko', 'th', 'my'])
  for (const [key, row] of Object.entries(messages)) {
    assert.equal(row.length, languages.length, key)
    for (const [i, text] of row.entries()) {
      assert.ok(text.trim() && !text.includes('�'), key)
      if ([1, 3, 4, 5].includes(i)) assert.doesNotMatch(text, /\p{Script=Han}/u, key)
    }
  }
  for (const theme of themes) assert.equal(catalogs['zh-TW'].t[theme.name], theme.name)
  assert.equal(catalogs.en.t.metro, 'MRT Guide')
  assert.equal(catalogs.ja.t.home, 'ホーム')
  assert.equal(catalogs.ko.t.login, '로그인')
  assert.equal(catalogs.th.t.language, 'เลือกภาษา')
  assert.equal(catalogs.my.t.language, 'ဘာသာစကား ရွေးရန်')
})

test('八塊木牌最多兩行，60 個地名與行政區逐一對應，完整名稱都能搜尋到原景點', () => {
  assert.deepEqual(Object.keys(names).sort(), places.map(p => p.id).sort())
  for (const p of places) {
    assert.equal(names[p.id].length, languages.length - 1)
    const district = p.area.split('・')[1]
    assert.equal(districts[district].length, languages.length - 1)
    for (const c of Object.values(catalogs)) {
      const label = c.name(p)
      assert.ok(label.trim() && c.district(p).trim(), p.id)
      assert.ok(c.area(p).includes(c.district(p)))
      assert.doesNotMatch(label, /[\n�]/)
      if (!['zh-TW', 'ja'].includes(c.lang)) assert.doesNotMatch(label + c.area(p), /\p{Script=Han}/u)
      assert.equal(searchPlaces(places, label)[0], p, label)
      if (landmarks.includes(p)) {
        assert.ok(c.sign(p).split('\n').length <= 2)
        assert.equal(c.sign(p).replaceAll(/\s/g, ''), label.replaceAll(/\s/g, ''))
      }
    }
  }
  assert.equal(searchPlaces(places, "Tamsui Fisherman's Wharf")[0].id, 'tamsui')
  assert.equal(searchPlaces(places, '台北１０１')[0].id, 'taipei-101')
})

test('翻譯自動場景保留同一筆臺灣時間、雨況與缺值', () => {
  const now = Date.parse('2026-12-18T22:40:00+08:00')
  const sample = [{ current: { time: now / 1000, precipitation: 1 } }]
  for (const { t } of Object.values(catalogs)) {
    const scene = automaticScene(now, sample, t)
    assert.equal(scene.weather, '22:40 ' + t.taipei + ' ' + t.wet + ' · ' + t.banqiao + ' ' + t.noData)
    assert.equal(scene.wetNight, true)
    assert.equal(automaticScene(now, [], t).weather, null)
  }
})

test('只讀取本站受支援的語言，瀏覽器拒絕儲存或值無效時使用繁中', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const storage = {}
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  for (const [code] of languages) {
    storage.getItem = key => key === languageKey ? code : null
    assert.equal(readLanguage(), code)
  }
  for (const value of [null, 'xx', '__proto__', 'constructor']) {
    storage.getItem = () => value
    assert.equal(readLanguage(), defaultLanguage)
  }
  storage.getItem = () => { throw Error('storage blocked') }
  assert.equal(readLanguage(), 'zh-TW')
})

test('首頁可用捷運站代號、站名或地標招牌小吃搜尋', () => {
  for (const query of ['MRT Taipei 101', 'R03', 'xiao long bao', '小籠包', 'しょうろんぽう', '샤오롱바오', 'เสี่ยวหลงเปา', 'ရှောင်လုံပေါင်း']) {
    assert.ok(searchPlaces(places, query).some(p => p.id === 'taipei-101'), query)
  }
  const shilin = searchPlaces(places, 'Shilin Station')
  assert.ok(shilin.some(p => p.id === 'palace-museum'))
  assert.ok(!shilin.some(p => p.id === 'shilin-night-market'))
})
