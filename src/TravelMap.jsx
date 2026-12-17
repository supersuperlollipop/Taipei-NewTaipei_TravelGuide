import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { byId, landmarks, places, searchPlaces } from './travel'
import { Favorite, Picture, PlacePicture, useTravel } from './ui'
import { PassportButton, StampButton } from './Passport'
import { WeatherNote } from './Scene'
import RandomTrip from './RandomTrip'
import { WIDTH, HEIGHT, mapPoints, mapPosition, maxZoom, visiblePoints } from './map-points'

const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
const labels = { tamsui: '淡水', 'taipei-101': '臺北101', wulai: '烏來' }

function MapSearch({ onChoose }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(0)
  const field = useRef(null)
  const results = query.trim() ? searchPlaces(places, query) : landmarks
  function choose(place) {
    if (!place) return
    setOpen(false)
    setQuery('')
    setCursor(0)
    onChoose(place)
    field.current.blur()
  }
  useEffect(() => {
    if (open) document.getElementById('result-' + cursor)?.scrollIntoView({ block: 'nearest' })
  }, [open, cursor])
  return <form role="search" className="map-search" onSubmit={e => {
    e.preventDefault()
    if (query.trim() && results.length) choose(results[cursor])
    else { setOpen(true); field.current.focus() }
  }} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <div className="search-bar paper">
      <span className="magnifier" aria-hidden="true" />
      <input ref={field} value={query} placeholder="景點、美食、捷運站" aria-label="搜尋景點、美食或捷運站"
        role="combobox" autoComplete="off" aria-expanded={open} aria-controls="suggestions"
        aria-activedescendant={open && results.length ? 'result-' + cursor : undefined}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={e => { setQuery(e.target.value); setCursor(0); setOpen(true) }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); field.current.blur() }
          if (results.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            setOpen(true)
            setCursor((cursor + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
          }
        }} />
      <button aria-label="搜尋" className="peach" type="submit">→</button>
    </div>
    {open && <div className="suggestions paper" id="suggestions" role="listbox">
      {results.map((p, i) => <button type="button" key={p.id} id={'result-' + i}
        role="option" aria-selected={i === cursor} onClick={() => choose(p)}
        onMouseDown={e => e.preventDefault()} onMouseEnter={() => setCursor(i)}>
        <Picture name={p.position ? p.id : p.view} loading="lazy" />{p.name}<small>{p.area.split('・')[1]}</small>
      </button>)}
      {!results.length && <p role="status">找不到符合的景點，試試「淡水」或「茶園」。</p>}
    </div>}
  </form>
}

function MapDecor() {
  return <div aria-hidden="true" className="decor">
    <Picture name="cloud" className="cloud west" />
    <Picture name="cloud" className="cloud east" />
    <Picture name="cloud" className="cloud north" />
    <Picture name="sailboat" className="boat boat-b" />
    <Picture name="butterfly" className="butterfly" />
    <Picture name="gull" className="gull" />
    <Picture name="steam" className="steam" />
    <Picture name="metro" className="train" />
    <Picture name="photographer" className="tourist" />
    <Picture name="couple" className="walkers" />
    {[0, 1, 2].map(i => <Picture key={i} name="sky-lantern" className={'lantern fly-' + i} />)}
    <Picture name="sparkles" className="glint" />
    <Picture name="petals" className="petals" />
  </div>
}

function Preview({ place, anchor }) {
  return <aside className={'preview paper ' + anchor.side + (place.position ? '' : ' small-preview')} style={anchor.style} aria-live="polite">
    <div className="preview-pic">
      <Link to={'/attractions/' + place.id} aria-label={'查看' + place.name}><PlacePicture place={place} /></Link>
      <StampButton place={place} compact />
    </div>
    <div className="preview-info">
      <div className="preview-title">
        <h2 className={place.name.length > 5 ? 'long' : ''}>{place.name}</h2>
        <Favorite place={place} />
      </div>
      <small><Picture name="location" />{place.area}</small>
      <Link className="peach view-place" to={'/attractions/' + place.id}>查看景點 <span>→</span></Link>
    </div>
  </aside>
}

const initialCamera = { scale: 1, x: 0, y: 0 }
function limitCamera({ scale, x, y }, size) {
  const zoom = clamp(scale, 1, maxZoom)
  const maxX = (zoom - 1) * size.w / 2
  const maxY = (zoom - 1) * size.h / 2
  return { scale: zoom, x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) }
}

function zoomAround(camera, step, size, x = 0, y = 0) {
  const scale = clamp(camera.scale + step, 1, maxZoom)
  const ratio = scale / camera.scale
  return limitCamera({ scale, x: x + (camera.x - x) * ratio, y: y + (camera.y - y) * ratio }, size)
}

