// 瀏覽器只使用可公開的金鑰，憑證交換、工作階段和更新都交由 Supabase 處理。
export function authConfig(url, key) {
  if (!url || !key?.startsWith('sb_publishable_')) return null
  try {
    const endpoint = new URL(url)
    const local = ['localhost', '127.0.0.1'].includes(endpoint.hostname)
    if (endpoint.protocol !== 'https:' && !(local && endpoint.protocol === 'http:')) return null
    if (endpoint.username || endpoint.password || endpoint.pathname !== '/' || endpoint.search || endpoint.hash) return null
    return { url: endpoint.origin, key }
  } catch {
    return null
  }
}

export async function createAuth(config, options = {}) {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(config.url, config.key, {
    ...options, auth: { flowType: 'pkce', detectSessionInUrl: false },
  }).auth
}

export function callbackParams(url) {
  if (url.pathname !== '/auth/callback') return null
  const hash = new URLSearchParams(url.hash.slice(1))
  return {
    code: url.searchParams.get('code'),
    flowId: url.searchParams.get('sb_flow_id'),
    error: url.searchParams.get('error') || hash.get('error'),
  }
}

export async function finishCallback(auth, params) {
  if (params.error || !params.code) throw { code: params.error || 'invalid_link' }
  const { data, error } = await auth.exchangeCodeForSession(params.code,
    params.flowId ? { flowId: params.flowId } : undefined)
  if (error || !data.session) throw { code: 'invalid_link' }
  // 使用 SDK 驗證過的流程類型，網址上的 type 或 next 不能開啟重設密碼表單。
  return { user: data.session.user, recovery: data.redirectType === 'recovery' }
}

export async function submitMember(auth, action, fields, origin) {
  const redirectTo = new URL('/auth/callback', origin).href
  const email = fields.email?.trim()
  const password = fields.password
  const check = ({ error, data }) => {
    if (error) throw error
    return data
  }
  switch (action) {
    case 'google':
      check(await auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }))
      return 'redirect'
    case 'register': {
      const data = check(await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } }))
      return data.session ? 'signedIn' : 'confirm'
    }
    case 'login':
      check(await auth.signInWithPassword({ email, password }))
      return 'signedIn'
    case 'forgot':
      check(await auth.resetPasswordForEmail(email, { redirectTo }))
      return 'sent'
    case 'reset': {
      const { session } = check(await auth.getSession())
      if (!fields.recoveryId || session?.user.id !== fields.recoveryId) throw { code: 'invalid_link' }
      check(await auth.updateUser({ password }))
      return 'changed'
    }
    case 'logout':
      check(await auth.signOut({ scope: 'local' }))
      return 'signedOut'
    default:
      throw new Error('未知的會員操作')
  }
}

export function formIssue(mode, password, confirmation) {
  if (!['register', 'reset'].includes(mode)) return ''
  if (password.length < 8) return '請設定至少 8 個字元的密碼。'
  return password !== confirmation ? '兩次密碼不一致，請再確認。' : ''
}

export function authMessage(error) {
  const messages = {
    invalid_credentials: '電子信箱或密碼不正確，請再試一次。',
    email_not_confirmed: '請先到電子信箱完成驗證，再回來登入。',
    email_address_invalid: '請確認電子信箱格式。',
    user_already_exists: '無法註冊，請嘗試登入或重設密碼。',
    weak_password: '密碼強度不足，請加入大小寫字母、數字及符號。',
    same_password: '請設定與上次不同的新密碼。',
    access_denied: '登入已取消，你可以再試一次。',
    provider_disabled: 'Google 登入尚未啟用，請使用電子信箱。',
    email_provider_disabled: '電子信箱登入尚未啟用。',
    otp_expired: '驗證連結已過期，請重新申請。',
    invalid_link: '連結已失效，請重新申請，並用原本的瀏覽器開啟。',
  }
  if (error?.status === 429 || error?.code?.includes('rate_limit')) return '操作太頻繁，請稍後再試。'
  return messages[error?.code] || '暫時無法完成，請檢查網路或稍後再試。'
}
