import React, { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { metroPath } from './metro-lines'
import { stationForPlace, tripsAt } from './metro-trips'
import { StampButton } from './Passport'
import { placePhotos } from './place-photos'
import { storyArt, storyIcons } from './story-art'
import { Picture, useTravel } from './ui'
import { useLanguage } from './i18n/Language'
import { getStory, stationLabel } from './i18n/stories'
import './place-story.css'

function StoryIcon({ name }) {
  const index = storyIcons.indexOf(name)
  if (index === -1) return <Picture name={name} className="story-icon" />
  return <span className="story-icon" aria-hidden="true"
    style={{ backgroundPosition: (index % 5) * 25 + '% ' + Math.floor(index / 5) * 25 + '%' }} />
}

// 相簿裁切時優先留下地標主體，放大後顯示完整照片。
const focus = {
  'taipei-101': '15% 22%', yangmingshan: '30% 66%', xiangshan: '32% 55%',
  'four-four': '29% 30%', miramar: '70% 42%', 'childrens-park': '69% 42%',
  'astronomy-museum': '22% 55%', fugui: '65% 70%', 'dadaocheng-wharf': '70% 65%',
}

export function PhotoCredit({ place }) {
  const { t, original } = useLanguage()
  const photo = placePhotos[place.id]
  return <div className="story-credit">
    <span>{t.photoBy} · {photo.author} ({photo.year ? photo.year + (original ? ' 年' : '') : t.undated})</span>
    <a href={photo.source} target="_blank" rel="noreferrer">{t.commons} · {photo.title} ↗</a>
    <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license} ↗</a>
    <span>{t.converted}{place.id === 'jiufen' && ' · ' + t.adapted}</span>
  </div>
}

function Album({ place, alt }) {
  const { t, name } = useLanguage()
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const dialog = useRef(null)
  const start = useRef(null)
  const dragged = useRef(false)
  const photo = placePhotos[place.id]
  const src = import.meta.env.BASE_URL + 'photos/' + place.id + '.webp'
  const art = place.id === 'jiufen' ? 'story/jiufen' : place.view || 'journey/' + place.id
  const label = name(place) + ' · ' + t.art
  const caption = index ? t.photo : t.art

  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return
    dragged.current = false
    start.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function end(event) {
    if (!event.isPrimary || start.current === null) return
    const dx = event.clientX - start.current
    start.current = null
    dragged.current = Math.abs(dx) > 10
    if (Math.abs(dx) > 32) setIndex(i => 1 - i)
  }
  function retry() {
    setStatus('loading')
    setAttempt(attempt + 1)
  }

  return <section className="story-album" aria-label={name(place) + ' · ' + t.album}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        setIndex(i => 1 - i)
      }
    }}>
    <div className="album-frame">
      <button className="album-track" aria-label={index ? t.openArt : t.viewPhoto}
        onPointerDown={begin} onPointerUp={end} onPointerCancel={() => { start.current = null }}
        onClick={e => { if (!e.detail || !dragged.current) setIndex(1 - index) }}>
        <span style={{ transform: 'translateX(-' + index * 100 + '%)' }}>
          <Picture name={art} alt={label} aria-hidden={index === 1} fetchPriority="high" />
          <img key={attempt} src={src} alt={alt} draggable="false" aria-hidden={index === 0}
            style={{ objectPosition: focus[place.id] }} onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
        </span>
      </button>
      {index === 1 && status !== 'ready' && <div className="album-error" role="status">
        {status === 'loading' ? t.loadingPhoto : <>
          {t.failedPhoto}
          <button className="inline-link" onClick={retry}>{t.reload}</button>
          <a className="inline-link" href={photo.source} target="_blank" rel="noreferrer">{t.originalPhoto} ↗</a>
        </>}
      </div>}
      <button className="album-arrow prev" aria-label={t.previousImage} onClick={() => setIndex(1 - index)}>‹</button>
      <button className="album-arrow next" aria-label={t.nextImage} onClick={() => setIndex(1 - index)}>›</button>
      {(!index || status === 'ready') && <button className="album-expand" aria-label={t.enlarge + ' · ' + caption}
        onClick={() => dialog.current.showModal()}>⤢</button>}
    </div>
    <div className="album-tabs" role="group" aria-label={t.changeImage}>
      {[t.art, t.photo].map((name, i) => <button key={i} aria-pressed={index === i}
        onClick={() => setIndex(i)}>{name}</button>)}
    </div>
    <dialog className="story-dialog" ref={dialog} aria-label={index ? alt : label}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <form method="dialog"><button>{t.close} ×</button></form>
      {index ? <><img src={src} alt={alt} /><p>{alt}</p></>
        : <Picture name={art} alt={label} />}
      {(index || place.id === 'jiufen') && <PhotoCredit place={place} />}
    </dialog>
  </section>
}

