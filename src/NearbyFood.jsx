import React from 'react'
import { Link } from 'react-router-dom'
import { nextStops } from './nearby'
import { areas, bites, directions } from './i18n/nearby-text'
import { nearbySource } from './i18n/nearby-sources'
import { useLanguage } from './i18n/Language'

export function mapSearchUrl(query) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
}

export function NearbyFoodList({ route }) {
  const locale = useLanguage()
  const { t, lang, translated, nextStopName } = locale
  const { placeId } = nextStops[route.next.id]
  const foodLabel = food => translated(bites[food], food)
  return <>
    <p lang={lang} className="nearby-note">
      {translated(areas[placeId], <>{route.area}{route.note && <><br />{route.note}</>}</>)}
    </p>
    <ul className="nearby-food-list">
      {route.options.map(({ id, name }) => <li key={name}>
        {id
          ? <Link to={'/food/' + id}><strong lang={lang}>{foodLabel(name)}</strong><small lang={lang}>{t.foodDetails} →</small></Link>
          : <a href={mapSearchUrl(route.searchArea + ' ' + name)} target="_blank" rel="noreferrer">
            <strong lang={lang}>{foodLabel(name)}</strong><small lang={lang}>{t.findFood} ↗</small>
          </a>}
      </li>)}
    </ul>
    <Link className="nearby-next" to={'/attractions/' + route.next.id}>
      <span lang={lang}>{t.next}</span>・<span lang={lang}>{nextStopName(route.next)}</span> →
      <small lang={lang}>{translated(directions[placeId], route.next.directions)}</small>
    </Link>
    <details className="nearby-sources">
      <summary lang={lang}>{t.sources}</summary>
      <ul>{route.sources.map(([title, url]) => <li key={url}>
        <a className="inline-link" href={url} target="_blank" rel="noreferrer">{nearbySource(title, locale)} ↗</a>
      </li>)}</ul>
    </details>
  </>
}
