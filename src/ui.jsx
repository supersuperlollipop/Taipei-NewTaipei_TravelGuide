import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { byId } from './travel'
import { SceneSwitch } from './Scene'
import MemberMenu from './MemberMenu'
import LanguagePicker from './i18n/LanguagePicker'
import { useLanguage } from './i18n/Language'

export const art = name => import.meta.env.BASE_URL + 'art/' + name + '.webp'
export const TravelContext = createContext(null)
export const useTravel = () => useContext(TravelContext)

export function useCollection(key, index = byId) {
  const read = () => {
    try {
      const values = JSON.parse(localStorage.getItem(key))
      return Array.isArray(values) ? [...new Set(values.filter(id => typeof id === 'string' && Object.hasOwn(index, id)))] : []
    } catch {
      return []
    }
  }
  const [ids, setIds] = useState(read)
  useEffect(() => {
    function sync(event) {
      if (!event.key || event.key === key) setIds(read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, index])
  function save(next) {
    setIds(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      return true
    } catch {
      return false
    }
  }
  return { ids, save }
}

export function Picture({ name, className, ...props }) {
  return <img src={art(name)} alt="" draggable="false" className={className} {...props} />
}

// 讓長地名與分類換行，同時保留系統選單的鍵盤、觸控和讀屏操作。
export function WrappedSelect({ label, value, options, onChange }) {
  const selected = options.find(([id]) => id === value) || options[0]
  return <span className="wrapped-select">
    <span aria-hidden="true">{selected[1]}</span>
    <select aria-label={label} value={selected[0]} onChange={e => onChange(e.target.value)}>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </span>
}

export function PlacePicture({ place, loading }) {
  return <Picture name={place.view || place.id} loading={loading} className={place.view ? 'scenic' : 'cutout'} />
}

export function Favorite({ place }) {
  const { favorites, toggle } = useTravel()
  const { t, name } = useLanguage()
  const saved = favorites.ids.includes(place.id)
  const action = saved ? t.取消收藏 : t.heart
  return <button className="favorite" title={action} aria-label={action + ' · ' + name(place)} aria-pressed={saved}
    onClick={() => toggle('favorites', place)}>
    <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
  </button>
}

const nav = [
  ['/', 'home', 'home'], ['/attractions', 'binoculars', 'attractions'], ['/food', 'pudding', 'food'],
  ['/metro', 'metro', 'metro'], ['/planner', 'notebook', 'planner'], ['/favorites', 'backpack', 'favorites'],
]

export function Header() {
  const [open, setOpen] = useState(false)
  const { scene, member } = useTravel()
  const { t, original } = useLanguage()
  const menuButton = useRef(null)
  const location = useLocation()
  useEffect(() => { setOpen(false) }, [location])
  const home = location.pathname === '/'
  return <header className={'masthead paper' + (home && member.signedIn ? ' member-home' : '')} onKeyDown={e => {
    if (open && e.key === 'Escape') {
      setOpen(false)
      menuButton.current.focus()
    }
  }}>
    <Link to="/" className="brand" aria-label={t.brand + ' · ' + t.home}>
      <span className="logo-bear"><Picture name="blossom" /><Picture name="wave" /></span>
      <span>{t.brand}{!original && <small>{t.guide}</small>}</span>
    </Link>
    {home && <SceneSwitch scene={scene} />}
    <LanguagePicker closeNav={() => setOpen(false)} />
    {member.signedIn ? <MemberMenu key={member.user.id} closeNav={() => setOpen(false)} /> :
      <Link to="/login" className="member-entry peach" replace={location.pathname === '/login'}
        state={location.pathname === '/login' ? location.state : { fromSite: true }}
        aria-label={member.user ? t.account : t.login}>
        <Picture name="passport/peek" /><span>{member.user ? t.account : t.login}</span>
      </Link>}
    <button ref={menuButton} className="menu-toggle" aria-controls="navigation"
      aria-label={open ? t.close : t.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? '×' : '☰'}
    </button>
    {open && <button className="scrim" aria-label={t.close} onClick={() => setOpen(false)} />}
    <nav id="navigation" className={open ? 'open' : ''} aria-label={t.menu}>
      {nav.map(([to, icon, title]) => <NavLink key={to} to={to} end={to === '/'}>
        <Picture name={icon} /><span>{t[title]}</span>
      </NavLink>)}
    </nav>
  </header>
}

export function Footer({ compact }) {
  const { t } = useLanguage()
  if (compact) return <footer className="explore-footer">
    <button onClick={() => window.scrollTo(0, 0)}><Picture name={compact} />{t.top} ↑</button>
  </footer>
  return <footer>
    <Picture name="station" loading="lazy" className="station" alt={t.station} />
    <div className="footer-bar">
      <Link to="/" className="footer-name">{t.brand}</Link>
      <Link to="/privacy">{t.privacy}</Link>
      <Link to="/terms">{t.terms}</Link>
      <span>{t.info}</span>
      <a href="https://www.travel.taipei/zh-tw" target="_blank" rel="noreferrer">{t.taipeiLink} ↗</a>
      <a href="https://newtaipei.travel/zh-tw" target="_blank" rel="noreferrer">{t.newTaipeiLink} ↗</a>
      <button onClick={() => window.scrollTo(0, 0)}>{t.top} ↑</button>
    </div>
  </footer>
}
