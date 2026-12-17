import React, { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { metroPath } from './metro-lines'
import { stationForPlace, tripsAt } from './metro-trips'
import { StampButton } from './Passport'
import { stampArt } from './passport-data'
import { placePhotos } from './place-photos'
import { Picture, useTravel } from './ui'
import './place-story.css'

// 不同視角的照片在窄幅對照時，優先留下地標主體。
const focus = {
  'taipei-101': '15% 22%', yangmingshan: '30% 66%', xiangshan: '32% 55%',
  'four-four': '29% 30%', miramar: '70% 42%', 'childrens-park': '69% 42%',
  'astronomy-museum': '22% 55%', fugui: '65% 70%', 'dadaocheng-wharf': '70% 65%',
}

const modes = [['art', '童話插畫'], ['compare', '左右對照'], ['photo', '真實照片']]

function Credit({ place }) {
  const photo = placePhotos[place.id]
  return <div className="story-credit">
    <span>攝影・{photo.author}（{photo.year ? photo.year + ' 年' : '年份未註明'}）</span>
    <a href={photo.source} target="_blank" rel="noreferrer">維基共享資源・{photo.title} ↗</a>
    <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license} ↗</a>
    <span>照片縮放轉檔{place.id === 'jiufen' && '・插畫依照片改繪'}</span>
  </div>
}

function StoryViewer({ place, back }) {
  const [mode, setMode] = useState('art')
  const [split, setSplit] = useState(53)
  const [status, setStatus] = useState('idle')
  const dialog = useRef(null)
  const photo = placePhotos[place.id]
  const src = '/photos/' + place.id + '.webp'
  const art = place.id === 'jiufen' ? 'story/jiufen' : place.view || 'journey/' + place.id
  const comparing = mode === 'compare'
  const showPhoto = mode !== 'art' && status === 'ready'
  const label = place.name + '童話插畫'

  function select(next) {
    setMode(next)
    if (next !== 'art' && status !== 'ready') setStatus('loading')
  }

  return <>
    <header className="story-header story-width">
      <div className="story-title">
        <Picture name="story/lanterns" />
        <h1>{place.name}</h1>
        <div>{back}<p>{place.area}</p></div>
      </div>
      <div className="story-modes" role="group" aria-label="景點圖片模式">
        {modes.map(([id, text]) => <button key={id} aria-pressed={mode === id}
          onClick={() => select(id)}>{text}</button>)}
      </div>
    </header>
    <div className="story-view" data-side-by-side={showPhoto && comparing && place.id !== 'jiufen'}
      style={{ '--split': split + '%' }}>
      <Picture name={art} className="story-image" alt={label} aria-hidden={showPhoto && !comparing} fetchPriority="high" />
      {status !== 'idle' && status !== 'error' &&
        <img src={src} className="story-image story-photo" alt={photo.alt} hidden={!showPhoto}
          style={{ objectPosition: focus[place.id], clipPath: comparing && place.id === 'jiufen' ? 'inset(0 0 0 var(--split))' : undefined }}
          onLoad={() => setStatus('ready')} onError={() => setStatus('error')} draggable="false" />}
      {showPhoto && comparing && <>
        <span className="story-tag">童話插畫</span>
        <span className="story-tag right">真實照片</span>
        <input type="range" min="0" max="100" value={split}
          aria-label="拖曳分隔線調整插畫與照片比例" aria-valuetext={'插畫 ' + split + '%，照片 ' + (100 - split) + '%'}
          onChange={e => setSplit(e.target.valueAsNumber)} />
        <div className="story-divider" aria-hidden="true"><span>‹ ›</span></div>
      </>}
      <button className="story-expand" onClick={() => dialog.current.showModal()}>
        <span aria-hidden="true">⤢</span> 看完整{showPhoto ? '照片' : '插畫'}
      </button>
      {mode !== 'art' && status === 'loading' && <p role="status">照片載入中…</p>}
    </div>
    {mode !== 'art' && status === 'error' && <p className="story-error" role="alert">
      照片暫時無法顯示，目前是童話插畫。<button onClick={() => select(mode)}>重新載入</button>
      <a href={photo.source} target="_blank" rel="noreferrer">查看原始照片 ↗</a>
    </p>}
    <dialog className="story-dialog" ref={dialog} aria-label={showPhoto ? photo.alt : label}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <form method="dialog"><button>關閉 ×</button></form>
      {showPhoto ? <>
        <img src={src} alt={photo.alt} />
        <p>{photo.alt}</p>
        <Credit place={place} />
      </> : <Picture name={art} alt={label} />}
    </dialog>
  </>
}

