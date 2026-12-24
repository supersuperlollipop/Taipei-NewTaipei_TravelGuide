import React, { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { lines, metroPath } from './metro-lines'
import { useLanguage } from './i18n/Language'
import { metroLanguage } from './i18n/metro-language'
import { networkStops, outsidePairs, tracks } from './metro-map'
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
  const { lineName, endpoints, m, lang } = metroLanguage(useLanguage())
  const ends = endpoints(line)
  return <Link to={routeURL(line)} className="rail-ticket" aria-label={m('探索這條線') + ' · ' + lineName(line)}>
    <rect x="1210" y="34" width="691" height="204" rx="28" fill="#fff1da" stroke="#e5a366" strokeWidth="2" />
    <g stroke="#ed9355" strokeWidth="1.6" strokeDasharray="7 6" fill="none">
      <rect x="1221" y="45" width="669" height="182" rx="20" />
      <path d="M1765 55V214" />
    </g>
    <image href={art('metro')} x="1228" y="48" width="160" height="160" />
    <text x="1394" y="96" fontSize={['zh-TW', 'ja', 'ko'].includes(lang) ? 33 : 28} fill="#a53f29">{lineName(line)}</text>
    <text x="1394" y="141" fontSize={ends.length > 38 ? 15 : ends.length > 29 ? 17 : 22} fill="#6b3725">{ends}</text>
    <rect x="1394" y="163" width="264" height="48" rx="24" fill="#c84b3b" />
    <text x="1526" y="195" fill="white" fontSize="22" textAnchor="middle">{m('探索這條線')} →</text>
    <circle cx="1826" cy="133" r="45" fill={line.color} />
    <text x="1826" y="147" textAnchor="middle" fontSize="39" fill={['R','BR','G','BL'].includes(line.id) ? 'white' : '#402115'}>{line.id}</text>
  </Link>
}

// 長站名只在圖上斷行。無障礙名稱、搜尋與選站清單使用完整站名。
const breaks = {
  en: { R01: '/', R03: '/', R08: 'Shek ', R10: 'Main ', R13: 'Minquan ', G17: 'Taipei ',
    G18: 'Nanjing ', O10: 'Zhongshan ', O13: 'Taipei ', O19: 'Jen ', BL05: 'Eastern ',
    BL10: 'Longshan ', BL16: 'Zhongxiao ', BL17: 'Sen ', BL18: 'Taipei ', BL23: 'Nangang ',
    BR03: 'Wanfang ', BR04: 'Wanfang ', BR08: 'Technology ', BR12: 'Zhongshan ',
    BR20: 'Dahu ', O50: 'Sanchong ', Y20: 'Taipei ', LB07: 'National ', LB09: 'Ceramics ' },
  ja: { R03: '/', BR08: 'テクノロジー', BR23: 'ソフトウェア', BL17: '国父', G17: '台北' },
  ko: { R03: '/', BL23: '난강 ', BL17: '국부 ', BR08: '테크놀로지 ', G17: '타이베이 ' },
  th: { R01: '/', R03: '/', R08: 'สถาน', R10: 'ไทเป', R09: 'โรงพยาบาล', R13: 'เฉวียน',
    BL05: 'โรงพยาบาล', BL17: 'สถาน', BL18: 'การ', BL23: 'สินค้า', BR08: 'อาคาร',
    BR12: 'โรงเรียน', BR20: 'สวน', G17: 'ไทเป', O10: 'โรงเรียน', O19: 'มหาวิทยาลัย', LB07: 'วิทยาลัย', LB09: 'เก่า' },
  my: { R01: '/', R03: '/', R08: 'ရှိတ် ', R09: 'တက္ကသိုလ်', R10: 'တိုင်ပေ', R13: 'ချွမ်',
    BL05: 'စတန်း', BL10: 'ရှန်း', BL17: 'ဆင် ', BL18: 'တိုင်ပေ',
    BR01: 'တိုင်ပေ ', BR08: 'ပညာ', G08: 'ဝမ်', G17: 'တိုင်ပေ', O10: 'ရှန်း',
    O19: 'ရန်', LB09: 'ထည်' },
}
function splitLabel(code, label, lang) {
  const after = breaks[lang]?.[code]
  if (!after || !label.includes(after)) return [label]
  const at = label.indexOf(after) + after.length
  return [label.slice(0, at).trimEnd(), label.slice(at)]
}

// 路線和車站圓點固定。長譯名交錯排在軌道兩側，避開相鄰的車站。
const myanmarPositions = {
  R03: [1625, 964], R04: [1530, 1032], R08: [795, 958, 'end'],
  R09: [833, 924, 'start'], G08: [1058, 1093], Y09: [984, 1350],
}

