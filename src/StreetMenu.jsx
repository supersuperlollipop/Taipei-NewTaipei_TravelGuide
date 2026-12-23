import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { FoodPicture } from './FoodStreet'
import { Picture, useTravel } from './ui'
import { menuPosition, menuPrice } from './street-menu'
import './street-menu.css'

function useMedia(query) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

function Bow() {
  return <svg className="menu-bow" viewBox="0 0 140 95" aria-hidden="true">
    <defs>
      <linearGradient id="ribbon-satin" x2=".25" y2="1">
        <stop stopColor="#ffbea6" /><stop offset=".27" stopColor="#ed5765" />
        <stop offset=".55" stopColor="#b92d47" /><stop offset=".78" stopColor="#f9787a" />
        <stop offset="1" stopColor="#bd3b40" />
      </linearGradient>
    </defs>
    <g fill="url(#ribbon-satin)" stroke="#ffd07c" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M75 35Q60 83 12 91L23 75L7 67Q38 71 61 35ZM65 35Q80 83 128 91L117 75L133 67Q102 71 79 35Z" />
      <path d="M71 36Q15-31 6 36Q4 66 71 43Q134 66 134 36Q126-31 71 36Z" />
      <path d="M62 40Q11 24 7 40Q9 57 62 40M78 40Q129 24 133 40Q131 57 78 40" />
      <rect x="58" y="24" width="24" height="29" rx="8" />
    </g>
  </svg>
}

function Crest({ menu }) {
  return <header className="menu-crest">
    {menu.id === 'famous' && <div className="peek-chef"><Picture name="street/chef" /></div>}
    {menu.id === 'local' && <svg className="peek-cat" viewBox="0 0 112 56" aria-hidden="true"
      stroke="#9f4621" strokeWidth="1.6" fill="#ffb34a" strokeLinejoin="round">
      <path d="M14 45Q-3 10 42 9Q77 8 79 45Z" />
      <path fill="none" stroke="#d76e20" strokeWidth="6" d="M22 16l8 12M37 13l6 11M49 11l4 10" />
      <path d="M54 28L55 5L68 16Q78 13 86 16L100 6L99 28C113 60 39 60 54 28Z" />
      <path fill="#fff6e1" d="M7 45Q24 32 42 40Q65 23 67 42Q57 57 43 48Q9 60 7 45ZM81 43Q99 32 100 47Q92 57 81 52Z" />
      <path fill="none" strokeWidth="2.4" strokeLinecap="round" d="M65 28q3 4 6 0M85 28q3 4 6 0M75 35q3 4 6 0" />
    </svg>}
    <h2 tabIndex={-1} id="street-menu-title">{menu.title}</h2>
  </header>
}

function MenuCover({ menu }) {
  if (menu.id === 'local') return null
  return <div className="menu-cover" aria-hidden="true">
    {menu.id !== 'famous' && <Bow />}
    <strong>{menu.title}</strong>
    {menu.id === 'famous' && <Picture name="street/dumplings" />}
  </div>
}

function MenuShop({ shop }) {
  const { checkins, savedFood, checkIn, toggleFood } = useTravel()
  const checked = checkins.ids.includes(shop.id)
  const saved = savedFood.ids.includes(shop.id)
  const { dish, amount, note } = menuPrice(shop)
  return <article className="menu-leaf">
    <Link to={'/food/' + shop.id} state={{ fromStreetMenu: true }} draggable={false} className="menu-shop" title="查看店家詳情">
      <h3 data-long={shop.name.length > 9}>{shop.name}</h3>
      <small><svg viewBox="0 0 18 22" aria-hidden="true">
        <path fill="#df3e2e" fillRule="evenodd" d="M9 22C8 19 0 13 0 9a9 9 0 1 1 18 0Q18 13 9 22M9 5a4 4 0 1 0 .01 0" />
      </svg>{shop.area}</small>
      <div className="menu-dish"><FoodPicture food={shop} /></div>
      <div className="menu-bill">
        <p>{dish}</p>
        <strong>{amount}</strong>
        {note && <span>{note}</span>}
      </div>
    </Link>
    <div className="menu-actions">
      <button className="menu-save" onClick={() => toggleFood(shop)} aria-pressed={saved}
        aria-label={(saved ? '取消收藏' : '收藏') + shop.name}>
        <b aria-hidden="true">{saved ? '♥' : '♡'}</b>{saved ? '已收藏' : '收藏'}
      </button>
      <button className="menu-check" onClick={() => checkIn(shop)} aria-pressed={checked}
        aria-label={shop.name + (checked ? '，取消打卡' : '，打卡')}>
        {checked ? <b aria-hidden="true">✓</b> : <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 6a4 4 0 1 1 8 0c0 3-3 5-2 7h4q3 0 3 5H3q0-5 3-5h4C11 11 8 9 8 6M4 20h16v2H4Z" />
        </svg>}{checked ? '已打卡' : '打卡'}
      </button>
    </div>
  </article>
}

