import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { catalogs, languageKey } from '../src/i18n/catalog.js'
import { getStory } from '../src/i18n/stories.js'
import { places } from '../src/travel.js'

// 直接渲染兩頁，核對使用者會看見的文字及連結。Vite 只用來載入 JSX，不開網路埠。
test('行程與收藏的空清單、60 個選項、散步路線和景點卡片都沿用目前語言', async context => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  context.after(() => vite.close())
  const { Planner, Favorites } = await vite.ssrLoadModule('/src/Collections.jsx')
  const { LanguageProvider } = await vite.ssrLoadModule('/src/i18n/Language.jsx')
  const { TravelContext } = await vite.ssrLoadModule('/src/ui.jsx')
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })

  const ordered = [...places].reverse()
  const ids = ordered.map(p => p.id)
  function render(Page, items = [], shops = []) {
    const value = { plan: { ids: items }, favorites: { ids: items }, savedFood: { ids: shops } }
    return renderToStaticMarkup(h(MemoryRouter, null,
      h(LanguageProvider, null, h(TravelContext.Provider, { value }, h(Page)))))
  }
  function contains(html, ...texts) {
    for (const text of texts) {
      assert.ok(text?.trim() && html.includes(renderToStaticMarkup(text)), text)
    }
  }

  for (const { lang, t, name, area, duration } of Object.values(catalogs)) {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true, value: { getItem: key => key === languageKey ? lang : null },
    })
    const options = render(Planner)
    contains(options, t.planner, t.planNote, t.addPlace, t.emptyPlan, t.browsePlaces)
    contains(render(Favorites), t.favorites, t.emptyFavorites, t.browsePlaces, t.美食收藏, '/food?view=saved')
    const plan = render(Planner, ids)
    assert.doesNotMatch(plan, /<select/)
    const favorites = render(Favorites, ids, ['xiaolongbao'])
    contains(favorites, t.favoritesNote, t.美食收藏)
    const shopCount = lang === 'en' ? '1' : t.shopCount.replace('#', 1)
    assert.ok(favorites.includes('<span>' + shopCount + '</span>'), lang)
    const stops = plan.split('<li ').slice(1)
    const cards = favorites.split('<article ').slice(1)
    assert.equal(stops.length, 60)
    assert.equal(cards.length, 60)
    for (const [i, place] of ordered.entries()) {
      const label = name(place)
      const story = getStory(place, lang)
      const path = '/attractions/' + place.id
      assert.ok(options.includes('value="' + place.id + '">' + renderToStaticMarkup(label) + '</option>'), label)
      contains(stops[i], path, label, ...story.stops, t.moveUp, t.moveDown, t.removePlace)
      contains(cards[i], path, label, area(place), story.intro, t[place.type], duration(place), t.取消收藏)
    }
  }
})
