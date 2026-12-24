import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from './i18n/Language'
import { memberLanguage } from './i18n/member-language'
import { policyLinks, privacyCopy, termsCopy } from './i18n/site-copy'

export default function SiteInfo({ privacy = false }) {
  const locale = useLanguage()
  const m = memberLanguage(locale)
  const copy = privacy ? privacyCopy : termsCopy
  function translate([original, ...translations]) {
    return locale.translated(translations, original)
  }
  function paragraph(text) {
    return text.split(/(\{google\}|\{issues\})/).map(part => {
      if (!part.startsWith('{')) return part
      const { href, labels } = policyLinks[part.slice(1, -1)]
      return <a key={part} href={href} target="_blank" rel="noreferrer">{translate(labels)}</a>
    })
  }
  return <article className="site-info paper">
    <h1>{m(privacy ? '隱私權政策' : '使用條款')}</h1>
    {copy.map(([Tag, ...row]) => <Tag key={row[0]}>{paragraph(translate(row))}</Tag>)}
    <div>
      <Link to="/">{m('雙北漫遊首頁')}</Link>
      <Link to="/login">{m('旅行護照登記處')}</Link>
      <Link to={privacy ? '/terms' : '/privacy'}>{m(privacy ? '使用條款' : '隱私權政策')}</Link>
    </div>
  </article>
}
