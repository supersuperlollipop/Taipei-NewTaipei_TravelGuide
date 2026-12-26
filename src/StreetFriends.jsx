import React, { useState } from 'react'
import { useLanguage } from './i18n/Language'
import { Picture } from './ui'
import './street-friends.css'

const greetings = {
  sun: '一起去逛逛吧！', sunset: '陪我看夕陽吧！',
  night: '跟著燈籠走吧！', rain: '來，躲到傘下！',
}
const hints = {
  famous: '喵！小籠包出爐了', local: '喵～滷肉飯好香',
  sweet: '喵！來碗芒果冰', gift: '喵～帶盒鳳梨酥',
}

function ChefProp({ mode }) {
  if (mode === 'rain') return <svg className="chef-parasol" viewBox="0 0 130 110">
    <path d="M66 3L66 91q0 20 12 9" stroke="#8c492b" strokeWidth="5" fill="none" />
    <path d="M66 3L66 91q0 20 12 9" stroke="#ffc766" strokeWidth="2" fill="none" />
    <path fill="#e599b9" stroke="#a34865" strokeWidth="2" d="M2 55Q11 8 65 7Q121 9 128 55Q112 44 96 55Q80 44 65 55Q50 44 34 55Q18 44 2 55Z" />
    <path fill="#ffe2db" d="M34 54Q37 20 65 8V54Q49 43 34 54M96 54Q94 23 65 8Q111 16 127 53Q112 43 96 54" />
    <path fill="none" stroke="#fff9e0" strokeWidth="2.5" strokeDasharray="4 3" d="M7 45Q20 38 34 46Q48 38 65 46Q81 38 96 46Q109 38 123 45" />
    <g fill="#fff9dc" stroke="#d8827c" strokeWidth=".8">
      {[20,92].map(x => <g key={x} transform={'translate(' + x + ' 32)'}>
        {[0,72,144,216,288].map(r => <ellipse key={r} cy="-4" rx="3" ry="4" transform={'rotate(' + r + ')'} />)}
        <circle r="2.5" fill="#ffbd41" />
      </g>)}
    </g>
    <circle cx="65" cy="6" r="4" fill="#ffc156" stroke="#8e3d35" />
  </svg>
  if (mode === 'night') return <svg className="chef-lamp" viewBox="0 0 40 70">
    <defs>
      <radialGradient id="chef-glow">
        <stop stopColor="#fffac3" /><stop offset=".7" stopColor="#ffa53a" /><stop offset="1" stopColor="#e94b21" />
      </radialGradient>
    </defs>
    <path d="M12 19Q20 -13 28 19M20 52v13" stroke="#a34921" strokeWidth="3" fill="none" />
    <path d="M10 18H30M10 53H30M16 65H24" stroke="#ffd977" strokeWidth="5" />
    <circle cx="20" cy="35" r="18" fill="url(#chef-glow)" stroke="#b8421e" strokeWidth="1.5" />
    <path d="M14 19Q5 35 14 52M26 19Q35 35 26 52M20 17V53" stroke="#d8522788" strokeWidth="1.3" fill="none" />
  </svg>
  return <span className="chef-rays">✦</span>
}

export function StreetChef({ mode, greeting, onGreet, onDraw, spinning }) {
  const { t } = useLanguage()
  return <div className="street-draw" data-spin={spinning || undefined}>
    <div className="street-chef" aria-hidden="true">
      <ChefProp mode="sun" />
      <ChefProp mode="night" />
      <ChefProp mode="rain" />
      <Picture name="street/chef" />
      <i className="chef-blush" /><i className="draw-knob" />
      <i className="draw-capsule" />
    </div>
    <button className="greet-chef" aria-label={t.和漫漫打招呼} title={t.和漫漫打招呼} onClick={onGreet} />
    <button className="turn-knob" aria-label={t.轉動扭蛋機} title={t.轉動扭蛋機} aria-haspopup="dialog" onClick={onDraw} />
    <button className="peach" aria-haspopup="dialog" onClick={onDraw}>{t['今天吃什麼？']} →</button>
    <span className="friend-note chef-note" role="status">{greeting && t[greetings[mode]]}</span>
  </div>
}

