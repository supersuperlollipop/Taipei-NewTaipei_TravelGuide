import React, { useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { languages } from './messages'
import { useLanguage } from './Language'
import globe from './globe.svg'

export default function LanguagePicker({ closeNav }) {
  const { lang, t, short, label, selectLanguage } = useLanguage()
  const [open, setOpen] = useState(false)
  const id = useId()
  const box = useRef(null)
  const trigger = useRef(null)
  const location = useLocation()
  useEffect(() => setOpen(false), [location])
  useEffect(() => {
    if (!open) return
    function dismiss(e) {
      // 地圖為選單留白時，等 click 選中地標後再讓地圖復位。
      if (e.type === 'focusin' && !e.target.matches(':focus-visible')) return
      if (!box.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', dismiss, true)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('click', dismiss, true)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current.focus({ preventScroll: true })
  }
  function keys(e) {
    if (open || ['ArrowLeft', 'ArrowRight'].includes(e.key)) e.stopPropagation()
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      return close()
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const buttons = [...box.current.querySelectorAll('[data-code]')]
    if (!buttons.length) {
      closeNav?.()
      setOpen(true)
      requestAnimationFrame(() => box.current?.querySelector('[aria-pressed=true]')?.focus())
      return
    }
    const index = buttons.indexOf(e.target)
    const next = { ArrowDown: (index + 1) % buttons.length,
      ArrowUp: (index <= 0 ? buttons.length : index) - 1, Home: 0, End: buttons.length - 1 }
    buttons[next[e.key]].focus()
  }
  return <div ref={box} className="languages" onKeyDown={keys}>
    <button ref={trigger} type="button" className="language-trigger" aria-expanded={open}
      aria-label={t.language + ' · ' + label} title={t.language} aria-controls={open ? id : undefined}
      onClick={() => { closeNav?.(); setOpen(!open) }}>
      <img alt="" src={globe} /><span>{short}</span>
    </button>
    {open && <div className="language-pop">
      <img className="language-bear" alt="" src={import.meta.env.BASE_URL + 'art/passport/peek.webp'} />
      <div className="language-sheet paper" role="group" id={id} aria-labelledby={id + '-title'}>
        <strong id={id + '-title'}>{t.language}</strong>
        {languages.map(([code, title]) => <button key={code} type="button" lang={code}
          data-code={code} aria-pressed={code === lang} onClick={() => { selectLanguage(code); close() }}>
          {title}{code === lang && <span aria-hidden="true">✓</span>}
        </button>)}
      </div>
    </div>}
  </div>
}
