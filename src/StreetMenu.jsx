import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { FoodPicture } from './FoodStreet'
import { art, Picture, useTravel } from './ui'
import { usePageTurn } from './usePageTurn'
import { createMenuCurl } from './menu-curl'
import { menuPosition, menuPrice, menuSpreads } from './street-menu'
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

function MenuShop({ shop, book }) {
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
      <div className="menu-dish">
        <FoodPicture food={shop} />
        {book && <img hidden alt="" src={art(shop.artSheet)} data-cell={shop.artIndex} />}
      </div>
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

function MenuSpread({ menu, start, size, first, old = false, book, moving }) {
  return <div className={old ? 'menu-spread outgoing' : 'menu-spread current'} inert={old || !!moving}>
    {menu.shops.slice(start, start + size).map(shop => <MenuShop key={shop.id} shop={shop} book={book} />)}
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
  const deck = useRef(null)
  const swipe = useRef(null)
  const queuedPage = useRef(null)
  const reversing = useRef(false)
  const navigate = useNavigate()
  const { state } = useLocation()
  const { toast } = useTravel()
  const initialToast = useRef(toast)
  const [params, setParams] = useSearchParams()
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const size = useMedia('(max-width: 660px)') ? 1 : 2
  const book = menu.id === 'famous' || menu.id === 'sweet'
  const item = params.get('item')
  // 落頁與撤下畫布同時完成，避免等待網址更新時閃回原頁。
  const [shown, setShown] = useState(item)
  useLayoutEffect(() => setShown(item), [item])
  const { page, pages, start } = menuPosition(menu.shops.length, book ? shown : item, size)
  const [motion, setMotion] = useState(() => reduced ? null : { kind: 'opening' })
  const [closePending, setClosePending] = useState(false)
  const commitPage = useCallback((index, originalSize = size) => {
    const value = String(index * originalSize + 1)
    setShown(value)
    setParams({ menu: menu.id, item: value }, { replace: true, state })
  }, [size, menu.id, setParams, state])
  const { turning, flip, gestures, settle } = usePageTurn(deck, page, pages, commitPage, !book || !!motion,
    { createCurl: createMenuCurl, single: size === 1, loop: true, width: 1 })
  const timings = book ? { opening: 1150, closing: 830, turning: size === 1 ? 650 : menu.id === 'sweet' ? 740 : 790 }
    : { opening: 820, closing: 540, turning: 580 }
  const duration = reduced ? 0 : timings[motion?.kind ?? 'turning']
  useLayoutEffect(() => {
    if (closePending && !turning) {
      setClosePending(false)
      setMotion({ kind: 'closing' })
    }
  }, [closePending, turning])
  useEffect(() => {
    if (!book || navigator.connection?.saveData) return
    const sheets = new Set()
    for (const next of [(page + 1) % pages, (page + pages - 1) % pages]) {
      for (const shop of menu.shops.slice(next * size, (next + 1) * size)) sheets.add(shop.artSheet)
    }
    for (const sheet of sheets) {
      const image = new Image()
      image.fetchPriority = 'low'
      image.src = art(sheet)
      image.decode?.().catch(() => {})
    }
  }, [book, menu.shops, page, pages, size])

  useLayoutEffect(() => {
    const node = dialog.current
    // 固定街景寬度，讓全螢幕的遮罩仍能蓋住原本的捲軸位置。
    const gap = innerWidth - document.documentElement.getBoundingClientRect().width
    document.body.style.setProperty('--street-scroll-gap', gap + 'px')
    node.showModal()
    // 以招牌和菜單的實際位置計算起點，捲過美食街或直接開啟網址時也能置中。
    const sign = document.querySelector('.storefronts .entering span')?.getBoundingClientRect()
    if (sign?.width && sign.bottom > 0 && sign.top < innerHeight) {
      const stage = node.querySelector('.menu-stage').getBoundingClientRect()
      node.style.setProperty('--shop-x', sign.left + sign.width / 2 - stage.left - stage.width / 2 + 'px')
      node.style.setProperty('--shop-y', sign.top + sign.height / 2 - stage.top - stage.height / 2 + 'px')
    }
    node.querySelector('h2').focus({ preventScroll: true })
    return () => {
      node.close()
      document.body.style.removeProperty('--street-scroll-gap')
    }
  }, [])
  useLayoutEffect(() => {
    if (!motion) {
      if (queuedPage.current !== null) {
        const to = queuedPage.current
        queuedPage.current = null
        turn(to)
      }
      return
    }
    if (motion.kind === 'turning') {
      const timer = setTimeout(() => setMotion(null), duration)
      return () => clearTimeout(timer)
    }
    // 跟隨實際動畫結束，避免慢裝置首幀較晚時被計時器提前切掉封面。
    let active = true
    const animations = dialog.current.querySelector('.menu-motion').getAnimations()
    Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (!active) return
      if (motion.kind === 'closing' || reversing.current) {
        if (state?.fromStreet) navigate(-1)
        else navigate('/food', { replace: true })
      } else setMotion(null)
    })
    return () => { active = false }
  }, [motion, duration, navigate, state])

  function turn(to) {
    if (motion?.kind === 'closing' || reversing.current || to === page) return
    if (motion?.kind === 'opening') {
      queuedPage.current = to
      return
    }
    if (book) return flip(to)
    const next = (to + pages) % pages
    setMotion(reduced ? null : { kind: 'turning', direction: to > page ? 'next' : 'prev', start })
    setParams({ menu: menu.id, item: String(next * size + 1) }, { replace: true, state })
  }
  function close() {
    if (motion?.kind === 'closing' || reversing.current) return
    queuedPage.current = null
    if (turning) {
      setClosePending(true)
      settle()
      return
    }
    if (motion?.kind === 'opening') {
      reversing.current = true
      for (const animation of dialog.current.getAnimations({ subtree: true })) {
        if (animation.playState === 'running' && animation.effect.getTiming().iterations !== Infinity) animation.reverse()
      }
      return
    }
    setMotion({ kind: 'closing' })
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

  const swipeHandlers = {
    onPointerDown: e => { swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY } },
    onPointerCancel: () => { swipe.current = null },
    onPointerUp: endSwipe,
    onClickCapture: e => {
      if (swipe.current?.swiped && e.detail) {
        e.preventDefault()
        e.stopPropagation()
        swipe.current = null
      }
    },
  }
  return <dialog ref={dialog} className="street-menu" aria-labelledby="street-menu-title"
    data-menu={menu.id} data-book={book || undefined} data-phase={turning ? 'turning' : motion?.kind}
    data-direction={turning?.direction ?? motion?.direction}
    style={{ '--menu-time': duration + 'ms' }}
    onCancel={event => { event.preventDefault(); close() }} onKeyDown={keys}
    onClick={event => { if (!motion && event.target === dialog.current) close() }}>
    <div className="menu-stage"><div className="menu-motion">
      <div className="menu-case">
        <div className="menu-deck" ref={deck} inert={!!motion && !reduced} {...(book ? gestures : swipeHandlers)}>
          {book && <div hidden>
            <Picture name="blossom" className="menu-blossom" />
            {menu.id === 'sweet' && <Picture name="petals" className="menu-petals" />}
          </div>}
          {menuSpreads(start, size, turning).map(index =>
            <MenuSpread key={index} menu={menu} start={index} size={size} first={() => turn(0)}
              book={book} old={!!turning && index === start} moving={turning} />)}
          {turning && <canvas className="menu-curl" aria-hidden="true" />}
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
    </div></div>
  </dialog>
}
