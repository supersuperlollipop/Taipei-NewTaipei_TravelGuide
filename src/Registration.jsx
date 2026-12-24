import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from './i18n/Language'
import { memberLanguage } from './i18n/member-language'
import { Picture, useTravel } from './ui'
import { landmarks } from './travel'
import { WIDTH, HEIGHT } from './map-points'
import { authConfig, authMessage, callbackParams, createAuth, finishCallback, formIssue, submitMember } from './member-auth'

const config = authConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
const base = import.meta.env.BASE_URL
const callback = callbackParams(new URL(window.location.href), base)
// 路由啟動前先移除一次性驗證碼，重新整理不會重複使用。
if (callback) window.history.replaceState(null, '', base + 'login')

export function useMember() {
  const navigate = useNavigate()
  const [auth, setAuth] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!config)
  const [error, setError] = useState('')
  const [recoveryId, setRecoveryId] = useState(null)
  useEffect(() => {
    if (!config) return
    let active = true
    let subscription
    async function start() {
      const client = await createAuth(config)
      if (!active) return
      setAuth(client)
      subscription = client.onAuthStateChange((event, session) => {
        setUser(session?.user ?? null)
        if (event === 'SIGNED_OUT') setRecoveryId(null)
      }).data.subscription
      if (callback) {
        const result = await finishCallback(client, callback)
        setUser(result.user)
        if (result.recovery) setRecoveryId(result.user.id)
        else navigate('/', { replace: true })
      } else {
        const { data, error } = await client.getSession()
        if (error) throw error
        setUser(data.session?.user ?? null)
      }
    }
    start().catch(err => setError(authMessage(err))).finally(() => setLoading(false))
    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])
  const signedIn = !!user && !loading && recoveryId !== user.id
  return { auth, user, signedIn, loading, error, setError, recoveryId, setRecoveryId }
}

function MapBackdrop() {
  return <div className="register-sky" aria-hidden="true">
    <div>
      <Picture name="map-base" />
      {landmarks.map(({ id, position: [x, y, w] }) => <Picture key={id} name={id}
        style={{ left: x / WIDTH * 100 + '%', top: y / HEIGHT * 100 + '%', width: w / WIDTH * 100 + '%' }} />)}
    </div>
  </div>
}

