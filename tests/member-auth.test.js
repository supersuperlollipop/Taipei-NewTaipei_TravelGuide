import test from 'node:test'
import assert from 'node:assert/strict'
import {
  authConfig, authMessage, callbackParams, createAuth, finishCallback, formIssue, memberProfile, submitMember,
} from '../src/member-auth.js'

const origin = 'http://127.0.0.1:5181'
const key = 'sb_publishable_test'
const fields = { email: ' traveller@example.com ', password: 'test password 123' }
const user = { id: 'traveller', email: fields.email.trim() }
const session = { access_token: 'test-session', refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, user }

// 使用正式 SDK 組合請求，只把傳輸換成本機測試回應，不連到第三方。
async function setup() {
  const requests = []
  const auth = await createAuth({ url: 'https://example.supabase.co', key }, {
    global: { fetch: async (input, init) => {
      const url = new URL(input)
      const body = init.body ? JSON.parse(init.body) : null
      const path = url.pathname.replace('/auth/v1/', '')
      requests.push({ path, body, url })
      if (path === 'signup') return Response.json(user)
      if (path === 'recover') return Response.json({})
      if (path === 'token') return Response.json(session)
      if (path === 'user') return Response.json(user)
      if (path === 'logout') return new Response(null, { status: 204 })
      throw new Error(path)
    } },
  })
  return { auth, requests }
}

test('未設定服務、網址不安全或使用私密金鑰時不啟動會員連線', () => {
  assert.equal(authConfig('', ''), null)
  assert.equal(authConfig('http://example.com', key), null)
  assert.equal(authConfig('https://example.com', 'sb_secret_test'), null)
  assert.equal(authConfig('https://example.com/unexpected', key), null)
  assert.deepEqual(authConfig(origin + '/', key), { url: origin, key })
})

test('註冊和新密碼檢查長度與確認欄，登入不阻擋既有密碼', () => {
  for (const mode of ['register', 'reset']) {
    assert.match(formIssue(mode, '123', '123'), /8/)
    assert.match(formIssue(mode, 'abcdefgh', 'abcd1234'), /不一致/)
    assert.equal(formIssue(mode, fields.password, fields.password), '')
  }
  assert.equal(formIssue('login', '123'), '')
  assert.equal(authMessage({ message: 'private detail' }).includes('private detail'), false)
  assert.match(authMessage({ status: 429 }), /太頻繁/)
})

test('電子信箱註冊等候驗證，不假設已登入，回站網址限定於本站', async () => {
  const { auth, requests } = await setup()
  assert.equal(await submitMember(auth, 'register', fields, origin), 'confirm')
  assert.equal(requests[0].path, 'signup')
  assert.equal(requests[0].url.searchParams.get('redirect_to'), origin + '/auth/callback')
  assert.equal(requests[0].body.email, user.email)
  assert.ok(requests[0].body.code_challenge)
  assert.equal((await auth.getSession()).data.session, null)
})

test('會員選單優先顯示暱稱，避免顯示信箱或載入未知頭像', () => {
  assert.deepEqual(memberProfile(user), { name: '旅人', portrait: 'member-traveller' })
  const read = user_metadata => memberProfile({ ...user, user_metadata })
  assert.equal(read({ full_name: ' 小晴 ' }).name, '小晴')
  assert.deepEqual(read({ display_name: '漫漫', full_name: '小晴', portrait: 'passport/peek' }),
    { name: '漫漫', portrait: 'passport/peek' })
  assert.deepEqual(read({ name: user.email, display_name: {}, portrait: '../unknown' }), memberProfile(user))
})

test('儲存暱稱和頭像只更新目前帳戶的兩個欄位', async () => {
  const { auth, requests } = await setup()
  const profile = { id: user.id, name: ' 小晴 ', portrait: 'pudding' }
  const save = overrides => submitMember(auth, 'profile', { ...profile, ...overrides }, origin)
  await assert.rejects(save(), { code: 'account_changed' })
  await submitMember(auth, 'login', fields, origin)
  await assert.rejects(save({ id: 'another' }), { code: 'account_changed' })
  for (const invalid of [{ portrait: 'constructor' }, { name: '  ' }, { name: user.email }, { name: '旅'.repeat(25) }])
    await assert.rejects(save(invalid), { code: 'invalid_profile' })
  assert.equal(requests.length, 1)
  assert.equal(await save(), 'saved')
  assert.equal(requests.at(-1).path, 'user')
  assert.deepEqual(requests.at(-1).body.data, { display_name: '小晴', portrait: 'pudding' })
})

