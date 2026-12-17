import React, { useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { lines, allStations, transfersAt } from './metro-lines'
import { tripsAt, isNearby } from './metro-trips'
import { byId, matchesSearch } from './travel'
import { Picture, Favorite } from './ui'
import './metro.css'
import MetroNetwork from './MetroNetwork'

const defaults = { BR: 'BR01', R: 'R03', G: 'G01', O: 'O07', BL: 'BL10', LB: 'LB09', Y: 'Y08', 'R-3': 'R22A', 'G-3': 'G03A' }
const stationName = s => s.name.endsWith('站') ? s.name : s.name + '站'
const lineStyle = line => ({ '--line-color': line.color })
const destination = trip => trip.id ? byId[trip.id].name : trip.title

function Badge({ line }) {
  return <span className={'line-badge line-' + line.id} style={lineStyle(line)}>{line.id}</span>
}

function StationSearch({ onPick }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(0)
  const input = useRef(null)
  const term = query.trim()
  const results = term ? allStations.flatMap(s => {
    const fields = [stationName(s), s.code, s.line.name]
    const match = tripsAt(s).find(t => matchesSearch([...fields, destination(t)], term))
    if (!match) return []
    const stationMatch = matchesSearch(fields.slice(0, 2), term)
    const rank = stationMatch ? 0 : matchesSearch([s.line.name], term) ? 3 : isNearby(match) ? 1 : 2
    return [{ s, hint: rank === 0 || rank === 3 ? s.line.name : destination(match), rank }]
  }).sort((a, b) => a.rank - b.rank) : []
  const active = open && Boolean(term)
  function pick(s) {
    setQuery('')
    setOpen(false)
    input.current.focus()
    onPick(s)
  }
  return <form className="station-search" role="search" onSubmit={e => {
    e.preventDefault()
    if (results[cursor]) pick(results[cursor].s)
  }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <Picture name="binoculars" />
    <input type="search" ref={input} role="combobox" value={query} placeholder="輸入站名、站號或景點"
      aria-label="搜尋站名、站號或景點" aria-expanded={active} aria-controls="station-options"
      aria-activedescendant={active && results.length ? 'metro-result-' + cursor : undefined}
      autoComplete="off" onFocus={() => setOpen(true)}
      onChange={e => { setQuery(e.target.value); setCursor(0); setOpen(true) }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape') { setOpen(false); setQuery('') }
        if (results.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault()
          const next = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
          setCursor(next)
          document.getElementById('metro-result-' + next)?.scrollIntoView({ block: 'nearest' })
        }
      }} />
    {active && <div className="station-options paper" id="station-options" role="listbox">
      {results.map(({ s, hint }, i) => <button key={s.line.id + s.code} type="button" role="option"
        tabIndex={-1} id={'metro-result-' + i} aria-selected={i === cursor}
        onMouseDown={e => e.preventDefault()} onClick={() => pick(s)}>
        <Badge line={s.line} /><span>{s.code} {stationName(s)}<small>{hint}</small></span>
      </button>)}
      {!results.length && <p role="status">找不到這一站，試試「淡水」或「故宮」。</p>}
    </div>}
  </form>
}

function StationList({ stations, selected, onPick }) {
  const list = useRef(null)
  const current = useRef(null)
  useLayoutEffect(() => {
    function reveal() {
      const node = list.current
      const button = current.current
      node.scrollTop = button.offsetTop - (node.clientHeight - button.offsetHeight) / 2
      node.scrollLeft = button.offsetLeft - (node.clientWidth - button.offsetWidth) / 2
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [selected])
  return <div className="station-book paper">
    <div className="station-index">
      <strong>{selected.line.name}</strong>
      <span>{stations.length} 站</span>
      <select aria-label="快速選站" value={selected.code} onChange={e => onPick(stations.find(s => s.code === e.target.value))}>
        {stations.map(s => <option key={s.code} value={s.code}>{s.code} {stationName(s)}</option>)}
      </select>
    </div>
    <div className="station-track" ref={list} role="group" aria-label={selected.line.name + '車站'}>
      {stations.map(s => <React.Fragment key={s.code}>
        {s.code === 'O50' && <span className="metro-fork">從大橋頭分岔・往蘆洲</span>}
        <button className="metro-station" ref={selected === s ? current : null}
          aria-pressed={selected === s} onClick={() => onPick(s)} type="button">
          <span className="station-dot" />
          <span className="station-code">{s.code}</span>
          <span>{stationName(s)}</span>
          <small aria-label={tripsAt(s).length + ' 個去處'}>{tripsAt(s).length}</small>
        </button>
      </React.Fragment>)}
    </div>
  </div>
}

function TripCard({ trip, station }) {
  if (!trip.id) {
    const icon = /夜市|市場|商圈|地下街|商場|裕隆城/.test(trip.title) ? 'pudding'
      : /公園|山|步道|綠地|河濱/.test(trip.title) ? 'golden-tree' : 'camera'
    const query = trip.mode === '站內' ? stationName(station) : trip.mapName || trip.title
    return <article className="metro-local paper">
      <Picture name={icon} />
      <div><small>{trip.mode}・順路走走</small><h4>{trip.title}</h4>
        <p>{trip.route}</p>
        <a className="inline-link" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query + ' 台灣')}
          target="_blank" rel="noopener noreferrer">{trip.mode === '站內' || query.includes('捷運') ? '查看車站位置' : '在 Google 地圖查看'} ↗</a>
      </div>
    </article>
  }
  const place = byId[trip.id]
  return <article className="postcard paper metro-trip">
    <Link to={'/attractions/' + place.id} state={{ metroFrom: { line: station.line.id, code: station.code } }}>
      <Picture className="scenic" name={place.view || 'journey/' + place.id} />
      <small>{trip.mode}・{place.area.split('・')[1]}・停留 {place.duration}</small>
      <h4>{place.name}</h4>
      <p>{trip.route}</p>
      <span className="inline-link">景點介紹與導航 →</span>
    </Link>
    <Favorite place={place} />
  </article>
}

function StationGuide({ station, onPick }) {
  const transfers = transfersAt(station)
  const trips = tripsAt(station)
  return <section className="station-guide" aria-label="本站推薦">
    <header className="station-ticket paper">
      <div><span className="ticket-code">{station.code}</span>
        <h2 aria-live="polite">{stationName(station)}</h2>
        {transfers.map(s => <button className="metro-transfer" type="button" key={s.line.id} onClick={() => onPick(s)}>
          <Badge line={s.line} />
          {['板橋', '新埔', '新埔民生'].includes(station.name) ? '站外轉乘' : '轉乘'}{s.line.name}
          {s.name !== station.name ? '・' + stationName(s) : ''} →
        </button>)}
      </div>
      <Picture name="station" />
    </header>
    {[true, false].map(near => {
      const options = trips.filter(t => isNearby(t) === near)
      if (!options.length) return null
      return <section className="station-group" key={String(near)}>
        <h3><Picture name={near ? 'location' : 'signpost'} />{near ? '車站附近' : '轉乘再出發'}<small>{options.length} 個去處</small></h3>
        <div className="station-trips">{options.map(t => <TripCard key={destination(t)} trip={t} station={station} />)}</div>
      </section>
    })}
    <p className="metro-note">步行時間僅供參考。搭車前請確認行駛方向、停靠站和回程班次。</p>
  </section>
}

export default function Metro() {
  const [params, setParams] = useSearchParams()
  const [preview, setPreview] = useState(() => lines.find(l => l.id === 'R'))
  const memory = useRef({ zoom: 0, top: 0, left: 0 })
  const spread = useRef(null)
  const line = lines.find(l => l.id === params.get('line'))
  const overview = !line
  const previous = useRef(overview)
  useLayoutEffect(() => {
    if (previous.current !== overview) {
      window.scrollTo(0, overview ? memory.current.scrollY || 0 : 0)
      previous.current = overview
    }
  }, [overview])
  const stations = allStations.filter(s => s.line === line)
  const selected = stations.find(s => s.code === params.get('station'))
    || stations.find(s => s.code === defaults[line.id]) || stations[0]
  function pick(s) {
    if (overview) memory.current.scrollY = window.scrollY
    setParams({ line: s.line.id, station: s.code }, { replace: !overview })
    if (spread.current && spread.current.getBoundingClientRect().top < 0) spread.current.scrollIntoView({ block: 'start' })
  }
  return <section className="metro-page" style={lineStyle(line || preview)}
    onClickCapture={() => { if (overview) memory.current.scrollY = window.scrollY }}>
    <header className="rail-banner">
      <h1 className="sr-only">雙北捷運探索</h1>
      <StationSearch onPick={pick} />
    </header>
    <div className="rail-paper">
      <div className="metro-lines" role="group" aria-label="捷運路線">
        {lines.map(l => <Link className="metro-line-btn" key={l.id} style={lineStyle(l)}
          aria-current={line === l ? 'page' : undefined}
          data-preview={overview && preview === l}
          onMouseEnter={() => setPreview(l)} onFocus={() => setPreview(l)}
          to={'/metro?line=' + l.id} replace={!overview}>
          <Badge line={l} />{l.name}
        </Link>)}
      </div>
      {overview ? <MetroNetwork active={preview} onPreview={setPreview} memory={memory} /> :
        <div className="rail-detail">
          <Link className="inline-link rail-return" to="/metro" replace>← 回全線地圖</Link>
          <div className="metro-spread" ref={spread}>
            <StationList stations={stations} selected={selected} onPick={pick} />
            <StationGuide station={selected} onPick={pick} />
          </div>
        </div>}
    </div>
    <div className="rail-platform">
      <Picture name="metro/platform" alt="站長漫漫揮旗，邀請你搭捷運探索雙北" />
      <button type="button" aria-label="回到捷運頁頂端" onClick={() => window.scrollTo(0, 0)} />
    </div>
  </section>
}
