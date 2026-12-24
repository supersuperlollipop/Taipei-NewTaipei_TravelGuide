import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { art, Picture, PlacePicture } from './ui'
import { FoodPicture, FoodHeart, FoodCheck, savedScene } from './FoodStreet'
import { streetScenes } from './food-explore'
import { metroPath } from './metro-lines'
import { byId } from './travel'
import './shop-book.css'

function Outside({ href, children, ...props }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
}

const original = photo => 'https://commons.wikimedia.org/?curid=' + photo.id

function Album({ food }) {
  const dialog = useRef(null)
  const touch = useRef(null)
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState([])
  const { photos, name } = food
  const photo = photos[index]
  const visible = photo && !failed.includes(photo.id)
  const story = food.photoStory || (photo && !visible && original(photo))
  const turn = step => setIndex(i => (i + step + photos.length + 1) % (photos.length + 1))
  const label = visible ? photo.caption + '・' + photo.year : '料理手繪示意'
  const image = visible
    ? <img key={photo.id} src={'/shop-photos/' + photo.id + '.webp'} alt={name + '・' + label}
        onError={() => setFailed(list => [...list, photo.id])} />
    : <FoodPicture food={food} />
  const arrows = photos.length > 0 && <>
    <button className="shop-prev" aria-label="上一張" onClick={() => turn(-1)}>‹</button>
    <button className="shop-next" aria-label="下一張" onClick={() => turn(1)}>›</button>
  </>
  const gestures = {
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
  return <section className="shop-album" aria-label={name + '相簿'}>
    <div className="shop-frame" {...gestures}>
      <button className="shop-enlarge" aria-label={'放大' + label} onClick={() => dialog.current.showModal()}>
        {image}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="M15 15L22 22M10 6V14M6 10H14" />
        </svg>
      </button>
      {arrows}
    </div>
    <div className="shop-caption">
      {photos.length > 0 && <div className="shop-dots">{[...photos, null].map((item, i) =>
        <button key={item?.id || 'art'} aria-label={item?.caption || '料理手繪示意'}
          aria-pressed={index === i} onClick={() => setIndex(i)} />)}</div>}
      <span aria-live="polite">{label}</span>
      {story && <Outside href={story} className="inline-link">看店家實拍 ↗</Outside>}
    </div>
    <dialog className="shop-zoom" ref={dialog} aria-label={name + '大圖'} {...gestures}>
      <button className="shop-dismiss" aria-label="關閉大圖" onClick={() => dialog.current.close()}>×</button>
      {image}{arrows}
      <p aria-live="polite">{label} {visible && <Outside href={original(photo)}>原圖 ↗</Outside>}</p>
    </dialog>
  </section>
}

function Signature({ food }) {
  return <section className="shop-signature">
    <h2>招牌料理</h2>
    {food.signaturePlate ? <>
      <Picture name="street/signatures" />
      <div className="shop-plate">{food.signaturePlate.map(([dish, price]) =>
        <p key={dish}>{dish}<strong>約 {price} 元</strong></p>)}</div>
      <small>料理示意・內用另加一成服務費</small>
    </> : <>
      <h3>{food.dish}</h3>
      <strong>{food.price}</strong>
      {(food.manualReview || food.tip) && <p>{food.order}</p>}
    </>}
  </section>
}

function Visit({ food, directions, map }) {
  const { stop, walk } = food
  return <section className="shop-leaf shop-visit" aria-label="到店資訊">
    <div className="shop-intro">
      {food.placeId ? <Picture name={food.placeId} /> : <span className="shop-sign">{food.area.split('・')[1]}</span>}
      <div><small>{food.area}・{food.type}</small><p>{food.intro}</p></div>
    </div>
    <dl>
      <div><dt><Picture name="clock" />營業時間</dt><dd>{food.hours}</dd></div>
      <div><dt><Picture name="location" />店家地址</dt>
        <dd><Outside href={map}>{food.address} ↗</Outside></dd></div>
      <div><dt><Picture name="metro" />捷運交通</dt>
        <dd><Link to={metroPath(stop)}><b style={{ backgroundColor: stop.line.color }}>{stop.code}</b>
          {food.stopLabel} ›</Link><br />{stop.line.name}{walk && '・' + walk}</dd></div>
    </dl>
    <div className="shop-note"><span><Picture name="street/chef" /></span>
      <p>{food.manualReview || food.tip || food.order}</p>
    </div>
    <div className="shop-controls">
      <FoodHeart food={food} showLabel /><FoodCheck food={food} />
      <Outside href={directions} aria-label={'用 Google Maps 導航到' + food.name}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 10L22 2 14 22 11 13Z" /></svg>
        Google Maps 導航
      </Outside>
    </div>
  </section>
}

function ShopSources({ food }) {
  const links = [[food.sourceName, food.source], ...(food.extraSources || [])]
  if (food.photoStory && !links.some(([, url]) => url === food.photoStory)) {
    links.push(['店家實拍與圖文', food.photoStory])
  }
  return <details className="shop-sources">
    <summary>資料來源{food.photos.length > 0 && '與照片授權'}・{food.checkedOn.replaceAll('-', '/')}</summary>
    <p>依公開資料整理。價格以新臺幣計，營業時間、供應及售價以門市當日公告為準。</p>
    {links.map(([title, url]) => <Outside key={url} href={url}>{title} ↗</Outside>)}
    {food.photos.length > 0 && <>
      <p>實拍取自 Wikimedia Commons，縮放並轉為 WebP，拍攝時的陳設與價格可能與現況不同。</p>
      {food.photos.map(photo => <p key={photo.id}>
        <Outside href={original(photo)}>{photo.caption}（{photo.year}）</Outside>
        {photo.author} · <Outside href={photo.terms}>{photo.license}</Outside>
      </p>)}
    </>}
  </details>
}

export function ShopBook({ food, map, directions, back }) {
  const place = byId[food.placeId]
  const [sky] = useState(savedScene)
  return <article className="shop-scene" style={{ '--street-view': 'url(' + art('street/' + streetScenes[sky][0]) + ')' }}>
    <div className="shop-volume">
      <header className="shop-heading">
        {back}
        <h1 data-long={food.name.length > 10}>{food.name}</h1>
        <Link to="/food" aria-label="關閉詳情，回到童話美食街">×</Link>
      </header>
      <div className="shop-binding">
        <div className="shop-leaf shop-left">
          <Album food={food} />
          <Signature food={food} />
        </div>
        <Visit food={food} directions={directions} map={map} />
      </div>
      <aside className="shop-more paper">
        {food.rank && <p>漫漫私房榜第 {food.rank} 名・{food.reason}</p>}
        {food.manualReview && food.tip && <p>{food.tip}</p>}
        {place && <Link className="shop-pair" to={'/attractions/' + place.id}>
          <PlacePicture place={place} /><span>吃完接著玩・{place.name} ›</span></Link>}
        <ShopSources food={food} />
      </aside>
    </div>
  </article>
}
