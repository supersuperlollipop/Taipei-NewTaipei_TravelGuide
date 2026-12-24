import React, { useRef } from 'react'
import { useLanguage } from './i18n/Language'
import { Link } from 'react-router-dom'
import { streetMenus } from './street-menu'
import { art } from './ui'
import './street-shops.css'

function Steamer() {
  return <svg className="bun-pop" viewBox="0 0 100 76">
    <defs>
      <radialGradient id="bun-skin" cx=".39" cy=".32" r=".72">
        <stop stopColor="#fffef5" /><stop offset=".63" stopColor="#ffdfa5" /><stop offset=".9" stopColor="#e9974c" /><stop offset="1" stopColor="#fff3c1" />
      </radialGradient>
    </defs>
    <g fill="none" stroke="#fffce6" strokeWidth="4" strokeLinecap="round">
      <path d="M-8 45q-1-15 11-25M-18 36q1-9 7-14M108 40q0-10-7-16" />
    </g>
    <path fill="url(#bun-skin)" stroke="#fff7d9" strokeWidth="2.5" d="M42 13C21 20 6 25 5 47C2 79 90 82 94 52C96 29 73 22 58 13Q65 1 50 7Q32 3 42 13Z" />
    <path fill="#cf6c26" opacity=".64" d="M42 12Q35 24 21 27Q36 27 42 12M45 16C41 32 16 28 18 52C21 35 44 35 45 16M48 17C54 34 26 32 33 61C34 39 56 39 48 17M52 16Q69 31 55 62Q74 36 52 16M55 16Q77 27 76 56Q86 33 55 16M59 16Q81 25 87 39Q86 26 59 16" />
    <path fill="#b85620" stroke="#ffebad" strokeWidth="3" d="M41 9Q55 5 59 10Q48 18 41 9Z" />
  </svg>
}

function Market() {
  return <>
    <svg className="market-awning" viewBox="0 0 162 34">
      <defs>
        <pattern id="sail-stripes" width="20" height="30" patternUnits="userSpaceOnUse">
          <path fill="#df5941" d="M0 0h10v21q-5 10-10 0Z" /><path fill="#fff0d0" d="M10 0h10v21q-5 10-10 0Z" />
        </pattern>
      </defs>
      <path fill="url(#sail-stripes)" d="M10 0h133l19 16v12H0V16Z" />
      <path fill="none" stroke="#fff9da" strokeWidth="1.7" strokeLinecap="round" d="M-5 20q-6 3-6 9m2-15q-9 4-9 13M166 19q6 4 6 9m-2-15q9 5 9 13" />
    </svg>
    <svg className="market-wave" viewBox="0 0 60 60" stroke="#9c4d2c" strokeWidth="1.5" strokeLinejoin="round">
      <path fill="#ffca95" d="M47 50Q34 46 18 25C10 24 2 18 6 15L12 17Q3 8 8 7L15 13Q8 2 14 3L20 12Q19 1 23 5L26 15Q32 9 32 14L30 25L50 39Z" />
      <path fill="#fff6db" d="M58 56Q50 60 36 50Q34 41 45 34Q56 35 58 56Z" />
      <path stroke="#fff8bf" fill="none" strokeWidth="3" strokeLinecap="round" d="M36 6l5-5m0 12 9-4" />
    </svg>
  </>
}

function TeaHouse() {
  return <>
    <i className="sorbet-heart">♥</i>
    <i className="ice-cube" /><i className="ice-cube" />
    <i className="tea-drop" /><i className="tea-drop" /><i className="tea-drop" />
  </>
}

function GiftBox() {
  return <svg className="gift-open" viewBox="0 0 160 100" strokeLinejoin="round">
    <defs>
      <linearGradient id="gift-paper" x2=".4" y2="1">
        <stop stopColor="#ffd8b3" /><stop offset=".42" stopColor="#fa8075" /><stop offset="1" stopColor="#c53948" />
      </linearGradient>
      <linearGradient id="gold-bow" x2=".4" y2="1">
        <stop stopColor="#fffcd2" /><stop offset=".45" stopColor="#ffc048" /><stop offset=".72" stopColor="#fff28c" /><stop offset="1" stopColor="#bc5609" />
      </linearGradient>
    </defs>
    <path fill="#a4392d" stroke="#ffd174" strokeWidth="4" d="M8 47L42 7L154 38L126 73Z" />
    <path fill="url(#gold-bow)" d="M11 47L42 29L147 41L126 70Z" />
    <ellipse className="gift-light" fill="#fff5a7" cx="82" cy="46" rx="52" ry="13" transform="rotate(10 82 46)" />
    <g className="gift-lid" stroke="#ffe6a6" strokeWidth="1.5">
      <path fill="url(#gift-paper)" d="M3 33L40 10L159 34L155 56L126 74L0 50Z" />
      <path fill="#fa9681" d="M3 33L40 10L159 34L129 57Z" />
      <path fill="#ae3544" d="M129 57L159 34L155 56L126 74Z" />
      <path fill="url(#gold-bow)" stroke="#d47721" d="M55 60L59 43L91 20L109 24L75 46L71 64Z" />
      <path fill="none" stroke="url(#gold-bow)" strokeWidth="9" d="M79 31C16 32 36-22 79 31C130-14 148 47 79 31" />
      <circle fill="url(#gold-bow)" cx="80" cy="30" r="9" />
    </g>
    {[31, 72, 113].map(x => <path key={x} className="gift-star" fill="#ffdd31" stroke="#fffac7" strokeWidth="2"
      transform={'translate(' + x + ' 37)'} d="M0-13L4-5L13-3L6 3L8 12L0 7L-9 11L-7 2L-13-4L-4-5Z" />)}
  </svg>
}

const actions = { famous: Steamer, local: Market, sweet: TeaHouse, gift: GiftBox }

export function StreetShops({ entering, suggested, onEnter }) {
  const { t } = useLanguage()
  const warmed = useRef(new Set())
  function prepare(shops) {
    if (navigator.connection?.saveData) return
    const count = matchMedia('(max-width: 660px)').matches ? 1 : 2
    for (const { artSheet } of shops.slice(0, count)) {
      if (warmed.current.has(artSheet)) continue
      warmed.current.add(artSheet)
      const image = new Image()
      image.decoding = 'async'
      image.src = art(artSheet)
      image.decode().catch(() => warmed.current.delete(artSheet))
    }
  }
  return <div className="storefronts">
    {streetMenus.map(({ id, title: label, shops }) => {
      const Act = actions[id]
      return <Link key={id} to={'?menu=' + id} state={{ fromStreet: true }} aria-haspopup="dialog" onClick={onEnter}
        onPointerEnter={() => prepare(shops)} onFocus={() => prepare(shops)} onPointerDown={() => prepare(shops)}
        className={entering === id ? 'entering' : suggested === id ? 'suggested' : ''}>
        <div className="shop-act" aria-hidden="true"><Act /></div>
        <span>{t[label]}<b aria-hidden="true"> →</b></span>
      </Link>
    })}
  </div>
}
