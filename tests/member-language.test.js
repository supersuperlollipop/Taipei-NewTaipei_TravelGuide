import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { catalogs, languageKey } from '../src/i18n/catalog.js'
import { memberLanguage, memberMessages } from '../src/i18n/member-language.js'
import { policyLinks, privacyCopy, termsCopy } from '../src/i18n/site-copy.js'
import { authMessage, formIssue, memberProfile } from '../src/member-auth.js'

const locales = Object.values(catalogs)
function checkRow(row) {
  assert.equal(row.length, 6, row[0])
  for (const [i, text] of row.entries()) {
    assert.ok(text.trim() && !text.includes('�'), row[0])
    if (![0, 2].includes(i)) assert.doesNotMatch(text, /\p{Script=Han}/u, row[0])
  }
}

test('登記處的六語欄位、驗證與會員服務提示都有完整譯文', () => {
  for (const [key, values] of Object.entries(memberMessages)) {
    const row = [key, ...values]
    checkRow(row)
    assert.deepEqual(locales.map(c => memberLanguage(c)(key)), row)
  }
  const codes = [
    'invalid_profile', 'account_changed', 'invalid_credentials', 'email_not_confirmed',
    'email_address_invalid', 'user_already_exists', 'weak_password', 'same_password',
    'access_denied', 'provider_disabled', 'email_provider_disabled', 'otp_expired', 'invalid_link',
  ]
  const messages = [
    ...codes.map(code => authMessage({ code })),
    authMessage({ status: 429 }), authMessage({ message: 'private' }),
    formIssue('register', 'abc', 'abc'), formIssue('reset', '12345678', '12345679'),
  ]
  assert.equal(new Set(messages).size, messages.length)
  for (const key of messages) assert.ok(Object.hasOwn(memberMessages, key), key)
  assert.equal(authMessage({ code: 'constructor' }), authMessage({}))
  assert.equal(authMessage({ code: 'over_email_send_rate_limit' }), authMessage({ status: 429 }))
})

test('沒有暱稱時顯示當前語言的旅人稱呼，保留自訂姓名', () => {
  for (const locale of locales) {
    const fallback = memberLanguage(locale)('旅人')
    const profile = name => memberProfile({ user_metadata: { name } }, fallback)
    assert.equal(profile('guest@example.test').name, fallback)
    assert.equal(profile(undefined).name, fallback)
    assert.equal(profile('旅人').name, '旅人')
    assert.equal(profile('နွေ').name, 'နွေ')
  }
})

test('六語政策頁保留原本的段落、標題和兩個外部連結', () => {
  assert.equal(privacyCopy.length, 12)
  assert.equal(termsCopy.length, 8)
  for (const [tag, ...row] of [...privacyCopy, ...termsCopy]) {
    assert.ok(['h2', 'p'].includes(tag))
    checkRow(row)
    const links = text => text.match(/\{\w+\}/g) || []
    for (const text of row) assert.deepEqual(links(text), links(row[0]))
  }
  for (const { labels } of Object.values(policyLinks)) checkRow(labels)
})

test('渲染各語言的登記處、密碼重設、登入狀態和政策內容', async context => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  context.after(() => vite.close())
  const replace = (name, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    context.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
  }
  let lang
  replace('window', { location: { href: 'http://localhost/login' } })
  replace('localStorage', { getItem: key => key === languageKey ? lang : null })
  const { Registration } = await vite.ssrLoadModule('/src/Registration.jsx')
  const { default: SiteInfo } = await vite.ssrLoadModule('/src/SiteInfo.jsx')
  const { LanguageProvider } = await vite.ssrLoadModule('/src/i18n/Language.jsx')
  const { TravelContext } = await vite.ssrLoadModule('/src/ui.jsx')
  const render = (component, member = {}) => renderToStaticMarkup(h(MemoryRouter, null,
    h(LanguageProvider, null, h(TravelContext.Provider, { value: { member } }, component))))
  const user = { id: 'local', email: 'guest@example.test' }
  for (const [i, catalog] of locales.entries()) {
    lang = catalog.lang
    const m = memberLanguage(catalog)
    const contains = (html, text) => assert.ok(html.includes(renderToStaticMarkup(text)), lang + ' ' + text)
    const login = render(h(Registration))
    contains(login, m('旅行護照登記處'))
    contains(login, m('使用 Google 登入'))
    contains(login, m('會員服務尚未連線，歡迎先用訪客模式。'))
    contains(login, m('以訪客身分繼續探索'))
    contains(login, catalog.t.terms)
    contains(login, catalog.t.privacy)
    const reset = render(h(Registration), { user, auth: {}, recoveryId: user.id })
    contains(reset, m('儲存新密碼'))
    contains(reset, m('再次輸入密碼'))
    assert.doesNotMatch(reset, /name="email"/)
    const account = render(h(Registration), { user, auth: {} })
    contains(account, catalog.t.logout)
    contains(account, user.email)
    for (const privacy of [true, false]) {
      const html = render(h(SiteInfo, { privacy }))
      const rows = privacy ? privacyCopy : termsCopy
      contains(html, m(privacy ? '隱私權政策' : '使用條款'))
      for (const [tag, ...row] of rows) {
        assert.ok(html.includes('<' + tag + '>'))
        for (const part of row[i].split(/\{\w+\}/).filter(Boolean)) contains(html, part)
      }
      if (privacy) {
        for (const { href, labels } of Object.values(policyLinks)) {
          contains(html, href)
          contains(html, labels[i])
        }
      }
      assert.doesNotMatch(html, /\{google\}|\{issues\}/)
      if (!['zh-TW', 'ja'].includes(lang)) assert.doesNotMatch(html + login + account + reset, /\p{Script=Han}/u)
    }
  }
})
