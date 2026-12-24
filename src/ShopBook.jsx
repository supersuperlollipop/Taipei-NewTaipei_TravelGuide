import React, { useRef, useState } from 'react'
import LanguagePicker from './i18n/LanguagePicker'
import { directions as nextDirections } from './i18n/nearby-text'
import { shopSources } from './i18n/shop-sources'
import { Link } from 'react-router-dom'
import { art, Picture, PlacePicture } from './ui'
import { FoodPicture, FoodHeart, FoodCheck, savedScene } from './FoodStreet'
import { streetScenes } from './food-explore'
import { metroPath } from './metro-lines'
import { byId } from './travel'
import { nearbyByPlace } from './nearby'
import './shop-book.css'
import { MealArt, MealDialog, MiniBill, Signature, useMealPlan } from './MealBook'

function Outside({ href, children, ...props }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
}

const original = photo => 'https://commons.wikimedia.org/?curid=' + photo.id

function Album({ food, locale }) {
  const { t, term } = locale
  const dialog = useRef(null)
  const touch = useRef(null)
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState([])
  const { name } = food
  const photos = food.photos.filter(p => !failed.includes(p.id))
  const groups = [
    ['門市實景', photos.filter(p => !p.kind)],
    ['料理實拍', photos.filter(p => p.kind === 'dish')],
    ['手繪插畫', [null]],
  ].filter(([, entries]) => entries.length)
  const photo = photos[index]
  const group = groups.find(([, entries]) => entries.includes(photo || null))[1]
  const story = food.photoStory || (failed.length > 0 && original({ id: failed[0] }))
  const turn = step => setIndex(i => (i + step + photos.length + 1) % (photos.length + 1))
  const pick = p => setIndex(p ? photos.indexOf(p) : photos.length)
  const label = photo ? term(photo.caption) + '・' + photo.year : t.料理手繪示意
  const image = photo
    ? <img key={photo.id} draggable="false" src={import.meta.env.BASE_URL + 'shop-photos/' + photo.id + '.webp'} alt={name + '・' + label}
        onError={() => { setIndex(0); setFailed(list => [...list, photo.id]) }} />
    : <FoodPicture food={food} />
  const arrows = photos.length > 0 && <>
    <button className="shop-prev" aria-label={t.previousImage} onClick={() => turn(-1)}>‹</button>
    <button className="shop-next" aria-label={t.nextImage} onClick={() => turn(1)}>›</button>
  </>
  const gestures = {
    onMouseDown(e) {
      if (e.button === 0 && e.target.closest('.shop-enlarge')) touch.current = { clientX: e.clientX, clientY: e.clientY }
    },
    onClickCapture(e) {
      if (!touch.current || !e.detail) return
      const dx = e.clientX - touch.current.clientX
      if (Math.abs(dx) > 42) {
        e.stopPropagation()
        turn(dx < 0 ? 1 : -1)
      }
      touch.current = null
    },
    onTouchStart(e) { touch.current = e.touches.length === 1 ? e.touches[0] : null },
    onTouchEnd(e) {
      if (!touch.current) return
      const dx = e.changedTouches[0].clientX - touch.current.clientX
      const dy = e.changedTouches[0].clientY - touch.current.clientY
      if (Math.abs(dx) > Math.max(42, Math.abs(dy))) turn(dx < 0 ? 1 : -1)
      touch.current = null
    },
    onKeyDown(e) {
      if (e.key === 'ArrowRight') turn(1)
      if (e.key === 'ArrowLeft') turn(-1)
    },
  }
  return <section className="shop-album" aria-label={name + ' · ' + t.album}>
    {groups.length > 1 && <div className="album-tabs">{groups.map(([title, entries]) =>
      <button key={title} aria-pressed={entries === group} onClick={() => pick(entries[0])}>{t[title]}</button>
    )}</div>}
    <div className="shop-frame" {...gestures}>
      <button className="shop-enlarge" aria-label={t.enlarge + ' · ' + label} onClick={() => dialog.current.showModal()}>
        {image}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="M15 15L22 22M10 6V14M6 10H14" />
        </svg>
      </button>
      {arrows}
    </div>
    <div className="shop-caption">
      {group.length > 1 && <div className="shop-dots">{group.map(item =>
        <button key={item?.id || 'art'} aria-label={term(item?.caption) || t.料理手繪示意}
          aria-pressed={photo === item} onClick={() => pick(item)} />)}</div>}
      <span aria-live="polite">{label}</span>
      {group.length > 1 && <span>{group.indexOf(photo) + 1} / {group.length}</span>}
      {story && <Outside href={story} className="inline-link">{t.看店家實拍} ↗</Outside>}
    </div>
    <dialog className="shop-zoom" ref={dialog} aria-label={name + ' · ' + t.enlarge} {...gestures}>
      <LanguagePicker />
      <button className="shop-dismiss" aria-label={t.close} onClick={() => dialog.current.close()}>×</button>
      {image}{arrows}
      <p aria-live="polite">{label} {photo && <Outside href={original(photo)}>{t.originalPhoto} ↗</Outside>}</p>
    </dialog>
  </section>
}

