import React, { useEffect, useRef, useState } from 'react'
import { places, byId } from '../travel'
import { Picture } from '../ui'
import { useLanguage } from './Language'
import { catalogs } from './catalog'

const tools = [
  ['multiSearch', 'binoculars'], ['cards'],
  ['order'], ['phrases', 'notebook'],
]
const phrases = {
  order: ['menuPlease', 'onePlease', 'takeout', 'bill'],
  phrases: ['hello', 'nearestMrt', 'price', 'thankYou'],
}

function ToolIcon({ id, icon }) {
  if (icon) return <Picture name={icon} loading="lazy" />
  return <svg viewBox="0 0 68 60" aria-hidden="true" fill="#fff1d1" stroke="#88441f" strokeWidth="1.8" strokeLinejoin="round">
    {id === 'cards' ? <>
      <g transform="rotate(-12 24 32)">
        <rect x="5" y="14" width="35" height="39" rx="4" fill="#ffd794" />
        <rect x="5" y="11" width="35" height="39" rx="4" />
        <text x="11" y="39" fill="#904520" stroke="none" fontSize="23">A</text>
      </g>
      <g transform="rotate(10 43 24)">
        <rect x="28" y="8" width="34" height="39" rx="4" fill="#ef915e" />
        <rect x="28" y="5" width="34" height="39" rx="4" />
        <path d="m43 12 3 5m-12 2h22m-6 0q-4 14-16 17m5-17q5 12 16 16" stroke="#d5533a" strokeWidth="3" fill="none" />
      </g>
    </> : <>
      <path d="M5 30v12c0 17 58 17 58 0V30Z" fill="#e6984c" />
      <path d="M6 38q25 15 56 0M17 43v8m20-5v8m18-12v7" fill="none" stroke="#b5652e" />
      <ellipse cx="34" cy="30" rx="29" ry="13" fill="#ffce80" />
      <ellipse cx="34" cy="30" rx="25" ry="10" fill="#ac6231" />
      {[0, 1, 2].map(i => <g key={i} transform={'translate(' + [10, 33, 22][i] + ' ' + [14, 13, 20][i] + ')'}>
        <path d="M10 2Q4-1 5 5C-13 25 33 25 19 7L16 5Q18-2 10 2Z" />
        <path d="m5 5 11 0m-8 1q-5 4-4 9m6-8-1 9m4-10 4 7" fill="none" stroke="#de9555" />
      </g>)}
    </>}
  </svg>
}

function TravelCard({ tool, close }) {
  const { t, lang, name, original } = useLanguage()
  const [id, setId] = useState(places[0].id)
  const [unavailable, setUnavailable] = useState(false)
  const dialog = useRef(null)
  const speaking = useRef(null)
  const chinese = catalogs['zh-TW'].t
  // 只朗讀固定中文短句，裝置沒有中文語音時仍可直接出示小卡。
  function speak(text) {
    const engine = window.speechSynthesis
    if (!engine || !window.SpeechSynthesisUtterance) return setUnavailable(true)
    const voices = engine.getVoices()
    const voice = voices.find(v => /^zh[-_]TW/i.test(v.lang)) ||
      voices.find(v => /^(zh[-_](CN|Hans|Hant)|cmn)/i.test(v.lang))
    if (voices.length && !voice) return setUnavailable(true)
    const line = new SpeechSynthesisUtterance(text)
    if (speaking.current) engine.cancel()
    line.lang = voice?.lang || 'zh-TW'
    if (voice) line.voice = voice
    line.rate = .88
    line.onerror = e => {
      if (line === speaking.current && !['interrupted', 'canceled'].includes(e.error)) setUnavailable(true)
    }
    line.onend = () => { if (line === speaking.current) speaking.current = null }
    speaking.current = line
    engine.speak(line)
  }
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => {
      el.close()
      if (speaking.current) window.speechSynthesis?.cancel()
    }
  }, [])
  const lines = tool === 'cards' ? ['destination'] : phrases[tool]
  return <dialog className="travel-card paper" ref={dialog} onCancel={close} aria-labelledby="travel-card-title"
    onClick={e => { if (e.target === dialog.current) close() }}>
    <div>
      <button className="member-close" onClick={close} aria-label={t.close}>×</button>
      <h2 id="travel-card-title">{t[tool]}</h2>
      {tool === 'cards' && <select value={id} aria-label={t.quick} onChange={e => setId(e.target.value)}>
        {places.map(place => <option key={place.id} value={place.id}>{name(place)}</option>)}
      </select>}
      {lines.map(key => <div className="phrase" key={key}>
        <p lang={original ? 'en' : lang}>{original ? catalogs.en.t[key] : t[key]}</p>
        <strong lang="zh-TW">{chinese[key]}</strong>
        {tool === 'cards' && <div lang="zh-TW"><b>{byId[id].name}</b><br />{byId[id].address}</div>}
        {!unavailable && <button className="inline-link" onClick={() => speak(tool === 'cards'
          ? '我想去' + byId[id].name + '，謝謝。' : chinese[key])}>▶ {t.listen}</button>}
      </div>)}
      {unavailable && <p role="status">{t.noVoice}</p>}
    </div>
  </dialog>
}

export default function TravelTools() {
  const { t } = useLanguage()
  const [tool, setTool] = useState(null)
  function open(id) {
    if (id !== 'multiSearch') return setTool(id)
    const search = document.querySelector('.map-search input')
    search.scrollIntoView({ block: 'center' })
    search.focus({ preventScroll: true })
  }
  return <>
    <div className="language-tools">
      {tools.map(([id, icon]) => <button key={id} onClick={() => open(id)}
        aria-haspopup={id === 'multiSearch' ? undefined : 'dialog'}>
        <ToolIcon id={id} icon={icon} /><span>{t[id]}</span>
      </button>)}
    </div>
    {tool && <TravelCard tool={tool} close={() => setTool(null)} />}
  </>
}
