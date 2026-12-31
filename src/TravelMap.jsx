import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { byId, landmarks, places, searchPlaces } from './travel'
import { nearbyByPlace } from './nearby'
import { NearbyFoodList } from './NearbyFood'
import { useSceneBlend } from './useSceneBlend'
import { art, Favorite, Picture, PlacePicture, useTravel } from './ui'
import { PassportButton, StampButton } from './Passport'
import { WeatherNote } from './Scene'
import { useLanguage } from './i18n/Language'
import RandomTrip from './RandomTrip'
import { WIDTH, HEIGHT, mapPosition, maxZoom, towerHeight, visiblePoints } from './map-points'

const clamp = (v, low, high) => Math.min(high, Math.max(low, v))

function MapSearch({ onChoose }) {
  const { t, name, district } = useLanguage()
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
      <input ref={field} value={query} placeholder={t.placeholder} aria-label={t.search + ' · ' + t.placeholder}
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
      <button aria-label={t.search} className="peach" type="submit">→</button>
    </div>
    {open && <div className="suggestions paper" id="suggestions" role="listbox">
      {results.map((p, i) => <button type="button" key={p.id} id={'result-' + i}
        role="option" aria-selected={i === cursor} onClick={() => choose(p)}
        onMouseDown={e => e.preventDefault()} onMouseEnter={() => setCursor(i)}>
        <Picture name={p.position ? p.id : p.view} loading="lazy" /><span>{name(p)}</span><small>{district(p)}</small>
      </button>)}
      {!results.length && <p role="status">{t.noResult}</p>}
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

function Preview({ place, anchor, onClose }) {
  const { t, name, area } = useLanguage()
  const nearby = nearbyByPlace[place.id]
  const foodDialog = useRef(null)
  return <aside className={'preview paper ' + anchor.side + (place.position ? '' : ' small-preview')} style={anchor.style} aria-live="polite">
    <div className="preview-pic">
      <Link to={'/attractions/' + place.id} aria-label={t.view + ' · ' + name(place)}><PlacePicture place={place} /></Link>
      <StampButton place={place} compact />
    </div>
    <div className="preview-info">
      <div className="preview-title">
        <h2 className={name(place).length > 5 ? 'long' : ''}>{name(place)}</h2>
        <Favorite place={place} />
      </div>
      <small><Picture name="location" />{area(place)}</small>
      <Link className="peach view-place" to={'/attractions/' + place.id}>{t.view} <span>→</span></Link>
      {nearby && <button className="inline-link preview-nearby" aria-haspopup="dialog"
        onClick={() => foodDialog.current.showModal()}>{t.nearby} ({nearby.options.length})</button>}
    </div>
    <button type="button" className="preview-close paper" aria-label={t.close} onClick={onClose}>×</button>
    {nearby && <dialog ref={foodDialog} className="nearby-food-dialog paper" aria-labelledby="nearby-dialog-title"
      onKeyDown={e => { if (e.key === 'Escape') e.stopPropagation() }}>
      <div className="nearby-dialog-heading">
        <h2 id="nearby-dialog-title">{name(place)} · {t.nearby}</h2>
        <form method="dialog"><button type="submit" className="outline">{t.close}</button></form>
      </div>
      <NearbyFoodList route={nearby} />
    </dialog>}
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

function cameraAt(place, scale, size) {
  const [x, y] = mapPosition(place, scale, size)
  const offset = place.position ? .12 : 0
  return limitCamera({ scale, x: (.5 - x / WIDTH) * size.w * scale,
    y: ((.5 - y / HEIGHT) * scale + offset) * size.h }, size)
}

function useCamera(viewport, expanded, initialPlace) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [camera, setCamera] = useState(initialCamera)
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map())
  const moved = useRef(false)
  const gesture = useRef(null)
  const savedView = useLocation().state?.mapView
  const initialized = useRef(false)
  useEffect(() => {
    let previous
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      if (!w || !h) return
      const ratioX = previous ? w / previous.w : 1
      const ratioY = previous ? h / previous.h : 1
      previous = { w, h }
      setSize({ w, h })
      setCamera(c => limitCamera({ ...c, x: c.x * ratioX, y: c.y * ratioY }, { w, h }))
    })
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [viewport])

  function focus(place, scale = camera.scale) {
    setCamera(cameraAt(place, scale, size))
  }
  useEffect(() => {
    if (initialized.current || !size.w || !size.h) return
    initialized.current = true
    // 首頁與完整地圖高度不同，以畫面比例還原同一個中心點。
    if (savedView) {
      const { scale, x, y } = savedView
      setCamera(limitCamera({ scale, x: x * size.w, y: y * size.h }, size))
    } else if (initialPlace && !initialPlace.position) {
      setCamera(cameraAt(initialPlace, 2.5, size))
    }
  }, [initialPlace, size, savedView])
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
    // 按鈕縮放時為 101 的塔尖與浮起動畫留白。
    // 滾輪與雙指縮放仍以使用者指向的位置為中心。
    setCamera(c => zoomAround(c, step, size, 0, -size.h * .28))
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
  const [x, y] = mapPosition(place, camera.scale, size)
  const px = (x / WIDTH - .5) * size.w * camera.scale + camera.x + size.w / 2
  const py = (y / HEIGHT - .5) * size.h * camera.scale + camera.y + size.h / 2
  const top = !place.position ? py - 37 : py - (place.position[2] / HEIGHT) * size.h * camera.scale * (place.id === 'taipei-101' ? towerHeight : .86)
  const popupWidth = clamp(size.w * .267, 308, 418)
  const left = clamp(px - popupWidth / 2, 14, Math.max(14, size.w - popupWidth - 14))
  const popupHeight = popupWidth * .44 + (nearbyByPlace[place.id] ? 40 : 0)
  const above = top > popupHeight + 32
  const atRight = place.id === 'jiufen' && camera.scale === 1
  const style = { left, width: popupWidth, '--tip': clamp(px - left, 34, popupWidth - 34) + 'px' }
  if (atRight) return { side: 'above featured', style: { ...style, top: '3.4%' } }
  if (above) style.bottom = size.h - top + 14
  else style.top = Math.min(py + (place.position ? 15 : 48), size.h - popupHeight - 20)
  return { side: above ? 'above' : 'below', style }
}

