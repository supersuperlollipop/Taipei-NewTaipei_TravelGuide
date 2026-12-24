import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogs } from '../src/i18n/catalog.js'
import { passportLanguage, passportMessages } from '../src/i18n/passport-language.js'
import { chapters, classic, filterChapters, rewards } from '../src/passport-data.js'
import { landmarks } from '../src/travel.js'

test('六語護照、里程碑和八景明信片均有譯文，替換數量後無占位符', () => {
  const locales = Object.values(catalogs).map(passportLanguage)
  assert.deepEqual(locales.map(c => c.lang), ['zh-TW', 'en', 'ja', 'ko', 'th', 'my'])
  for (const reward of [...rewards, classic]) {
    assert.ok(passportMessages[reward.title])
    assert.ok(passportMessages[reward.name])
  }
  for (const [key, translations] of Object.entries(passportMessages)) {
    assert.equal(translations.length, 5, key)
    for (const [i, locale] of locales.entries()) {
      const value = locale.m(key)
      assert.equal(value, i ? translations[i - 1] : key)
      assert.ok(value.trim().length)
      assert.equal(value.includes('#'), key.includes('#'), value)
      if (!['zh-TW', 'ja'].includes(locale.lang)) assert.doesNotMatch(value, /\p{Script=Han}/u)
    }
  }
  for (const locale of locales) {
    assert.match(locale.remaining(9), /9/)
    assert.match(locale.stamps(60), /60/)
    for (const key of ['random', 'result', 'again', 'drawing', 'view', 'passport', 'stamp', 'stamped']) {
      assert.ok(locale.t[key])
      if (!locale.original) assert.notEqual(locale.t[key], catalogs['zh-TW'].t[key])
    }
  }
  assert.equal(passportLanguage(catalogs.en).stamps(1), '1 stamp')
  assert.equal(passportLanguage(catalogs.en).remaining(1), 'Collect 1 more stamp to unlock!')
})

test('六語景點全名及行政區可找回同一枚章，切換語言不改變收集狀態', () => {
  const saved = landmarks.map(p => p.id)
  for (const locale of Object.values(catalogs)) {
    for (const place of chapters.flat()) {
      const filter = saved.includes(place.id) ? '已收集' : '未收集'
      const query = locale.name(place) + ' ' + locale.district(place)
      assert.ok(filterChapters(saved, filter, query).flat().includes(place), query)
    }
    const jiufen = landmarks.find(p => p.id === 'jiufen')
    assert.equal(filterChapters(saved, '未收集', locale.name(jiufen)).flat().length, 0)
  }
})

test('紀念圖與集章總覽使用同一天，不把缺少日期的舊章算成今天', () => {
  const iso = '2026-12-18'
  for (const catalog of Object.values(catalogs)) {
    const { day } = passportLanguage(catalog)
    assert.equal(day(undefined), undefined)
    if (catalog.lang === 'my') assert.equal(day(iso), '၁၈/၁၂/၂၀၂၆')
    else {
      assert.match(day(iso), /2026/)
      assert.match(day(iso), /18/)
    }
  }
  assert.equal(passportLanguage(catalogs['zh-TW']).day(iso), iso)
})