test('密碼登入可還原工作階段，登出只影響此裝置', async () => {
  const { auth, requests } = await setup()
  assert.equal(await submitMember(auth, 'login', fields, origin), 'signedIn')
  assert.equal(requests[0].url.searchParams.get('grant_type'), 'password')
  assert.equal((await auth.getSession()).data.session.user.id, user.id)
  assert.equal(await submitMember(auth, 'logout', {}, origin), 'signedOut')
  assert.equal(requests.at(-1).url.searchParams.get('scope'), 'local')
  assert.equal((await auth.getSession()).data.session, null)
})

test('Google 使用本站回站頁，取消、缺碼與過期連結皆不當作登入', async () => {
  const { auth, requests } = await setup()
  let target
  const google = { signInWithOAuth: async options => {
    const result = await auth.signInWithOAuth(options)
    target = new URL(result.data.url)
    return result
  } }
  assert.equal(await submitMember(google, 'google', {}, origin), 'redirect')
  assert.equal(target.searchParams.get('provider'), 'google')
  assert.equal(target.searchParams.get('redirect_to'), origin + '/auth/callback')
  assert.ok(target.searchParams.has('code_challenge'))
  const read = path => callbackParams(new URL(path, origin))
  assert.equal(read('/food?code=ignored'), null)
  await assert.rejects(finishCallback(auth, read('/auth/callback#error=access_denied')), { code: 'access_denied' })
  await assert.rejects(finishCallback(auth, read('/auth/callback')), { code: 'invalid_link' })
  assert.equal(requests.length, 0)
  const result = await finishCallback(auth, read('/auth/callback?code=example&type=recovery'))
  assert.equal(result.recovery, false)
  assert.equal(result.user.id, user.id)
  await assert.rejects(finishCallback(auth, read('/auth/callback?code=example')), { code: 'invalid_link' })
})

test('重設密碼只在驗證連結交換成功且帳號一致時更新', async () => {
  const { auth, requests } = await setup()
  assert.equal(await submitMember(auth, 'forgot', fields, origin), 'sent')
  assert.equal(requests[0].path, 'recover')
  assert.equal(requests[0].url.searchParams.get('redirect_to'), origin + '/auth/callback')
  assert.equal(requests[0].body.password, undefined)
  const result = await finishCallback(auth, { code: 'example' })
  assert.equal(result.recovery, true)
  assert.equal(requests[1].url.searchParams.get('grant_type'), 'pkce')
  await assert.rejects(submitMember(auth, 'reset', { ...fields, recoveryId: 'another' }, origin), { code: 'invalid_link' })
  assert.equal(requests.length, 2)
  assert.equal(await submitMember(auth, 'reset', { ...fields, recoveryId: result.user.id }, origin), 'changed')
  assert.equal(requests.at(-1).path, 'user')
  assert.equal(requests.at(-1).body.password, fields.password)
})

test('部署於 GitHub Pages 時，Google、註冊和重設信使用專案專屬回站網址', async () => {
  const site = 'https://supersuperlollipop.github.io'
  const base = '/Taipei-NewTaipei_TravelGuide/'
  const expected = site + base + 'auth/callback/'
  const { auth, requests } = await setup()
  let redirect
  const google = { signInWithOAuth: async args => {
    const result = await auth.signInWithOAuth(args)
    redirect = new URL(result.data.url).searchParams.get('redirect_to')
    return result
  } }
  await submitMember(google, 'google', {}, site, base)
  assert.equal(redirect, expected)
  for (const action of ['register', 'forgot']) {
    await submitMember(auth, action, fields, site, base)
    assert.equal(requests.at(-1).url.searchParams.get('redirect_to'), expected)
  }
  assert.equal(callbackParams(new URL(expected + '?code=example'), base).code, 'example')
  assert.equal(callbackParams(new URL(site + '/auth/callback?code=example'), base), null)
  assert.equal(callbackParams(new URL(expected), '/other-site/'), null)
})