function Tabby() {
  return <svg className="street-kitten" viewBox="0 0 110 100" fill="#fff5dd" stroke="#9e481e"
    strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <defs>
      <linearGradient id="tabby-coat" x2=".15" y2="1">
        <stop stopColor="#ffdd76" /><stop offset=".52" stopColor="#f8a335" /><stop offset="1" stopColor="#d66721" />
      </linearGradient>
    </defs>
    <ellipse cx="55" cy="92" rx="38" ry="5" fill="#7b3a4370" stroke="none" />
    <g className="tabby-tail" fill="none">
      <path d="M80 55Q109 36 94 14Q87 5 82 11" strokeWidth="13" />
      <path d="M80 55Q109 36 94 14Q87 5 82 11" strokeWidth="10" stroke="#ffb039" />
      <path d="M94 36l9 2M94 25l9-2M90 16l6-6" strokeWidth="4" stroke="#c55518" />
      <path d="M84 10l-2 1" stroke="#fff2da" strokeWidth="9" />
    </g>
    <g className="tabby-step back">
      <path d="M46 68L43 84Q35 91 48 91Q52 91 57 68M72 65L66 84Q57 90 71 90L83 70" fill="#e7b882" />
    </g>
    <path d="M28 57Q73 20 89 48Q98 65 82 76Q48 83 32 75Z" />
    <path d="M35 52Q70 24 87 46Q94 56 89 66Q76 59 53 72L33 68Z" fill="url(#tabby-coat)" stroke="none" />
    <path d="M53 43q6 2 8 15q2-12-1-18M65 39q7 4 8 16q3-10 0-17M78 40l7 12-2-10" stroke="none" fill="#bc5018" />
    <g className="tabby-step front">
      <path d="M38 68L29 85Q20 94 34 93Q40 90 46 75M80 63L86 85Q75 94 91 92Q97 91 91 63" />
      <path d="M81 62L85 78L94 76L91 60Z" stroke="none" fill="#e98b27" />
    </g>
    <g className="tabby-head">
      <path d="M15 61Q38 80 53 56" stroke="#ce4934" strokeWidth="6" fill="none" />
      <circle cx="32" cy="71" r="4" fill="#ffe46b" />
      <path d="M9 41L11 20Q12 16 24 29Q35 24 43 29L54 17Q57 16 56 40Q66 63 35 66Q0 66 9 41Z" fill="url(#tabby-coat)" />
      <path d="M14 25l6 7-7 4M52 24l-7 8 8 3" fill="#ffa99b" stroke="none" />
      <path d="M24 30l4 7-1-8M31 28l4 10 2-11M44 29l-5 7 1-7" fill="#b74a1b" stroke="none" />
      <path d="M9 51Q21 54 30 41Q39 54 56 49Q57 64 34 65Q13 65 9 51Z" stroke="none" />
      <path d="M14 51h6m20 0h6" stroke="#ffad8c" strokeWidth="3.6" />
      <path d="M17 45q3-5 6 0M37 45q3-5 6 0M25 54q3 3 5-1q2 3 5 1" stroke="#682f1a" strokeWidth="2.5" fill="none" />
      <path d="M27 49h6l-3 3Z" fill="#e27766" />
      <path d="M16 54L3 52M16 57L4 59M45 54l15-2M45 57l14 2" strokeWidth="1.4" />
    </g>
  </svg>
}

export function StreetCat({ friend, onGuide }) {
  const { t } = useLanguage()
  const [moving, setMoving] = useState(false)
  const greeting = friend === 'chef'
  return <div className={moving ? 'cat-guide moving' : 'cat-guide'} data-visit={friend}
    onTransitionStart={e => { if (e.propertyName === 'left') setMoving(true) }}
    onTransitionCancel={e => { if (e.propertyName === 'left') setMoving(false) }}
    onTransitionEnd={e => { if (e.propertyName === 'left') setMoving(false) }}>
    <button className="pet-cat" aria-label={t['摸摸小貓，請牠帶路']} title={t['摸摸小貓，請牠帶路']} onClick={onGuide}>
      <Tabby />
      <i aria-hidden="true" className="cat-heart">♥</i>
    </button>
    <span className="friend-note cat-note" role="status">{!greeting && t[hints[friend]]}</span>
  </div>
}