function Visit({ food, directions, map, meal }) {
  const { stop, walk } = food
  const { t } = meal.locale
  return <section className="shop-leaf shop-visit" aria-label={t.到店資訊}>
    <div className="shop-intro">
      {food.placeId ? <Picture name={food.placeId} /> : <span className="shop-sign">{food.dist}</span>}
      <div><small>{food.area} · {food.type}</small><p>{food.intro}</p></div>
    </div>
    <dl>
      <div><dt><Picture name="clock" />{t.營業時間}</dt><dd>{food.hours}</dd></div>
      <div><dt><Picture name="location" />{t.店家地址}</dt>
        <dd><Outside href={map}>
          {!meal.locale.original && <span lang="en">{food.roman}<br /></span>}
          <span lang="zh-TW">{food.address}</span> ↗
        </Outside></dd></div>
      <div><dt><Picture name="metro" />{t.捷運交通}</dt>
        <dd><Link to={metroPath(stop)}><b style={{ backgroundColor: stop.line.color }}>{stop.code}</b>
          {food.stopLabel} ›</Link><br />{food.lineName}{walk && '・' + walk}</dd></div>
    </dl>
    <MiniBill meal={meal} />
    <div className="shop-controls">
      <FoodHeart food={food} showLabel /><FoodCheck food={food} />
      <Outside href={directions} aria-label={t.navigate + ' · ' + food.name}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 10L22 2 14 22 11 13Z" /></svg>
        {t.navigate}
      </Outside>
    </div>
  </section>
}

function ShopSources({ food, locale }) {
  const { t, term, translated } = locale
  const links = [[food.sourceName, food.source], ...(food.extraSources || [])]
  if (food.photoStory && !links.some(([, url]) => url === food.photoStory)) {
    links.push([t.看店家實拍, food.photoStory])
  }
  return <details className="shop-sources">
    <summary>{t.資料來源}{food.photos.length > 0 && ' · ' + t.照片授權} · {food.checkedOn.replaceAll('-', '/')}</summary>
    <p>{t.shopTerms}</p>
    {links.map(([title, url]) => <Outside key={url} href={url}>{translated(shopSources[title], title)} ↗</Outside>)}
    {food.photos.length > 0 && <>
      <p>{t.photoTerms}</p>
      {food.photos.map(photo => <p key={photo.id}>
        <Outside href={original(photo)}>{term(photo.caption)} ({photo.year})</Outside>
        {photo.author} · <Outside href={photo.terms}>{photo.license}</Outside>
      </p>)}
    </>}
  </details>
}

export function ShopBook({ food: source, map, directions, back }) {
  const meal = useMealPlan(source)
  const { food, locale } = meal
  const { t, name, nextStopName, translated } = locale
  const place = byId[food.placeId]
  const next = nearbyByPlace[food.placeId]?.next
  const [sky] = useState(savedScene)
  return <article className="shop-scene" style={{ '--street-view': 'url(' + art('street/' + streetScenes[sky][0]) + ')' }}>
    <div className="shop-volume">
      <header className="shop-heading">
        <div className="shop-return">{back}<MealArt tile={2} /></div>
        <h1 data-long={food.name.length > 10}>{food.name}</h1>
        <LanguagePicker />
        <Link to="/food" aria-label={t.回童話美食街}>×</Link>
      </header>
      <div className="shop-binding">
        <div className="shop-leaf shop-left">
          <Album food={food} locale={locale} />
          <Signature meal={meal} />
        </div>
        <Visit meal={meal} food={food} directions={directions} map={map} />
      </div>
      {meal.screen !== null && <MealDialog meal={meal} />}
      <aside className="shop-more paper">
        {food.manualReview && <p>{food.manualReview}</p>}
        {food.tip && <p>{food.tip}</p>}
        {food.rank && <p>{t.漫漫私房榜} · {t.foodRank.replace('#', food.rank)} · {food.reason}</p>}
        {next && <Link className="shop-pair" to={'/attractions/' + next.id}>
          <Picture name="map" /><span>{t.吃完接著玩} · {nextStopName(next)} ›<small>{translated(nextDirections[food.placeId], next.directions)}</small></span></Link>}
        {place && <Link className="shop-pair" to={'/attractions/' + place.id}>
          <PlacePicture place={place} /><span>{t.附近景點} · {name(place)} ›</span></Link>}
        <ShopSources food={food} locale={locale} />
      </aside>
    </div>
  </article>
}
