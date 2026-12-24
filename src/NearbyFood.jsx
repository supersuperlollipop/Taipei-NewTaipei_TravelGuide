import React from 'react'
import { Link } from 'react-router-dom'

export function mapSearchUrl(query) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
}

export function NearbyFoodList({ route }) {
  return <>
    <p className="nearby-note">{route.area}{route.note && <><br />{route.note}</>}</p>
    <ul className="nearby-food-list">
      {route.options.map(({ id, name }) => <li key={name}>
        {id
          ? <Link to={'/food/' + id}><strong>{name}</strong><small>美食詳情 →</small></Link>
          : <a href={mapSearchUrl(route.searchArea + ' ' + name)} target="_blank" rel="noreferrer">
            <strong>{name}</strong><small>找附近店家 ↗</small>
          </a>}
      </li>)}
    </ul>
    <Link className="nearby-next" to={'/attractions/' + route.next.id}>
      吃完接著玩・{route.next.name} →<small>{route.next.directions}</small>
    </Link>
    <details className="nearby-sources">
      <summary>小吃資料來源</summary>
      <ul>{route.sources.map(([title, url]) => <li key={url}>
        <a className="inline-link" href={url} target="_blank" rel="noreferrer">{title} ↗</a>
      </li>)}</ul>
    </details>
  </>
}
