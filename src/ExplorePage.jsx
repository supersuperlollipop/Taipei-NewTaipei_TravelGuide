import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { places, themes } from './travel'
import { currentGroup, filterGroups, groupsFor, pickPlace } from './explore'
import { Favorite, Picture } from './ui'
import { usePassportStamps } from './Passport'
import { PhotoCredit } from './PlaceStory'
import { placePhotos } from './place-photos'
import './explore.css'

const previewSize = 3
const cities = ['臺北市', '新北市']
const themeOptions = [{ name: '' }, ...themes]
const invitations = {
  情侶約會: '今天去哪約會？', 親子出遊: '帶孩子去哪？', 自然踏青: '找個地方放空',
  美食探索: '今天吃什麼？', 雨天備案: '雨天也能玩', 免費散步: '零元小旅行',
}
const scenery = place => place.view || 'journey/' + place.id

function Icon({ index }) {
  const backgroundPosition = (index % 4) * 100 / 3 + '% ' + Math.floor(index / 4) * 100 / 3 + '%'
  return <span className="explore-icon" aria-hidden="true" style={{ backgroundPosition }} />
}

function FilterRow({ label, options, selected, choose, isTheme = false }) {
  const row = useRef(null)
  useLayoutEffect(() => {
    const bar = row.current
    function alignSelection() {
      const active = bar.querySelector('[aria-pressed="true"]')
      const before = active.previousElementSibling
      const start = before && active.offsetLeft + active.offsetWidth - before.offsetLeft < bar.clientWidth - 12
        ? before : active
      bar.scrollLeft = start.offsetLeft - 6
    }
    const observer = new ResizeObserver(alignSelection)
    observer.observe(bar)
    alignSelection()
    return () => observer.disconnect()
  }, [selected])
  return <div ref={row} className={'explore-row ' + (isTheme ? 'explore-themes' : 'explore-types')}
    role="group" aria-label={label}>
    {options.map(({ name, icon }) => <button key={name} aria-pressed={selected === name}
      onClick={() => choose(name)}>
      {isTheme ? (name === '情侶約會' && selected === name && <span aria-hidden="true">♥</span>)
        : <Icon index={icon} />}
      {name || (isTheme ? '全部主題' : '全部')}
    </button>)}
  </div>
}

function Categories({ theme, group, groups, change }) {
  const anchor = useRef(null)
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setPinned(entry.boundingClientRect.bottom <= 0))
    observer.observe(anchor.current)
    return () => observer.disconnect()
  }, [])

  function select(key, value) {
    if (pinned) window.scrollTo(0, window.scrollY + anchor.current.getBoundingClientRect().bottom + 1)
    change(key, value)
  }
  return <>
    <FilterRow label="旅遊主題" options={themeOptions} selected={theme} isTheme
      choose={name => change('theme', name)} />
    <div className="explore-anchor" ref={anchor} />
    <div className={'explore-bar paper' + (pinned ? ' pinned' : '')}>
      {pinned && <select aria-label="切換旅遊主題" value={theme} onChange={e => select('theme', e.target.value)}>
        {themeOptions.map(t => <option key={t.name} value={t.name}>{t.name || '全部主題'}</option>)}
      </select>}
      <FilterRow label="景點分類" options={[{ name: '', icon: 0 }, ...groups]} selected={group}
        choose={name => select('group', name)} />
    </div>
  </>
}

function ExploreCard({ place, linkProps, collected, showPhoto }) {
  return <article className="explore-card paper">
    <div className="explore-view">
      <Picture name={scenery(place)} loading="lazy" />
      {collected && <span className="explore-seal" role="img" aria-label="已集章" title="已集章" />}
      <button className="explore-photo" onClick={() => showPhoto(place)} aria-label={'查看' + place.name + '實景'}>
        <span><Picture name="story/watch" />{place.duration}</span>
        <Picture name="camera" /><span>查看實景</span>
      </button>
    </div>
    <h3><Link to={'/attractions/' + place.id} {...linkProps}>{place.name}</Link></h3>
    <p><Icon index={0} />{place.area}</p>
    <Favorite place={place} />
  </article>
}

