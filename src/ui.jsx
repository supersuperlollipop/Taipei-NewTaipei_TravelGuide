import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { byId } from './travel'
import { SceneSwitch } from './Scene'
import MemberMenu from './MemberMenu'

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

export function PlacePicture({ place, loading }) {
  return <Picture name={place.view || place.id} loading={loading} className={place.view ? 'scenic' : 'cutout'} />
}

export function Favorite({ place }) {
  const { favorites, toggle } = useTravel()
  const saved = favorites.ids.includes(place.id)
  return <button className="favorite" aria-label={'收藏' + place.name} aria-pressed={saved}
    onClick={() => toggle('favorites', place)}>
    <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
  </button>
}

const nav = [
  ['/', 'home', '首頁'], ['/attractions', 'binoculars', '探索景點'],
  ['/food', 'pudding', '美食探索'], ['/map', 'map', '旅遊地圖'],
  ['/metro', 'metro', '捷運線探索'],
  ['/planner', 'notebook', '行程規劃'], ['/favorites', 'backpack', '我的收藏'],
]

export function Header() {
  const [open, setOpen] = useState(false)
  const { scene, member } = useTravel()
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
    <Link to="/" className="brand" aria-label="雙北漫遊首頁">
      <span className="logo-bear"><Picture name="blossom" /><Picture name="wave" /></span>
      <span>雙北漫遊</span>
    </Link>
    {home && <SceneSwitch scene={scene} />}
    {member.signedIn ? <MemberMenu key={member.user.id} closeNav={() => setOpen(false)} /> :
      <Link to="/login" className="member-entry peach" replace={location.pathname === '/login'}
        state={location.pathname === '/login' ? location.state : { fromSite: true }}
        aria-label={member.user ? '我的帳戶' : '登入'}>
        <Picture name="passport/peek" /><span>{member.user ? '帳戶' : '登入'}</span>
      </Link>}
    <button ref={menuButton} className="menu-toggle" aria-controls="navigation"
      aria-label={open ? '關閉選單' : '開啟選單'} aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? '×' : '☰'}
    </button>
    {open && <button className="scrim" aria-label="收起選單" onClick={() => setOpen(false)} />}
    <nav id="navigation" className={open ? 'open' : ''} aria-label="主選單">
      {nav.map(([to, icon, title]) => <NavLink key={to} to={to} end={to === '/'}>
        <Picture name={icon} /><span>{title}</span>
      </NavLink>)}
    </nav>
  </header>
}

export function Footer({ compact }) {
  if (compact) return <footer className="explore-footer">
    <button onClick={() => window.scrollTo(0, 0)}><Picture name={compact} />回到頂端 ↑</button>
  </footer>
  return <footer>
    <Picture name="station" loading="lazy" className="station" alt="旅行小熊坐在月台上等火車" />
    <div className="footer-bar">
      <Link to="/" className="footer-name">雙北漫遊</Link>
      <Link to="/privacy">隱私權政策</Link>
      <Link to="/terms">使用條款</Link>
      <span>旅遊資料</span>
      <a href="https://www.travel.taipei/zh-tw" target="_blank" rel="noreferrer">臺北旅遊網 ↗</a>
      <a href="https://newtaipei.travel/zh-tw" target="_blank" rel="noreferrer">新北市觀光旅遊網 ↗</a>
      <button onClick={() => window.scrollTo(0, 0)}>回到頂端 ↑</button>
    </div>
  </footer>
}
