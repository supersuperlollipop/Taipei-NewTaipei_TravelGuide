import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { landmarks } from './travel'
import { Picture } from './ui'
import { useLanguage } from './i18n/Language'
import LanguagePicker from './i18n/LanguagePicker'
import './draw.css'

function draw(previous) {
  const options = landmarks.filter(place => place !== previous)
  return options[Math.floor(Math.random() * options.length)]
}

function ShakingBear() {
  return <div className="lucky-bear" aria-hidden="true">
    <Picture name="journey/bear" />
    <div className="lucky-arms">
      <span className="bamboo">★</span>
      <Picture name="journey/tube" />
    </div>
    <Picture name="passport/stars" className="lucky-stars" />
  </div>
}

export default function RandomTrip({ expanded, previous, choose, close }) {
  const { t, name, area, original, lang } = useLanguage()
  const dialog = useRef(null)
  const [place, setPlace] = useState(() => draw(previous))
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [rolling, setRolling] = useState(!reduced)
  const [headerVisible] = useState(() => !expanded && window.scrollY === 0)

  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  useEffect(() => {
    if (!rolling) return
    const timeout = setTimeout(() => setRolling(false), 1250)
    return () => clearTimeout(timeout)
  }, [rolling])

  function again() {
    if (rolling) return
    setPlace(draw(place))
    setRolling(!reduced)
  }

  function dismiss() {
    if (!rolling) choose(place)
    close()
  }

  return <dialog lang={lang} ref={dialog} aria-label={t.random} onCancel={dismiss}
    onKeyDown={event => event.stopPropagation()}
    onClick={event => { if (event.target === dialog.current) dismiss() }}
    className={'passport-dialog draw-dialog' + (headerVisible ? ' with-header' : '')}>
    <div className={'draw-panel' + (rolling ? ' rolling' : '')}>
      <button className="passport-close" aria-label={t.close} onClick={dismiss}>
        <Picture name="passport/close" />
      </button>
      <LanguagePicker />
      {original ? <Picture name="journey/title" alt={t.random} className="draw-sign" />
        : <h2 className="draw-sign"><Picture name="dice" />{t.random}<Picture name="blossom" /></h2>}
      <Picture name="petals" className="draw-petals" />
      <div className="draw-clouds" aria-hidden="true">
        {[0, 1, 2].map(i => <Picture key={i} name="cloud" />)}
      </div>
      <ShakingBear />
      <div className="trip-ticket" key={place.id}>
        <Picture className="ticket-view" name={place.view || 'journey/' + place.id} />
        <h2><Picture name="blossom" />{name(place)}<Picture name="blossom" /></h2>
        <p>{area(place)}</p>
      </div>
      <div className="draw-status" role="status">{rolling ? t.drawing : t.result + ' · ' + name(place)}</div>
      <div className="passport-actions">
        <button className="paper" aria-disabled={rolling} onClick={again}>
          <Picture name="dice" />{t.again}
        </button>
        {rolling ? <button className="peach" disabled>{t.view} →</button>
          : <Link className="peach" to={'/attractions/' + place.id}>{t.view} →</Link>}
      </div>
    </div>
  </dialog>
}