export default function TravelMap({ expanded = false }) {
  const [params] = useSearchParams()
  const requested = places.find(p => p.id === params.get('spot'))
  const { scene } = useTravel()
  return <>
    <IllustratedMap key={requested?.id} expanded={expanded} initialPlace={requested} scene={scene} />
    <WeatherNote scene={scene} />
  </>
}

const mapArt = {
  sun: ['map-base', 'journey/man-sun'],
  sunset: ['journey/sunset', 'journey/man-sunset'],
  night: ['journey/night', 'journey/man-night'],
  rain: ['journey/rain', 'journey/man-rain'],
  wetNight: ['journey/night', 'journey/man-rain'],
}
const preloadMap = () => Object.values(mapArt).flat().map(art)

function IllustratedMap({ expanded, initialPlace, scene }) {
  const { t, sign, name } = useLanguage()
  const requested = scene.wetNight ? 'wetNight' : scene.mode
  const { root, layers, current, pending, select, failed } = useSceneBlend(requested, preloadMap)
  useEffect(() => { select(requested) }, [requested, select])
  const wetNight = current?.mode === 'wetNight'
  const mode = wetNight ? 'rain' : current?.mode
  const [selected, setSelected] = useState(initialPlace)
  const viewport = useRef(null)
  const { size, camera, focus, zoom, dragging, handlers } = useCamera(viewport, expanded, initialPlace)
  const zoomed = camera.scale > 1
  const showMapBanner = !expanded && !zoomed
  const mapView = zoomed ? { scale: camera.scale, x: camera.x / size.w, y: camera.y / size.h } : null
  const modeLabel = expanded ? t.back : t.expand
  useEffect(() => {
    if (dragging) setSelected(null)
  }, [dragging])
  const markers = visiblePoints(camera.scale, size, selected?.id)
  const previewOpen = !!selected && !dragging && (Boolean(selected.position) || markers.includes(selected.id))
  function choose(place) {
    setSelected(place)
    if (!place.position) focus(place, Math.max(camera.scale, 2.5))
    else if (zoomed) focus(place, 1.5)
  }
  function changeZoom(step) {
    zoom(step)
    setSelected(null)
  }
  const [drawing, setDrawing] = useState(false)
  const lastDraw = useRef(null)
  function showResult(place) {
    lastDraw.current = place
    choose(place)
  }

  return <section ref={root} aria-busy={!!pending} className={'map-stage' + (expanded ? ' expanded' : '')} data-scene={mode} data-wet-night={wetNight}
    style={{ '--edge-art': 'url("' + art(mapArt[current?.mode || requested][0]) + '")' }} aria-label={t.map}
    onKeyDown={e => { if (e.key === 'Escape') setSelected(null) }}>
    <MapSearch onChoose={choose} />
    {failed && <button className="map-retry paper" onClick={() => select(requested)}>{t.retry}</button>}
    <div className="viewport" ref={viewport} data-zoomed={zoomed} {...handlers}
      onWheel={e => { if (expanded && !e.ctrlKey) setSelected(null) }}
      onClick={() => setSelected(null)}>
      <div className={'world' + (dragging ? ' dragging' : '')} style={{
        '--map-scale': camera.scale,
        transform: 'translate(' + camera.x + 'px,' + camera.y + 'px) scale(' + camera.scale + ')',
      }}>
        {layers.map(layer => <Picture key={layer.key} name={mapArt[layer.mode][0]} className="base scene-base scene-layer"
          data-sky={layer.mode} data-blend={layer.phase} fetchPriority="high" decoding="async" />)}
        <MapDecor />
        {landmarks.map(place => {
          const [x, y, w] = place.position
          const active = selected === place && previewOpen
          return <button key={place.id} className={'landmark ' + place.id} aria-label={name(place)}
            aria-pressed={active} style={{ left: x / WIDTH * 100 + '%', top: y / HEIGHT * 100 + '%',
              width: w / WIDTH * 100 + '%', height: w / HEIGHT * 100 + '%' }}
            onClick={e => { e.stopPropagation(); choose(place) }}>
            <Picture name={place.id} className="building" />
            <span className="placard">{sign(place)}</span>
          </button>
        })}
        {markers.map(id => {
          const place = byId[id]
          const [x, y] = mapPosition(place, camera.scale, size)
          return <button key={id} className="little-place" aria-label={name(place)}
            data-labelled={size.w > 900 && size.h > 500 && name(place).length <= 7}
            aria-pressed={selected === place && previewOpen}
            style={{ left: x / WIDTH * 100 + '%', top: y / HEIGHT * 100 + '%' }}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) focus(place) }}
            onClick={e => { e.stopPropagation(); choose(place) }}>
            <Picture name={place.view} />
            <span>{name(place)}</span>
          </button>
        })}
      </div>
      {layers.map(layer => layer.phase !== 'wait' &&
        <div className="map-weather" key={layer.key} data-sky={layer.mode} data-blend={layer.phase} aria-hidden="true">
          {layer.mode === 'night' ? <div className="fireflies" /> :
            (layer.mode === 'rain' || layer.mode === 'wetNight') && <div className="rainfall" />}
        </div>)}
    </div>
    <div className="manman" aria-hidden="true">
      <Picture name="cloud" />
      {layers.map(layer => <Picture key={layer.key} name={mapArt[layer.mode][1]}
        data-blend={layer.phase} className="manman-pose" decoding="async" />)}
    </div>
    {previewOpen && <Preview place={selected} anchor={previewAnchor(selected, camera, size)} onClose={() => setSelected(null)} />}
    {expanded && <div className="spot-list" role="group" aria-label={t.quick}>
      {landmarks.map(p => <button key={p.id} className="paper" onClick={() => choose(p)}
        aria-pressed={selected === p && previewOpen}>{name(p)}</button>)}
    </div>}
    <PassportButton />
    <button className="random" aria-haspopup="dialog" onClick={() => setDrawing(true)}>
      <Picture name="wildflowers" className="flowers" />
      <span><Picture name="dice" />{t.random}</span>
    </button>
    {drawing && <RandomTrip expanded={expanded} previous={lastDraw.current} choose={showResult} close={() => setDrawing(false)} />}
    <div className={'map-controls' + (showMapBanner ? ' member-controls' : '')}>
      {zoomed && <button className="reset paper" onClick={() => changeZoom(-maxZoom)}>{t.reset}</button>}
      <Link className="map-mode paper" aria-label={modeLabel} title={modeLabel} state={{ mapView }}
        to={(expanded ? '/' : '/map') + (previewOpen ? '?spot=' + selected.id : '')}>
        {showMapBanner && <span><Picture name="map" />{modeLabel}</span>}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={expanded ? 'M3 8h5V3M16 3v5h5M21 16h-5v5M8 21v-5H3' : 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5'} />
        </svg>
      </Link>
      <div className="zoom paper" role="group" aria-label={t.zoom}>
        <span className="sr-only" role="status">{t.zoom} {Math.round(camera.scale * 100)}% · {t.pins} {markers.length}</span>
        <button aria-label={t.zoomIn} disabled={camera.scale >= maxZoom} onClick={() => changeZoom(.5)}>＋</button>
        <button aria-label={t.zoomOut} disabled={!zoomed} onClick={() => changeZoom(-.5)}>−</button>
      </div>
    </div>
  </section>
}