function NetworkDiagram({ active, onPreview }) {
  const { m, lineName, endpoints, stopName, lang } = metroLanguage(useLanguage())
  const compact = lang === 'zh-TW' || lang === 'ja'
  return <svg viewBox="20 0 1960 1540" className="rail-diagram" aria-label={m('點路線看沿線，點站名看景點')}>
    {landmarks.map(([name, x, y, size]) =>
      <image key={name} href={art(name)} x={x} y={y} width={size} height={size} />)}
    <RailTicket line={active} />
    <g className="rail-legend">
      {outsidePairs.map(([a, b]) => <line key={a.code} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)}
      {compact && <>
        <text x="374" y="841" textAnchor="middle" fontSize="17">{m('站外轉乘')}</text>
        <text x="464" y="997" fontSize="17">{m('站外轉乘')}</text>
      </>}
      <circle cx="482" cy="1398" r="11" fill="white" stroke="#573b2b" strokeWidth="4" />
      <text x="520" y="1406">{m('轉乘站')}</text>
      <line x1="465" y1="1440" x2="502" y2="1440" />
      <text x="520" y="1448">{m('站外轉乘')}</text>
      <text x="455" y="1503">{m('點選站名，探索附近景點')}</text>
    </g>
    {drawingOrder.map(line => <Link key={line.id} to={routeURL(line)} className="rail-track"
      aria-label={m('探索這條線') + ' · ' + lineName(line)} aria-describedby="rail-tip"
      onMouseEnter={() => onPreview(line)} onFocus={() => onPreview(line)}>
      <title>{lineName(line)} · {endpoints(line)}</title>
      {line.id === 'BL' && <path d="M333 983L468 847" stroke="#fffaf3" strokeWidth="22" />}
      <path d={tracks[line.id]} stroke="transparent" strokeWidth="32" />
      <path d={tracks[line.id]} stroke={line.color} strokeOpacity={line === active ? .18 : 0} strokeWidth="26" />
      <path d={tracks[line.id]} stroke={line.color} strokeWidth={line === active ? 15 : 11} />
    </Link>)}
    <image href={art('metro')} x="532" y="34" width="93" height="93" transform="rotate(23 582 90)" pointerEvents="none" />
    {networkStops.map(point => {
      const { code, stops, x, y, terminal } = point
      const [tx, ty, anchor = 'middle'] = (lang === 'my' && myanmarPositions[code])
        || [point.tx, point.ty, point.anchor]
      const s = stops.find(stop => stop.line === active) || stops[0]
      const transfer = stops.length > 1 || outsidePairs.some(pair => pair.some(stop => stop.code === code))
      const color = transfer ? '#573b2b' : s.line.color
      const label = stopName(s)
      const description = label + ' · ' + stops.map(stop => stop.code + ' ' + lineName(stop.line)).join(' / ')
      const parts = splitLabel(code, label, lang)
      const base = compact ? (terminal ? 26 : transfer ? 24 : 22.5) : (terminal || transfer ? 21 : 19)
      const size = lang === 'my' ? (['R08', 'Y09'].includes(code) ? 15 : 16.5)
        : lang !== 'zh-TW' && ['R08', 'BR08', 'Y09'].includes(code) ? 17 : base
      const spacing = lang === 'my' ? 28 : lang === 'th' || compact ? 26 : 23
      const lift = lang === 'my' && ty <= y - 15 ? 7 : 0
      const start = ty - lift - (parts.length - 1) * spacing * (ty < y - 12 ? 1 : ty > y + 13 ? 0 : .5)
      return <Link key={code} to={metroPath(s)} className="rail-stop" data-code={code} aria-label={description + ' · ' + m('車站附近')}>
        <title>{description}</title>
        <circle cx={x} cy={y} r="19" fill="transparent" />
        <circle className="rail-dot" cx={x} cy={y} r={transfer ? 12 : terminal ? 11 : 8}
          fill="#fffdf7" stroke={color} strokeWidth="4.5" />
        {terminal && <circle cx={x} cy={y} r="5" fill={s.line.color} />}
        <text x={tx} y={start} textAnchor={anchor} fontSize={size} fontWeight={terminal || transfer ? 800 : 600}>
          {parts.map((part, i) => <tspan key={i} x={tx} y={start + i * spacing}>{part}</tspan>)}
        </text>
      </Link>
    })}
  </svg>
}

export default function MetroNetwork({ active, onPreview, memory }) {
  const { m } = metroLanguage(useLanguage())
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
    <div className="rail-viewport" tabIndex={0} ref={viewport} role="region" aria-label={m('捷運全線互動地圖')}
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
      <span id="rail-tip">{m(zoom ? '拖曳看路網，點站名看景點' : '點路線看沿線，點站名看景點')}</span>
      <div role="group" aria-label={m('地圖縮放')}>
        <button type="button" aria-label={m('放大路網')} disabled={zoom === scales.length - 1} onClick={() => step(1)}>＋</button>
        {zoom > 0 && <button type="button" aria-label={m('全圖')} onClick={() => changeZoom(0)}>{m('全圖')}</button>}
        <button type="button" aria-label={m('縮小路網')} disabled={!zoom} onClick={() => step(-1)}>−</button>
      </div>
    </div>
  </div>
}
