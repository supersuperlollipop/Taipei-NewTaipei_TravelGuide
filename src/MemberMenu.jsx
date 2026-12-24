import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LanguagePicker from './i18n/LanguagePicker'
import { memberLanguage } from './i18n/member-language'
import { useLanguage } from './i18n/Language'
import { Picture, useTravel } from './ui'
import { usePassportStamps } from './Passport'
import { authMessage, memberProfile, portraits, submitMember } from './member-auth'

const shortcuts = [
  ['/passport', 'passport/cover', 'passport'],
  ['/planner', 'notebook', 'trips'],
  ['/food?view=book', 'pudding', 'dining'],
  ['/favorites', 'backpack', 'favorites'],
]

function Shortcuts({ overview = false }) {
  const { t } = useLanguage()
  const stamps = usePassportStamps()
  const { plan, checkins, favorites } = useTravel()
  const { pathname, search } = useLocation()
  const counts = [stamps.length, plan.ids.length, checkins.ids.length, favorites.ids.length]
  return shortcuts.slice(0, overview ? 4 : 3).map(([to, icon, title], i) =>
    <Link key={to} className="member-row" to={to}
      state={to === '/passport' && pathname === '/' ? { map: { pathname, search } } : undefined}>
      <Picture name={icon} />{t[title]}{overview && <small>{counts[i]}</small>}
    </Link>)
}

function ProfileForm({ profile, close }) {
  const locale = useLanguage()
  const { t } = locale
  const m = memberLanguage(locale)
  const { member: { user, auth } } = useTravel()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    try {
      await submitMember(auth, 'profile', { ...fields, id: user.id }, window.location.origin)
      close()
    } catch (err) {
      setError(authMessage(err))
      setBusy(false)
    }
  }
  const portraitNames = { 'member-traveller': t.traveller, 'passport/peek': t.bear, pudding: t.pudding }
  return <form noValidate onSubmit={save}>
    <p>{user.email}</p>
    <label>{t.nickname}<input name="name" defaultValue={profile.name} maxLength={24} autoComplete="nickname" required /></label>
    <fieldset>
      <legend>{t.portrait}</legend>
      {Object.keys(portraits).map(value => <label key={value} title={portraitNames[value]}>
        <input type="radio" className="sr-only" name="portrait" value={value} defaultChecked={profile.portrait === value} aria-label={portraitNames[value]} />
        <Picture className="portrait" name={value} />
      </label>)}
    </fieldset>
    {error && <p role="alert">{m(error)}</p>}
    <button className="peach" disabled={busy}>{busy ? t.saving : t.save}</button>
  </form>
}

function MemberPanel({ panel, profile, close }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const cottage = panel === 'cottage'
  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} className="member-panel" aria-labelledby="member-title"
    onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="member-sheet">
      <button className="member-close" onClick={close} aria-label={t.close}>×</button>
      <LanguagePicker />
      <Picture name={cottage ? 'home' : profile.portrait} className={cottage ? 'cottage-icon' : 'portrait'} />
      <h2 id="member-title">{cottage ? t.cottage : t.settings}</h2>
      {cottage ? <>
        <p>{t.records}</p>
        <Shortcuts overview />
      </> : <ProfileForm profile={profile} close={close} />}
    </div>
  </dialog>
}

export default function MemberMenu({ closeNav }) {
  const locale = useLanguage()
  const { t } = locale
  const m = memberLanguage(locale)
  const { member: { user, auth } } = useTravel()
  const profile = memberProfile(user, m('旅人'))
  const [panel, setPanel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const box = useRef(null)
  const trigger = useRef(null)
  const location = useLocation()
  const open = panel === 'menu'
  useEffect(() => { setPanel(null) }, [location])
  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      // 點在景點上時等 click 再收起，避免指標放開前地圖就移回原位。
      if (event.type === 'focusin' && !event.target.matches(':focus-visible')) return
      if (!box.current?.contains(event.target)) setPanel(null)
    }
    document.addEventListener('click', dismiss, true)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('click', dismiss, true)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setPanel(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  function keyDown(event) {
    if (!open) return
    if (event.key === 'Escape') return close()
    if (event.target.closest('.languages')) return
    const rows = [...box.current.querySelectorAll('.member-row:not(:disabled)')]
    const index = rows.indexOf(event.target)
    const next = { ArrowDown: (index + 1) % rows.length, ArrowUp: (index <= 0 ? rows.length : index) - 1,
      Home: 0, End: rows.length - 1 }[event.key]
    if (typeof next === 'number') {
      event.preventDefault()
      rows[next].focus()
    }
  }
  async function logout() {
    setBusy(true)
    setError('')
    try {
      await submitMember(auth, 'logout', {}, window.location.origin)
    } catch (err) {
      setError(authMessage(err))
      setBusy(false)
    }
  }

  return <div className="member-box" ref={box} onKeyDown={keyDown}>
    <button className="member-toggle peach" ref={trigger} aria-label={t.member} aria-expanded={open}
      aria-controls={open ? 'member-dropdown' : undefined}
      onClick={() => { closeNav(); setPanel(open ? null : 'menu') }}>
      <Picture className="portrait" name={profile.portrait} />
    </button>
    {open && <div id="member-dropdown" className="member-pop">
      <div className="member-sheet">
        <div className="member-person">
          <Picture className="portrait" name={profile.portrait} />
          <div><strong title={profile.name} dir="auto">{profile.name}</strong><small>{t.onDevice}</small></div>
          <LanguagePicker />
        </div>
        <button className="member-row cottage-row" onClick={() => setPanel('cottage')}><Picture name="home" />{t.cottage}</button>
        <Shortcuts />
        <button className="member-row" onClick={() => setPanel('settings')}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M13 2h6l1 4 2 1 4-2 3 5-3 3v5l3 3-3 5-4-1-2 1-1 4h-6l-1-4-2-1-4 1-3-5 3-3v-5l-3-3 3-5 4 2 2-1Z"/>
            <circle cx="16" cy="16" r="5" fill="#fff7e9" />
          </svg>{t.settings}
        </button>
        <button className="member-row member-logout" onClick={logout} disabled={busy}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M19 10V6q0-2-2-2H6Q4 4 4 6v20q0 2 2 2h11q2 0 2-2v-4" />
            <path d="M13 16h16m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>{busy ? t.leaving : t.logout}
        </button>
        {error && <p role="alert">{m(error)}</p>}
      </div>
    </div>}
    {panel && !open && <MemberPanel panel={panel} profile={profile} close={close} />}
  </div>
}