function Notebook({ place, story, address, directions, title }) {
  const { t, name, area, duration, lang } = useLanguage()
  const { favorites, plan, toggle } = useTravel()
  const added = plan.ids.includes(place.id)
  const saved = favorites.ids.includes(place.id)
  const { state } = useLocation()
  const metro = stationForPlace(place.id, state?.metroFrom)
  const transfer = metro && tripsAt(metro).find(trip => trip.id === place.id)
  const from = transfer?.mode === '步行' ? t.walkFrom : t.leaveFrom
  return <section className="story-notes">
    <header className="story-header">
      <div><h1><span>{name(place)}</span></h1><StoryIcon name={title} /></div>
      <p>{area(place)} · {t[place.type]}</p>
    </header>
    <p>{story.intro}</p>
    {place.notice && (!place.noticeUntil || Date.now() < Date.parse(place.noticeUntil + 'T23:59:59.999+08:00')) &&
      <p className="story-alert">{story.notice}</p>}
    <ul>
      <li><Picture name="story/pin" /><div className="story-location">{address}
        <a href={directions} target="_blank" rel="noopener noreferrer" aria-label={t.navigate}>{t.maps} ↗</a>
      </div></li>
      <li><Picture name="story/watch" />{t.stay} {duration(place)}</li>
      <li><Picture name="story/bus" /><div className="story-location">{story.station}
        {metro && <Link className="inline-link" to={metroPath(metro)}>
          {lang === 'zh-TW' ? '捷運' : 'MRT'} · {from.replace('#', stationLabel(metro, lang)).replace(/([駅역])\1/g, '$1')} →
        </Link>}
      </div></li>
    </ul>
    <div className="story-actions">
      <button className="peach" aria-pressed={added} onClick={() => toggle('plan', place)}>
        {added ? t.dropPlan : t.addPlan}
      </button>
      <button aria-label={t.heart + ' · ' + name(place)} aria-pressed={saved} onClick={() => toggle('favorites', place)}>
        <span aria-hidden="true">{saved ? '♥' : '♡'}</span>{saved ? t.hearted : t.heart}
      </button>
      <StampButton place={place} compact />
    </div>
    {added && <Link className="inline-link story-plan" to="/planner">{t.viewPlan} →</Link>}
  </section>
}

function Walk({ steps, icons }) {
  const { t } = useLanguage()
  return <section className="story-walk">
    <h2><Picture name="story/note" /><span>{t.walk}</span></h2>
    <ol>{steps.map((stop, i) => <li key={stop}>
      <StoryIcon name={icons[i]} />
      <div><span>{i + 1}</span>{stop}</div>
    </li>)}</ol>
  </section>
}

function StoryInfo({ place, story, food }) {
  const { t } = useLanguage()
  const [active, setActive] = useState(null)
  const sections = [
    ['visit', <dl className="guide-facts">
      <div><dt>{t.hours}</dt><dd>{story.hours}</dd></div>
      <div><dt>{t.fee}</dt><dd>{story.fee}</dd></div>
    </dl>],
    ['tips', <p>{story.tip}</p>],
    ['bites', food],
    ['credits', <PhotoCredit place={place} />],
  ].filter(([, content]) => content)
  return <section className="story-info" aria-label={t.travelInfo}>
    <div className="info-links">
      {sections.map(([name], i) => <button key={name} aria-expanded={active === name}
        aria-controls={'story-panel-' + i} onClick={() => setActive(active === name ? null : name)}>
        {t[name]}
      </button>)}
    </div>
    {sections.map(([name, content], i) => <div key={name} id={'story-panel-' + i} className="info-panel"
      hidden={active !== name} role="region" aria-label={t[name]}>{content}</div>)}
  </section>
}

export function PlaceStory({ place, back, address, directions, food }) {
  const { lang } = useLanguage()
  const story = getStory(place, lang)
  const { stops, title, bear } = storyArt(place)
  return <article className="place-story">
    <div className="story-page">
      {back}
      <div className="story-spread">
        <Album place={place} alt={story.alt} />
        <Notebook place={place} story={story} address={address} directions={directions} title={title} />
      </div>
      <Walk steps={story.stops} icons={stops} />
      <StoryInfo place={place} story={story} food={food} />
    </div>
    <div className="story-shore" aria-hidden="true"><StoryIcon name={bear} /></div>
  </article>
}