function useCamera(viewport, expanded) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [camera, setCamera] = useState(initialCamera)
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map())
  const moved = useRef(false)
  const gesture = useRef(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      setSize({ w, h })
      setCamera(c => limitCamera(c, { w, h }))
    })
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [viewport])

  function focus(place, scale = camera.scale) {
    const [x, y] = mapPosition(place)
    const offset = place.position ? .12 : 0
    setCamera(limitCamera({ scale, x: (.5 - x / WIDTH) * size.w * scale,
      y: ((.5 - y / HEIGHT) * scale + offset) * size.h }, size))
  }
  // 保留正在看的區域。完整地圖也能以游標為中心滾輪縮放。
  useEffect(() => {
    if (!expanded) return
    const el = viewport.current
    function wheel(e) {
      if (e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left - size.w / 2
      const y = e.clientY - rect.top - size.h / 2
      setCamera(c => zoomAround(c, e.deltaY > 0 ? -.5 : .5, size, x, y))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [viewport, expanded, size])

  function zoom(step) {
    setCamera(c => zoomAround(c, step, size))
  }
  function measure() {
    const [a, b = a] = pointers.current.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  function start(e) {
    if (e.button !== 0 || pointers.current.size >= 2) return
    if (!pointers.current.size) moved.current = false
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    gesture.current = { ...measure(), camera }
  }
  function move(e) {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const from = gesture.current
    const to = measure()
    const dx = to.x - from.x
    const dy = to.y - from.y
    if (!moved.current && !from.distance && Math.hypot(dx, dy) < 6) return
    if (!from.distance && from.camera.scale === 1) return
    moved.current = true
    setDragging(true)
    viewport.current.setPointerCapture(e.pointerId)
    const scale = from.distance ? clamp(from.camera.scale * to.distance / from.distance, 1, maxZoom) : from.camera.scale
    const rect = viewport.current.getBoundingClientRect()
    const ratio = scale / from.camera.scale
    const cx = from.x - rect.left - size.w / 2
    const cy = from.y - rect.top - size.h / 2
    setCamera(limitCamera({
      scale, x: cx + (from.camera.x - cx) * ratio + dx,
      y: cy + (from.camera.y - cy) * ratio + dy,
    }, size))
  }
  function end(e) {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size) gesture.current = { ...measure(), camera }
    else setDragging(false)
  }
  return { size, camera, focus, zoom, dragging, handlers: {
    onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end,
    onPointerLeave: end,
    onClickCapture: e => {
      if (moved.current && e.detail) { e.stopPropagation(); moved.current = false }
    },
  } }
}

function previewAnchor(place, camera, size) {
  if (!place || !size.w) return { side: 'above', style: {} }
  const [x, y] = mapPosition(place)
  const px = (x / WIDTH - .5) * size.w * camera.scale + camera.x + size.w / 2
  const py = (y / HEIGHT - .5) * size.h * camera.scale + camera.y + size.h / 2
  const top = !place.position ? py - 37 : py - (place.position[2] / HEIGHT) * size.h * camera.scale * (place.id === 'taipei-101' ? 1.42 : .86)
  const popupWidth = clamp(size.w * .267, 308, 418)
  const left = clamp(px - popupWidth / 2, 14, Math.max(14, size.w - popupWidth - 14))
  const above = top > popupWidth * .44 + 32
  const atRight = place.id === 'jiufen' && camera.scale === 1
  const style = { left, width: popupWidth, '--tip': clamp(px - left, 34, popupWidth - 34) + 'px' }
  if (atRight) return { side: 'above featured', style: { ...style, top: '3.4%' } }
  if (above) style.bottom = size.h - top + 14
  else style.top = Math.min(py + (place.position ? 15 : 48), size.h - popupWidth * .44 - 20)
  return { side: above ? 'above' : 'below', style }
}

export default function TravelMap({ expanded = false }) {
  const [params] = useSearchParams()
  const requested = places.find(p => p.id === params.get('spot'))
  const { scene } = useTravel()
  return <>
    <IllustratedMap key={requested?.id} expanded={expanded} initialPlace={requested || byId.jiufen} scene={scene} />
    <WeatherNote scene={scene} />
  </>
}

function IllustratedMap({ expanded, initialPlace, scene: { mode, wetNight } }) {
  const background = wetNight ? 'night' : mode
  const [selected, setSelected] = useState(initialPlace)
  const viewport = useRef(null)
  const { size, camera, focus, zoom, dragging, handlers } = useCamera(viewport, expanded)
  const [showPreview, setShowPreview] = useState(true)
  const zoomed = camera.scale > 1
  const initialized = useRef(false)
  useEffect(() => {
    if (initialized.current || !size.w) return
    initialized.current = true
    if (!initialPlace.position) focus(initialPlace, 2.5)
  }, [initialPlace, size, focus])
  useEffect(() => {
    if (dragging) setShowPreview(false)
  }, [dragging])
  const markers = visiblePoints(camera.scale, size, showPreview ? selected.id : null)
  const previewOpen = showPreview && !dragging && (Boolean(selected.position) || markers.includes(selected.id))
  function choose(place) {
    setSelected(place)
    setShowPreview(true)
    if (!place.position) focus(place, Math.max(camera.scale, 2.5))
    else if (zoomed) focus(place, 1.5)
  }
  function changeZoom(step) {
    zoom(step)
    setShowPreview(false)
  }
  const [drawing, setDrawing] = useState(false)
  const lastDraw = useRef(null)
  function showResult(place) {
    lastDraw.current = place
    choose(place)
  }

  return <section className={'map-stage' + (expanded ? ' expanded' : '')} data-scene={mode} data-wet-night={wetNight} aria-label="雙北手繪景點地圖"
    onKeyDown={e => { if (e.key === 'Escape') setShowPreview(false) }}>
    <MapSearch onChoose={choose} />
    <div className="viewport" ref={viewport} data-zoomed={zoomed} {...handlers}
      onWheel={e => { if (expanded && !e.ctrlKey) setShowPreview(false) }}
      onClick={() => setShowPreview(false)}>
      <div className={'world' + (dragging ? ' dragging' : '')} style={{
        '--map-scale': camera.scale,
        transform: 'translate(' + camera.x + 'px,' + camera.y + 'px) scale(' + camera.scale + ')',
      }}>
        <Picture name="map-base" className="base" fetchPriority="high" />
        {background !== 'sun' && <Picture key={background} name={'journey/' + background} className="base scene-base" fetchPriority="high" />}
        <MapDecor />
        {landmarks.map(place => {
          const [x, y, w] = place.position
          const active = selected === place && showPreview && !dragging
          return <button key={place.id} className={'landmark ' + place.id} aria-label={place.name}
            aria-pressed={active} style={{ left: x / WIDTH * 100 + '%', top: y / HEIGHT * 100 + '%',
              width: w / WIDTH * 100 + '%', height: w / HEIGHT * 100 + '%' }}
            onClick={e => { e.stopPropagation(); choose(place) }}>
            <Picture name={place.id} className="building" />
            <span className={'placard' + (labels[place.id] ? ' fixed' : '')}>{labels[place.id] || place.name}</span>
          </button>
        })}
        {markers.map(id => {
          const place = byId[id]
          const [x, y] = mapPoints[id]
          return <button key={id} className="little-place" aria-label={place.name}
            data-labelled={size.w > 900 && size.h > 500 && place.name.length <= 7}
            aria-pressed={selected === place && showPreview && !dragging}
            style={{ left: x / WIDTH * 100 + '%', top: y / HEIGHT * 100 + '%' }}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) focus(place) }}
            onClick={e => { e.stopPropagation(); choose(place) }}>
            <Picture name={place.view} />
            <span>{place.name}</span>
          </button>
        })}
      </div>
      {mode === 'rain' && <div className="rainfall" aria-hidden="true" />}
      {mode === 'night' && <div className="fireflies" aria-hidden="true" />}
    </div>
    <div className="manman" aria-hidden="true">
      <Picture name="cloud" />
      <Picture key={mode} name={'journey/man-' + mode} />
    </div>
    {previewOpen ? <Preview place={selected} anchor={previewAnchor(selected, camera, size)} /> :
      <div className="map-hint"><Picture name="wave" />
        <p>{zoomed ? '點選小景點，看看景點介紹。' : '放大地圖，探索更多景點。'}<br />也可以試試「隨機旅行」！</p>
      </div>}
    {expanded && <div className="spot-list" role="group" aria-label="快速選擇景點">
      {landmarks.map(p => <button key={p.id} className="paper" onClick={() => choose(p)}
        aria-pressed={selected === p && showPreview}>{p.name}</button>)}
    </div>}
    <PassportButton />
    <button className="random" aria-haspopup="dialog" onClick={() => setDrawing(true)}>
      <Picture name="wildflowers" className="flowers" />
      <span><Picture name="dice" />隨機旅行</span>
    </button>
    {drawing && <RandomTrip expanded={expanded} previous={lastDraw.current} choose={showResult} close={() => setDrawing(false)} />}
    <Link className="map-mode peach" to={(expanded ? '/' : '/map') + (previewOpen ? '?spot=' + selected.id : '')}>
      <Picture name="map" />{expanded ? '返回首頁' : '展開完整地圖'}
    </Link>
    <div className="zoom paper" role="group" aria-label="地圖縮放">
      <span className="sr-only" role="status">地圖 {Math.round(camera.scale * 100)}%，顯示 {markers.length} 個小景點</span>
      <button aria-label="放大地圖" disabled={camera.scale >= maxZoom} onClick={() => changeZoom(.5)}>＋</button>
      <button aria-label="縮小地圖" disabled={!zoomed} onClick={() => changeZoom(-.5)}>−</button>
    </div>
    {zoomed && <button className="reset paper" onClick={() => changeZoom(-maxZoom)}>重設</button>}
  </section>
}