function Notebook({ place, address, directions }) {
  const { favorites, plan, toggle } = useTravel()
  const added = plan.ids.includes(place.id)
  const saved = favorites.ids.includes(place.id)
  const { state } = useLocation()
  const metro = stationForPlace(place.id, state?.metroFrom)
  const transfer = metro && tripsAt(metro).find(trip => trip.id === place.id)
  return <section className="story-notes">
    <h2><Picture name="story/note" />{place.id === 'jiufen' ? '山城散步筆記' : '漫漫旅行筆記'}</h2>
    <p>{place.intro}</p>
    {place.notice && (!place.noticeUntil || Date.now() < Date.parse(place.noticeUntil + 'T23:59:59.999+08:00')) &&
      <p className="story-alert">{place.notice}</p>}
    <ul>
      <li><Picture name="story/pin" /><div>{address}</div></li>
      <li><Picture name="story/watch" />建議停留 {place.duration}</li>
      <li><Picture name="story/bus" /><div>{place.station}
        {metro && <Link className="inline-link" to={metroPath(metro)}>捷運・從{metro.name}{transfer?.mode === '步行' ? '步行' : '出發'} →</Link>}
      </div></li>
    </ul>
    <div className="story-actions">
      <a href={directions} target="_blank" rel="noopener noreferrer" aria-label="Google 地圖導航">Google 地圖 ↗</a>
      <button className="peach" aria-pressed={added} onClick={() => toggle('plan', place)}>
        {added ? '移出行程' : '＋ 加入行程'}
      </button>
      <button aria-label={'收藏' + place.name} aria-pressed={saved} onClick={() => toggle('favorites', place)}>
        <span aria-hidden="true">{saved ? '♥' : '♡'}</span>{saved ? '已收藏' : '收藏'}
      </button>
      {added && <Link className="inline-link" to="/planner">查看行程 →</Link>}
    </div>
  </section>
}

function PassportCard({ place }) {
  return <section className="story-card">
    <h2>旅行護照</h2>
    <div>
      <Picture className="story-stamp" name={place.id === 'jiufen' ? 'story/seal' : stampArt(place)} />
      <Picture name="story/bear" />
    </div>
    <StampButton place={place} />
  </section>
}

function Walk({ place }) {
  const jiufen = place.id === 'jiufen'
  const steps = jiufen ? ['基山街吃芋圓', '豎崎路拍燈籠', '茶樓看山海'] : place.stops
  return <section className="story-walk">
    <h2>{jiufen ? '跟著漫漫逛九份' : '跟著漫漫走一趟'}</h2>
    {jiufen && <Picture name="story/stops" loading="lazy" />}
    <ol>{steps.map((stop, i) => <li key={stop}>
      {!jiufen && <Picture name={['passport/compass', 'camera', 'notebook'][i]} loading="lazy" />}
      <div><span>{i + 1}</span>{stop}</div>
    </li>)}</ol>
  </section>
}

export function PlaceStory({ place, back, address, directions, children }) {
  return <article className="place-story">
    <StoryViewer place={place} back={back} />
    <div className="story-width">
      <div className="story-spread">
        <Notebook place={place} address={address} directions={directions} />
        <PassportCard place={place} />
      </div>
      <Walk place={place} />
      <details className="story-info">
        <summary>開放時間、費用與旅行提醒{React.Children.toArray(children).length > 1 && '・順路美食'}</summary>
        <div>{children}</div>
      </details>
    </div>
    <div className="story-coast">
      <Picture name="story/coast" loading="lazy" />
      <button aria-label="回到頁首" onClick={() => window.scrollTo(0, 0)} />
    </div>
    <Credit place={place} />
  </article>
}