function Field({ name, label, autoComplete, disabled, hint }) {
  const m = memberLanguage(useLanguage())
  const [visible, setVisible] = useState(false)
  const email = name === 'email'
  return <div className="register-field">
    <svg viewBox="0 0 24 24" aria-hidden="true">{email
      ? <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m3 6 9 7 9-7" /></>
      : <><rect x="4" y="10" width="16" height="12" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v3" /></>}
    </svg>
    <input type={email ? 'email' : visible ? 'text' : 'password'} name={name} disabled={disabled}
      required aria-label={label} aria-describedby={hint} placeholder={label} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} />
    {!email && <button type="button" disabled={disabled} aria-label={m(visible ? '隱藏密碼' : '顯示密碼') + (name === 'confirmation' ? ' · ' + label : '')} onClick={() => setVisible(!visible)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.2"/>
        {visible && <path d="M3 3 21 21" />}
      </svg>
    </button>}
  </div>
}

const missing = { email: '請輸入電子信箱。', password: '請輸入密碼。', confirmation: '請再次輸入密碼。' }
const notes = {
  confirm: '請查看信箱，使用原本的瀏覽器開啟驗證連結。若已註冊，請直接登入。',
  sent: '若這個信箱有註冊，你會收到重設連結。請用原本的瀏覽器開啟。',
  changed: '密碼已更新，歡迎回來！',
  signedOut: '已在這台裝置登出。',
}

function RegistrationForm({ leave }) {
  const locale = useLanguage()
  const { t } = locale
  const m = memberLanguage(locale)
  const actionText = { login: t.login, register: m('註冊'), forgot: m('寄送重設連結'), reset: m('儲存新密碼') }
  const { member } = useTravel()
  const navigate = useNavigate()
  const { auth, user, loading, error, setError, recoveryId, setRecoveryId } = member
  const [page, setPage] = useState('login')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const mode = recoveryId && recoveryId === user?.id ? 'reset' : user ? 'account' : page
  const passwordPair = mode === 'register' || mode === 'reset'
  const tabs = mode === 'login' || mode === 'register'
  const disabled = !auth || busy

  function change(next) {
    setPage(next)
    setError('')
    setNote('')
  }
  async function send(action, fields = {}) {
    if (disabled) return
    setNote('')
    const issue = formIssue(action, fields.password, fields.confirmation)
    setError(issue)
    if (issue) return
    setBusy(true)
    try {
      const result = await submitMember(auth, action, { ...fields, recoveryId }, window.location.origin, base)
      if (result === 'redirect') return
      if (result === 'signedIn') return navigate('/', { replace: true })
      if (result === 'changed' || result === 'signedOut') setRecoveryId(null)
      setPage('login')
      setNote(notes[result] || '')
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }
  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    // 保留瀏覽器的欄位格式判斷，提示文字則跟著網站語言切換。
    const invalid = form.querySelector('input:invalid')
    if (invalid) {
      setNote('')
      setError(invalid.validity.valueMissing ? missing[invalid.name] : '請確認電子信箱格式。')
      invalid.focus()
      return
    }
    send(mode, Object.fromEntries(new FormData(form)))
  }
  if (loading) return <p role="status">{m('正在確認登入狀態…')}</p>
  const message = error || note || (!auth ? '會員服務尚未連線，歡迎先用訪客模式。' : '')
  return <div className="register-form" data-mode={mode} aria-busy={busy}>
    {mode === 'account' ? <>
      <Picture className="member-seal" name="passport/welcome" />
      <h2>{m(note || '已登入雙北漫遊')}</h2>
      <p className="member-email">{user.email}</p>
      <button className="peach register-submit" onClick={leave}>{m('繼續探索')} →</button>
      <button className="register-link" disabled={busy} onClick={() => send('logout')}>{busy ? t.leaving : t.logout}</button>
    </> : <>
      {tabs ? <>
        <div className="register-tabs" role="group" aria-label={m('選擇登入或註冊')}>
          {['login', 'register'].map(tab => <button key={tab} aria-pressed={mode === tab} disabled={busy}
            onClick={() => change(tab)}>{actionText[tab]}</button>)}
        </div>
        <button className="google-entry" disabled={disabled} onClick={() => send('google')}>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path fill="#4285f4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.49h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.63Z" />
            <path fill="#34a853" d="M9 18c2.43 0 4.47-.81 5.95-2.17l-2.91-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.71H.95v2.33A9 9 0 0 0 9 18Z" />
            <path fill="#fbbc05" d="M3.96 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.95a9.01 9.01 0 0 0 0 8.1Z" />
            <path fill="#ea4335" d="M9 3.57c1.32 0 2.51.46 3.44 1.35l2.58-2.59A8.66 8.66 0 0 0 9 0 9 9 0 0 0 .95 4.95l3.01 2.33C4.67 5.15 6.66 3.57 9 3.57Z" />
          </svg><span>{m(mode === 'login' ? '使用 Google 登入' : '使用 Google 註冊')}</span>
        </button>
        <div className="register-or">{m('或')}</div>
      </> : <>
        <h2>{m(mode === 'forgot' ? '忘記密碼？' : '設定新密碼')}</h2>
        <p>{m(mode === 'forgot' ? '輸入註冊信箱，我們會寄出重設連結。' : '請設定至少 8 個字元的新密碼。')}</p>
      </>}
      <form key={mode} noValidate onSubmit={submit}>
        {mode !== 'reset' && <Field name="email" label={m('電子信箱')} autoComplete="email" disabled={disabled} />}
        {mode !== 'forgot' && <Field name="password" label={m(mode === 'reset' ? '新密碼' : '密碼')}
          hint={mode === 'register' ? 'password-hint' : undefined}
          autoComplete={passwordPair ? 'new-password' : 'current-password'} disabled={disabled} />}
        {mode === 'register' && <small id="password-hint" className="register-hint">{m('至少 8 個字元')}</small>}
        {passwordPair && <Field name="confirmation" label={m('再次輸入密碼')} autoComplete="new-password" disabled={disabled} />}
        {mode === 'login' && <button type="button" className="forgot-link" disabled={busy}
          onClick={() => change('forgot')}>{m('忘記密碼？')}</button>}
        <button className="peach register-submit" type="submit" disabled={disabled}>
          {busy ? m('處理中…') : actionText[mode] + ' →'}
        </button>
      </form>
      {mode === 'forgot' && <button className="register-link" disabled={busy} onClick={() => change('login')}>← {m('返回登入')}</button>}
      {mode === 'reset' && <button className="register-link" disabled={busy} onClick={() => send('logout')}>{m('取消並登出')}</button>}
    </>}
    {message && (mode !== 'account' || error) && <p className="register-note" role={error ? 'alert' : 'status'}>{m(message)}</p>}
    {!user && <button className="register-link" onClick={leave}>{m('以訪客身分繼續探索')} →</button>}
  </div>
}

export function Registration() {
  const locale = useLanguage()
  const { t } = locale
  const m = memberLanguage(locale)
  const { member } = useTravel()
  const location = useLocation()
  const navigate = useNavigate()
  function leave() {
    if (location.state?.fromSite) navigate(-1)
    else navigate('/', { replace: true })
  }
  return <section className="registration" aria-labelledby="register-title">
    <MapBackdrop />
    <div className="register-wrap">
      <div className="register-book">
        <h1 id="register-title"><Picture name="passport/compass" />{m('旅行護照登記處')}</h1>
        <button className="register-close" aria-label={m('關閉登記處')} onClick={leave}><Picture name="passport/close" /></button>
        <div className="register-welcome">
          <h2>{m(member.user ? '歡迎回來，旅人！' : '歡迎光臨，旅人！')}</h2>
          <Picture name="passport/registration" alt={m('漫漫在櫻花與九份燈籠前遞出旅行護照')} />
          <p>{m('收藏、行程與集章目前只存在這個瀏覽器。')}</p>
          <p className="register-links"><Link to="/privacy">{t.privacy}</Link><Link to="/terms">{t.terms}</Link></p>
        </div>
        <div className="register-panel"><RegistrationForm leave={leave} /></div>
      </div>
    </div>
  </section>
}