function MenuSpread({ menu, start, size, first, old = false }) {
  return <div className={old ? 'menu-spread outgoing' : 'menu-spread current'} inert={old}>
    {menu.shops.slice(start, start + size).map(shop => <MenuShop key={shop.id} shop={shop} />)}
    {size === 2 && start + 1 === menu.shops.length && <div className="menu-leaf menu-end">
      <Picture name="passport/cheer" />
      <strong>這一趟，最想吃哪家？</strong>
      <button onClick={first}>↶ 回到第一頁</button>
      <Link to={'?view=' + menu.id}>查看全部 {menu.shops.length} 家 ›</Link>
    </div>}
  </div>
}

export function StreetMenu({ menu }) {
  const dialog = useRef(null)
  const swipe = useRef(null)
  const navigate = useNavigate()
  const { state } = useLocation()
  const { toast } = useTravel()
  const initialToast = useRef(toast)
  const [params, setParams] = useSearchParams()
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const size = useMedia('(max-width: 660px)') ? 1 : 2
  const { page, pages, start } = menuPosition(menu.shops.length, params.get('item'), size)
  const [motion, setMotion] = useState(() => reduced ? null : { kind: 'opening' })
  const duration = reduced ? 0 : motion?.kind === 'opening' ? 860 : motion?.kind === 'closing' ? 620 : 580

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    node.querySelector('h2').focus({ preventScroll: true })
    return () => node.close()
  }, [])
  useEffect(() => {
    if (!motion) return
    const timer = setTimeout(() => {
      if (motion.kind === 'closing') {
        if (state?.fromStreet) navigate(-1)
        else navigate('/food', { replace: true })
      } else setMotion(null)
    }, duration)
    return () => clearTimeout(timer)
  }, [motion, duration, navigate, state])

  function turn(to) {
    if (motion?.kind === 'closing' || to === page) return
    const next = (to + pages) % pages
    setMotion(reduced ? null : { kind: 'turning', direction: to > page ? 'next' : 'prev', start })
    setParams({ menu: menu.id, item: String(next * size + 1) }, { replace: true, state })
  }
  function close() {
    if (motion?.kind !== 'closing') setMotion({ kind: 'closing' })
  }
  function keys(event) {
    if (event.target.tagName === 'SELECT' || event.metaKey || event.altKey || event.ctrlKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      turn(page + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  function endSwipe(event) {
    const origin = swipe.current
    swipe.current = null
    if (!origin || event.pointerId !== origin.id) return
    const dx = event.clientX - origin.x
    if (Math.abs(dx) < 42 || Math.abs(dx) < 1.4 * Math.abs(event.clientY - origin.y)) return
    origin.swiped = true
    swipe.current = origin
    turn(page + (dx < 0 ? 1 : -1))
  }

  return <dialog ref={dialog} className="street-menu" aria-labelledby="street-menu-title"
    data-menu={menu.id} data-phase={motion?.kind} data-direction={motion?.direction}
    style={{ '--menu-time': duration + 'ms' }}
    onCancel={event => { event.preventDefault(); close() }} onKeyDown={keys}
    onClick={event => { if (event.target === dialog.current) close() }}>
    <div className="menu-stage">
      <div className="menu-case">
        <div className="menu-deck" inert={!!motion && !reduced} onPointerDown={e => {
          swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }} onPointerCancel={() => { swipe.current = null }} onPointerUp={endSwipe}
          onClickCapture={e => {
            if (swipe.current?.swiped && e.detail) {
              e.preventDefault()
              e.stopPropagation()
              swipe.current = null
            }
          }}>
          <MenuSpread key={start} menu={menu} start={start} size={size} first={() => turn(0)} />
          {motion?.kind === 'turning' && <MenuSpread key={'old' + motion.start}
            menu={menu} start={motion.start} size={size} old />}
        </div>
        {menu.id === 'gift' && <div className="menu-sparks" aria-hidden="true">✦　✧　✦　✧　✦</div>}
        <Crest menu={menu} />
        {['sweet','gift'].includes(menu.id) && <Bow />}
        <MenuCover menu={menu} />
        <button className="menu-round menu-close" aria-label="關閉菜單" onClick={close}>×</button>
        <button className="menu-round menu-prev" aria-label="上一頁" onClick={() => turn(page - 1)}>‹</button>
        <button className="menu-round menu-next" aria-label="下一頁" onClick={() => turn(page + 1)}>›</button>
        <label className="menu-counter">
          <span aria-live="polite">{page + 1} / {pages}</span>
          <select value={page} onChange={e => turn(Number(e.target.value))} aria-label="跳到指定頁">
            {Array.from({ length: pages }, (_, i) =>
              <option key={i} value={i}>第 {i + 1} 頁・{menu.shops[i * size].name}</option>)}
          </select>
        </label>
      </div>
      <Link className="menu-list" to={'?view=' + menu.id}>查看全部 {menu.shops.length} 家 ›</Link>
      {toast && toast !== initialToast.current && <div className="menu-toast" role="status">{toast.message}</div>}
    </div>
  </dialog>
}
