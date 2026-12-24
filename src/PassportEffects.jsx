import React, { useEffect, useState } from 'react'
import { useLanguage } from './i18n/Language'
import { Picture } from './ui'

// 固定光點的位置，拖回原頁時星光也能沿原路退回。
function Sparkles({ className }) {
  return <span className={'passport-sparks ' + className} aria-hidden="true">
    <i /><i /><i /><i /><i /><i /><i /><i />
  </span>
}

function Wave({ captain }) {
  const pose = captain ? 'passport/captain' : 'wave'
  return <span className={'book-bye' + (captain ? ' captain' : '')} aria-hidden="true">
    <Picture name={pose} className="wave-body" />
    <Picture name={pose} className="wave-paw" />
    <span className="wave-lines" />
  </span>
}

export function PassportEffects({ cover, captain, fresh, turning }) {
  const { t } = useLanguage()
  const [greeting, setGreeting] = useState(false)
  useEffect(() => {
    if (!greeting) return
    if (cover || turning || fresh) {
      setGreeting(false)
      return
    }
    const timer = setTimeout(() => setGreeting(false), 920)
    return () => clearTimeout(timer)
  }, [greeting, cover, turning, fresh])

  const pose = fresh ? 'stamp' : greeting ? 'hello' : undefined
  const portrait = captain ? 'passport/captain' : 'passport/peek'
  return <>
    <div className="book-ribbon" aria-hidden="true"><span /></div>
    {cover && <Sparkles className="cover-dust" />}
    {cover === 'opening' && <span className="book-peek"><Picture name={portrait} /></span>}
    {cover === 'closing' && <Wave captain={captain} />}
    {(turning || pose) && <Sparkles className="ribbon-dust" />}
    <button type="button" className={'book-bear' + (captain ? ' captain' : '')}
      aria-label={t.和漫漫打招呼} title={t.和漫漫打招呼} data-pose={pose} disabled={!!(cover || turning || fresh)}
      onClick={() => setGreeting(true)}>
      <span className="bear-head">
        <Picture name={portrait} />
        <span className="bear-eyes"><i /><i /></span>
      </span>
      {!captain && <span className="bear-paws" />}
      {pose && <Sparkles className="bear-dust" />}
      {fresh && !captain && <Picture className="stamp-cheer" name="passport/cheer" />}
    </button>
  </>
}

export function PrizeCompanion({ captain }) {
  return <span className="prize-companion" aria-hidden="true">
    <Picture name={captain ? 'passport/captain' : 'passport/cheer'} />
    <Picture name="passport/trophy" className="tiny-trophy" />
    <Sparkles className="prize-dust" />
  </span>
}