function ExploreDialog({ children, label, close, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={'explore-dialog ' + className} aria-label={label} onClose={close}
    onClick={e => { if (e.target === ref.current) ref.current.close() }}>
    <div>
      <button className="explore-close" aria-label="關閉" onClick={() => ref.current.close()}>×</button>
      {children}
    </div>
  </dialog>
}

function PhotoPreview({ place, close }) {
  const [failed, setFailed] = useState(false)
  const photo = placePhotos[place.id]
  return <ExploreDialog className="explore-lightbox" label={place.name + '實景'} close={close}>
    <h2>{place.name}</h2>
    {failed ? <p role="alert">照片暫時無法顯示，請從下方連結查看原圖。</p>
      : <img src={import.meta.env.BASE_URL + 'photos/' + place.id + '.webp'} alt={photo.alt} onError={() => setFailed(true)} />}
    <p>{photo.alt}</p>
    <PhotoCredit place={place} />
  </ExploreDialog>
}

function Inspiration({ theme, results, count, linkProps }) {
  const [pick, setPick] = useState(null)
  const title = invitations[theme] || '今天去哪玩？'
  return <>
    <button className="explore-invite" disabled={!count} aria-haspopup="dialog"
      onClick={() => setPick(pickPlace(results))}>
      <Picture name="manman-letter" />{title}
    </button>
    {pick && <ExploreDialog className="explore-inspiration" label="漫漫的旅行靈感" close={() => setPick(null)}>
      <h2>漫漫的旅行靈感</h2>
      <div key={pick.id} className="explore-letter paper" aria-live="polite">
        <Picture name={scenery(pick)} />
        <h3>{pick.name}</h3>
        <p>{pick.area}　{pick.duration}</p>
        <Picture name="manman-letter" />
      </div>
      <div className="explore-actions">
        {count > 1 && <button className="outline" onClick={() => setPick(pickPlace(results, pick))}>再抽一次</button>}
        <Link to={'/attractions/' + pick.id} {...linkProps} className="peach">探索景點 →</Link>
      </div>
    </ExploreDialog>}
  </>
}

export function Attractions({ memory }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const stamps = usePassportStamps()
  const root = useRef(null)
  const [photo, setPhoto] = useState(null)
  const [saved] = useState(() => {
    const key = location.state?.exploreKey || location.key
    return memory.current?.key === key ? memory.current : null
  })
  const [filtersOpen, setFiltersOpen] = useState(saved?.filtersOpen || false)
  const theme = themeOptions.find(t => t.name === params.get('theme'))?.name || ''
  const groups = groupsFor(theme)
  const group = currentGroup(groups, params.get('group'))
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const district = params.get('district') || ''
  const districts = [...new Set(places.filter(p => p.area.startsWith(city)).map(p => p.area.split('・')[1]))]
  const type = params.get('type') // 保留舊版景點類型連結
  const results = filterGroups(groups, { group, city, district, query, type })
  const count = results.reduce((sum, item) => sum + item.places.length, 0)
  const preview = !group && !query.trim() && !city && !district && !type
  const opened = params.getAll('open')
  const reset = () => setParams({}, { replace: true })

  // 只在從景點詳情返回同一頁時還原位置，新的導覽從頁首開始。
  useLayoutEffect(() => {
    if (saved) {
      root.current.querySelectorAll('.is-preview').forEach((row, i) => { row.scrollLeft = saved.rows[i] || 0 })
    }
    window.scrollTo(0, saved?.y || 0)
  }, [saved])

  const linkProps = {
    state: { returnSearch: params.toString(), exploreKey: location.key },
    onClick: () => {
      const rows = Array.from(root.current.querySelectorAll('.is-preview'), row => row.scrollLeft)
      memory.current = { key: location.key, y: window.scrollY, rows, filtersOpen }
    },
  }

  function change(key, value) {
    const next = new URLSearchParams(params)
    if (key === 'theme') {
      next.delete('group')
      next.delete('open')
    }
    if (key === 'theme' || key === 'group') next.delete('type')
    if (key === 'city') next.delete('district')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  function toggleSection(name) {
    const next = new URLSearchParams(params)
    if (opened.includes(name)) next.delete('open', name)
    else next.append('open', name)
    setParams(next, { replace: true })
  }

  return <section className="explore" ref={root}>
    <header className="explore-top">
      <h1><Picture name="binoculars" />探索景點</h1>
      <label className="explore-search">
        <input type="search" aria-label="搜尋景點" placeholder="搜尋景點" value={query}
          onChange={event => change('q', event.target.value)} />
      </label>
      <button className="explore-filter-toggle" aria-expanded={filtersOpen} aria-controls="explore-region"
        onClick={() => setFiltersOpen(!filtersOpen)}>
        {district || city || '地區篩選'} {filtersOpen ? '⌃' : '⌄'}
      </button>
      <div id="explore-region" className={filtersOpen ? 'is-open' : ''}>
        <select aria-label="城市" value={city} onChange={event => change('city', event.target.value)}>
          <option value="">雙北全區</option>
          {cities.map(name => <option key={name}>{name}</option>)}
        </select>
        <select aria-label="行政區" value={district} onChange={event => change('district', event.target.value)}>
          <option value="">行政區</option>
          {districts.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className="explore-count">
        <span role="status">共 {count} 個景點</span>
        {(city || district || query || type) && <button onClick={reset}>清除篩選</button>}
      </div>
      <Inspiration theme={theme} results={results} count={count} linkProps={linkProps} />
    </header>
    <Categories theme={theme} group={group} groups={groups} change={change} />
    {type && <button className="outline" onClick={() => change('type', '')}>{type} ×</button>}
    {results.map(item => {
      const expandable = preview && item.places.length > previewSize
      const expanded = expandable && opened.includes(item.name)
      const compact = preview && !expanded
      const id = 'explore-' + item.name
      return <section className="explore-section" key={theme + item.name}>
        <header>
          <h2><Icon index={item.icon} />{item.title}</h2>
          <small>{item.places.length} 個景點</small>
          <span />
          {expandable && <button aria-expanded={expanded} aria-controls={id} onClick={() => toggleSection(item.name)}
            aria-label={(expanded ? '收起' : '展開') + item.title}>
            {expanded ? '收起' : '展開更多'}<i aria-hidden="true" />
          </button>}
          {group && <button onClick={() => change('group', '')}>‹ 全部分類</button>}
        </header>
        <div id={id} className={'explore-grid' + (compact ? ' is-preview' : expanded ? ' is-expanded' : '')}>
          {(compact ? item.places.slice(0, previewSize) : item.places).map(place =>
            <ExploreCard key={place.id} place={place} collected={stamps.includes(place.id)}
              linkProps={linkProps} showPhoto={setPhoto} />)}
        </div>
      </section>
    })}
    {!count && <div className="empty">
      <Picture name="puzzled" />
      <p>找不到符合條件的景點，試試其他關鍵字或分類。</p>
      <button className="peach" onClick={reset}>查看所有景點</button>
    </div>}
    {photo && <PhotoPreview place={photo} close={() => setPhoto(null)} />}
  </section>
}
