import React, { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { metroPath } from './metro-lines'
import { stationForPlace, tripsAt } from './metro-trips'
import { StampButton } from './Passport'
import { placePhotos } from './place-photos'
import { storyArt, storyIcons } from './story-art'
import { Picture, useTravel } from './ui'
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
  const photo = placePhotos[place.id]
  return <div className="story-credit">
    <span>攝影・{photo.author}（{photo.year ? photo.year + ' 年' : '年份未註明'}）</span>
    <a href={photo.source} target="_blank" rel="noreferrer">維基共享資源・{photo.title} ↗</a>
    <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license} ↗</a>
    <span>照片縮放轉檔{place.id === 'jiufen' && '・插畫依照片改繪'}</span>
  </div>
}

function Album({ place }) {
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const dialog = useRef(null)
  const start = useRef(null)
  const dragged = useRef(false)
  const photo = placePhotos[place.id]
  const src = import.meta.env.BASE_URL + 'photos/' + place.id + '.webp'
  const art = place.id === 'jiufen' ? 'story/jiufen' : place.view || 'journey/' + place.id
  const label = place.name + '童話插畫'
  const caption = index ? '真實照片' : '童話插畫'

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

  return <section className="story-album" aria-label={place.name + '相簿'}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        setIndex(i => 1 - i)
      }
    }}>
    <div className="album-frame">
      <button className="album-track" aria-label={index ? '切回童話插畫' : '查看真實照片'}
        onPointerDown={begin} onPointerUp={end} onPointerCancel={() => { start.current = null }}
        onClick={e => { if (!e.detail || !dragged.current) setIndex(1 - index) }}>
        <span style={{ transform: 'translateX(-' + index * 100 + '%)' }}>
          <Picture name={art} alt={label} aria-hidden={index === 1} fetchPriority="high" />
          <img key={attempt} src={src} alt={photo.alt} draggable="false" aria-hidden={index === 0}
            style={{ objectPosition: focus[place.id] }} onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
        </span>
      </button>
      {index === 1 && status !== 'ready' && <div className="album-error" role="status">
        {status === 'loading' ? '照片載入中…' : <>
          照片暫時無法顯示
          <button className="inline-link" onClick={retry}>重新載入</button>
          <a className="inline-link" href={photo.source} target="_blank" rel="noreferrer">查看原始照片 ↗</a>
        </>}
      </div>}
      <button className="album-arrow prev" aria-label="上一張" onClick={() => setIndex(1 - index)}>‹</button>
      <button className="album-arrow next" aria-label="下一張" onClick={() => setIndex(1 - index)}>›</button>
      {(!index || status === 'ready') && <button className="album-expand" aria-label={'放大' + caption}
        onClick={() => dialog.current.showModal()}>⤢</button>}
    </div>
    <div className="album-tabs" role="group" aria-label="切換圖片">
      {['童話插畫', '真實照片'].map((name, i) => <button key={name} aria-pressed={index === i}
        onClick={() => setIndex(i)}>{name}</button>)}
    </div>
    <dialog className="story-dialog" ref={dialog} aria-label={index ? photo.alt : label}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <form method="dialog"><button>關閉 ×</button></form>
      {index ? <><img src={src} alt={photo.alt} /><p>{photo.alt}</p></>
        : <Picture name={art} alt={label} />}
      {(index || place.id === 'jiufen') && <PhotoCredit place={place} />}
    </dialog>
  </section>
}

function Notebook({ place, address, directions, title }) {
  const { favorites, plan, toggle } = useTravel()
  const added = plan.ids.includes(place.id)
  const saved = favorites.ids.includes(place.id)
  const { state } = useLocation()
  const metro = stationForPlace(place.id, state?.metroFrom)
  const transfer = metro && tripsAt(metro).find(trip => trip.id === place.id)
  return <section className="story-notes">
    <header className="story-header">
      <div><h1><span>{place.name}</span></h1><StoryIcon name={title} /></div>
      <p>{place.area}・{place.type}</p>
    </header>
    <p>{place.intro}</p>
    {place.notice && (!place.noticeUntil || Date.now() < Date.parse(place.noticeUntil + 'T23:59:59.999+08:00')) &&
      <p className="story-alert">{place.notice}</p>}
    <ul>
      <li><Picture name="story/pin" /><div className="story-location">{address}
        <a href={directions} target="_blank" rel="noopener noreferrer" aria-label="Google 地圖導航">Google 地圖 ↗</a>
      </div></li>
      <li><Picture name="story/watch" />建議停留 {place.duration}</li>
      <li><Picture name="story/bus" /><div className="story-location">{place.station}
        {metro && <Link className="inline-link" to={metroPath(metro)}>捷運・從{metro.name}{transfer?.mode === '步行' ? '步行' : '出發'} →</Link>}
      </div></li>
    </ul>
    <div className="story-actions">
      <button className="peach" aria-pressed={added} onClick={() => toggle('plan', place)}>
        {added ? '移出行程' : '＋ 加入行程'}
      </button>
      <button aria-label={'收藏' + place.name} aria-pressed={saved} onClick={() => toggle('favorites', place)}>
        <span aria-hidden="true">{saved ? '♥' : '♡'}</span>{saved ? '已收藏' : '收藏'}
      </button>
      <StampButton place={place} compact />
    </div>
    {added && <Link className="inline-link story-plan" to="/planner">查看行程 →</Link>}
  </section>
}

function Walk({ place, icons }) {
  const jiufen = place.id === 'jiufen'
  const steps = jiufen ? ['基山街吃芋圓', '豎崎路拍燈籠', '茶樓看山海'] : place.stops
  return <section className="story-walk">
    <h2><Picture name="story/note" /><span>散步路線</span></h2>
    <ol>{steps.map((stop, i) => <li key={stop}>
      <StoryIcon name={icons[i]} />
      <div><span>{i + 1}</span>{stop}</div>
    </li>)}</ol>
  </section>
}

function StoryInfo({ place, food, hours }) {
  const [active, setActive] = useState(null)
  const sections = [
    ['開放時間與費用', hours],
    ['旅行提醒', <p>{place.tip}</p>],
    ['順路美食', food],
    ['影像來源', <PhotoCredit place={place} />],
  ].filter(([, content]) => content)
  return <section className="story-info" aria-label="旅行資訊">
    <div className="info-links">
      {sections.map(([name], i) => <button key={name} aria-expanded={active === name}
        aria-controls={'story-panel-' + i} onClick={() => setActive(active === name ? null : name)}>
        {name}
      </button>)}
    </div>
    {sections.map(([name, content], i) => <div key={name} id={'story-panel-' + i} className="info-panel"
      hidden={active !== name} role="region" aria-label={name}>{content}</div>)}
  </section>
}

export function PlaceStory({ place, back, address, directions, hours, food }) {
  const { stops, title, bear } = storyArt(place)
  return <article className="place-story">
    <div className="story-page">
      {back}
      <div className="story-spread">
        <Album place={place} />
        <Notebook place={place} address={address} directions={directions} title={title} />
      </div>
      <Walk place={place} icons={stops} />
      <StoryInfo place={place} hours={hours} food={food} />
    </div>
    <div className="story-shore" aria-hidden="true"><StoryIcon name={bear} /></div>
  </article>
}
