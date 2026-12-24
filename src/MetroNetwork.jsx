import React, { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { lines, metroPath } from './metro-lines'
import { lineEnds, networkStops, outsidePairs, tracks } from './metro-map'
import { art } from './ui'
import './metro-network.css'

const landmarks = [
  ['tamsui', 57, 11, 161], ['beitou', 966, 194, 172], ['taipei-101', 1490, 1018, 172],
  ['maokong', 1735, 1340, 158], ['memorial-hall', 663, 1030, 124],
]
// 先畫環狀線，再畫越過它的板南線，讓兩線交叉處留出空隙。
const drawingOrder = Object.keys(tracks).map(id => lines.find(line => line.id === id))
const scales = [1, 1.5, 2, 3, 4, 5]
const routeURL = line => '/metro?line=' + line.id

function RailTicket({ line }) {
  return <Link to={routeURL(line)} className="rail-ticket" aria-label={'探索' + line.name}>
    <rect x="1285" y="34" width="616" height="204" rx="28" fill="#fff1da" stroke="#e5a366" strokeWidth="2" />
    <g stroke="#ed9355" strokeWidth="1.6" strokeDasharray="7 6" fill="none">
      <rect x="1296" y="45" width="594" height="182" rx="20" />
      <path d="M1765 55V214" />
    </g>
    <image href={art('metro')} x="1300" y="46" width="172" height="172" />
    <text x="1482" y="98" fontSize="33" fill="#a53f29">{line.name}</text>
    <text x="1482" y="145" fontSize="23" fill="#6b3725">{lineEnds(line)}</text>
    <rect x="1482" y="167" width="239" height="48" rx="24" fill="#c84b3b" />
    <text x="1602" y="200" fill="white" fontSize="23" textAnchor="middle">探索這條線 →</text>
    <circle cx="1826" cy="133" r="45" fill={line.color} />
    <text x="1826" y="147" textAnchor="middle" fontSize="39" fill={['R','BR','G','BL'].includes(line.id) ? 'white' : '#402115'}>{line.id}</text>
  </Link>
}

function NetworkDiagram({ active, onPreview }) {
  return <svg viewBox="20 0 1960 1540" className="rail-diagram" aria-label="雙北捷運路網，點路線進入沿線探索，點站名查看景點">
    {landmarks.map(([name, x, y, size]) =>
      <image key={name} href={art(name)} x={x} y={y} width={size} height={size} />)}
    <RailTicket line={active} />
    <g className="rail-legend">
      {outsidePairs.map(([a, b]) => <line key={a.code} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)}
      <text x="374" y="841" textAnchor="middle" fontSize="18">站外轉乘</text>
      <text x="464" y="997" fontSize="18">站外轉乘</text>
      <circle cx="508" cy="1430" r="11" fill="white" stroke="#573b2b" strokeWidth="4" />
      <text x="533" y="1438">轉乘站</text>
      <line x1="630" y1="1430" x2="680" y2="1430" />
      <text x="697" y="1438">站外轉乘</text>
      <text x="466" y="1492">點選站名，探索附近景點</text>
    </g>
    {drawingOrder.map(line => <Link key={line.id} to={routeURL(line)} className="rail-track"
      aria-label={'進入' + line.name} aria-describedby="rail-tip"
      onMouseEnter={() => onPreview(line)} onFocus={() => onPreview(line)}>
      <title>{line.name}　{lineEnds(line)}</title>
      {line.id === 'BL' && <path d="M333 983L468 847" stroke="#fffaf3" strokeWidth="22" />}
      <path d={tracks[line.id]} stroke="transparent" strokeWidth="32" />
      <path d={tracks[line.id]} stroke={line.color} strokeOpacity={line === active ? .18 : 0} strokeWidth="26" />
      <path d={tracks[line.id]} stroke={line.color} strokeWidth={line === active ? 15 : 11} />
    </Link>)}
    <image href={art('metro')} x="532" y="34" width="93" height="93" transform="rotate(23 582 90)" pointerEvents="none" />
    {networkStops.map(({ code, stops, x, y, tx, ty, anchor, terminal }) => {
      const s = stops.find(stop => stop.line === active) || stops[0]
      const transfer = stops.length > 1 || outsidePairs.some(pair => pair.some(stop => stop.code === code))
      const color = transfer ? '#573b2b' : s.line.color
      const description = s.name + '・' + stops.map(stop => stop.code + ' ' + stop.line.name).join('、')
      return <Link key={code} to={metroPath(s)} className="rail-stop" data-code={code} aria-label={description + '，查看景點'}>
        <title>{description}</title>
        <circle cx={x} cy={y} r="19" fill="transparent" />
        <circle className="rail-dot" cx={x} cy={y} r={transfer ? 12 : terminal ? 11 : 8}
          fill="#fffdf7" stroke={color} strokeWidth="4.5" />
        {terminal && <circle cx={x} cy={y} r="5" fill={s.line.color} />}
        <text x={tx} y={ty} textAnchor={anchor} fontSize={terminal ? 26 : transfer ? 24 : 22.5}
          fontWeight={terminal || transfer ? 800 : 600}>{s.name}</text>
      </Link>
    })}
  </svg>
}

export default function MetroNetwork({ active, onPreview, memory }) {
  const viewport = useRef(null)
  const drag = useRef(null)
  const [zoom, setZoom] = useState(memory.current.zoom)
  function step(direction) {
    // 小螢幕第一次直接放大到站名可讀的比例。
    const first = Math.max(1, scales.findIndex(scale => scale * viewport.current.clientWidth >= 1220))
    const next = direction > 0 && !zoom ? first : zoom + direction
    changeZoom(direction < 0 && next < first ? 0 : next)
  }
  function changeZoom(index) {
    const box = viewport.current
    const ratio = scales[index] / scales[zoom]
    const rect = box.getBoundingClientRect()
    const centerY = (Math.max(0, -rect.top) + Math.min(rect.height, innerHeight - rect.top)) / 2
    memory.current = {
      ...memory.current,
      zoom: index,
      left: (box.scrollLeft + box.clientWidth / 2) * ratio - box.clientWidth / 2,
      top: (box.scrollTop + centerY) * ratio - centerY,
    }
    setZoom(index)
  }
  useLayoutEffect(() => {
    viewport.current.scrollTo(memory.current.left, memory.current.top)
  }, [zoom, memory])
  function move(event) {
    const start = drag.current
    if (!start || !event.buttons) return
    const box = viewport.current
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.moved && Math.hypot(dx, dy) < 5) return
    start.moved = true
    box.setPointerCapture(event.pointerId)
    box.scrollTo(start.left - dx, start.top - dy)
  }
  return <div className="rail-network">
    <div className="rail-viewport" tabIndex={0} ref={viewport} role="region" aria-label="捷運全線互動地圖"
      data-zoomed={zoom > 0}
      onScroll={e => {
        memory.current.left = e.currentTarget.scrollLeft
        memory.current.top = e.currentTarget.scrollTop
      }}
      onPointerDown={e => {
        drag.current = null
        if (zoom && e.pointerType === 'mouse' && e.button === 0) {
          drag.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop }
        }
      }}
      onDragStart={e => e.preventDefault()} onPointerMove={move}
      onClickCapture={e => { if (e.detail && drag.current?.moved) e.preventDefault() }}>
      <div style={{ width: scales[zoom] * 100 + '%' }}>
        <NetworkDiagram active={active} onPreview={onPreview} />
      </div>
    </div>
    <div className="rail-tools">
      <span id="rail-tip">{zoom ? '拖曳看路網，點站名看景點' : '點路線看沿線，點站名看景點'}</span>
      <div role="group" aria-label="地圖縮放">
        <button type="button" aria-label="放大路網" disabled={zoom === scales.length - 1} onClick={() => step(1)}>＋</button>
        {zoom > 0 && <button type="button" aria-label="恢復全圖" onClick={() => changeZoom(0)}>全圖</button>}
        <button type="button" aria-label="縮小路網" disabled={!zoom} onClick={() => step(-1)}>−</button>
      </div>
    </div>
  </div>
}
