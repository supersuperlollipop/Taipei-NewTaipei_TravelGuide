import React from 'react'
import { Link } from 'react-router-dom'
import { byId, places } from './travel'
import { Favorite, Picture, PlacePicture, useTravel } from './ui'
import { useLanguage } from './i18n/Language'
import { foodLanguage } from './i18n/food-language'
import { getStory } from './i18n/stories'

const detail = place => '/attractions/' + place.id

export function Empty({ children }) {
  const { t } = useLanguage()
  return <div className="empty">
    <Picture name="puzzled" />
    <p>{children}</p>
    <Link className="peach" to="/attractions">{t.browsePlaces} →</Link>
  </div>
}

export function Planner() {
  const { lang, t, name } = useLanguage()
  const { plan, save, toggle } = useTravel()
  const available = places.filter(place => !plan.ids.includes(place.id))
  function move(i, offset) {
    const next = [...plan.ids]
    const [id] = next.splice(i, 1)
    next.splice(i + offset, 0, id)
    save('plan', next, 'orderUpdated')
  }
  return <section className="wrap page collection planner">
    <h1 className="heading">{t.planner}</h1>
    <p className="note">{t.planNote}</p>
    {available.length > 0 && <select aria-label={t.addPlace} value="" onChange={e => toggle('plan', byId[e.target.value])}>
      <option disabled value="">＋ {t.addPlace}</option>
      {available.map(p => <option key={p.id} value={p.id}>{name(p)}</option>)}
    </select>}
    {!plan.ids.length && <Empty>{t.emptyPlan}</Empty>}
    <ol>{plan.ids.map((id, i) => {
      const place = byId[id]
      const title = name(place)
      const { stops } = getStory(place, lang)
      return <li key={id} className="paper">
        <Link to={detail(place)} state={{ fromCollection: 'planner' }}>
          <Picture name={place.position ? id : place.view} loading="lazy" />
          <div>
            <h2>{i + 1}. {title}</h2>
            <small>{stops.map((stop, index) => <span key={index}>
              {index > 0 && <span aria-hidden="true">→ </span>}{stop}
            </span>)}</small>
          </div>
        </Link>
        <div className="order">
          <button aria-label={t.moveUp + ' · ' + title} title={t.moveUp} disabled={!i} onClick={() => move(i, -1)}>↑</button>
          <button aria-label={t.moveDown + ' · ' + title} title={t.moveDown} disabled={i === plan.ids.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button aria-label={t.removePlace + ' · ' + title} onClick={() => toggle('plan', place)}>{t.removePlace}</button>
        </div>
      </li>
    })}</ol>
  </section>
}

function FavoritePlaces({ list }) {
  const { t, name, lang, area, duration } = useLanguage()
  return <div className="grid guide-grid">
    {list.map(place => <article key={place.id} className="postcard paper guide-card">
      <Link to={detail(place)} state={{ fromCollection: 'favorites' }}>
        <PlacePicture place={place} loading="lazy" />
        <small>{area(place)}</small>
        <h2>{name(place)}</h2>
        <p>{getStory(place, lang).intro}</p>
      </Link>
      <Favorite place={place} />
      <div className="guide-card-tags">
        <span>{t[place.type]}</span><span>{duration(place)}</span>
      </div>
    </article>)}
  </div>
}

export function Favorites() {
  const { favorites, savedFood } = useTravel()
  const { t, lang, count } = foodLanguage(useLanguage())
  const shops = savedFood.ids.length
  return <section className="wrap page collection favorites">
    <h1 className="heading">{t.favorites}</h1>
    <p className="note"><Link className="peach" to="/food?view=saved">
      {t.美食收藏} <span>{lang === 'en' ? shops : count(shops)}</span> →
    </Link></p>
    {favorites.ids.length ? <><p className="note">{t.favoritesNote}</p>
      <FavoritePlaces list={favorites.ids.map(id => byId[id])} /></> : <Empty>{t.emptyFavorites}</Empty>}
  </section>
}
