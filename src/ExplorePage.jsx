import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { places, themes } from './travel'
import { currentGroup, filterGroups, groupsFor, pickPlace } from './explore'
import { Favorite, Picture } from './ui'
import { usePassportStamps } from './Passport'
import { PhotoCredit } from './PlaceStory'
import { useLanguage } from './i18n/Language'
import { getStory } from './i18n/stories'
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
  const { t, lang } = useLanguage()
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
    observer.observe(bar.querySelector('[aria-pressed="true"]'))
    alignSelection()
    return () => observer.disconnect()
  }, [selected, lang])
  return <div ref={row} className={'explore-row ' + (isTheme ? 'explore-themes' : 'explore-types')}
    role="group" aria-label={label}>
    {options.map(({ name, icon }) => <button key={name} aria-pressed={selected === name}
      onClick={() => choose(name)}>
      {isTheme ? (name === '情侶約會' && selected === name && <span aria-hidden="true">♥</span>)
        : <Icon index={icon} />}
      {name ? t[name] : isTheme ? t.allThemes : t.all}
    </button>)}
  </div>
}

function Categories({ theme, group, groups, change }) {
  const { t } = useLanguage()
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
    <FilterRow label={t.themes} options={themeOptions} selected={theme} isTheme
      choose={name => change('theme', name)} />
    <div className="explore-anchor" ref={anchor} />
    <div className={'explore-bar paper' + (pinned ? ' pinned' : '')}>
      {pinned && <select aria-label={t.changeTheme} value={theme} onChange={e => select('theme', e.target.value)}>
        {themeOptions.map(({ name }) => <option key={name} value={name}>{t[name] || t.allThemes}</option>)}
      </select>}
      <FilterRow label={t.groups} options={[{ name: '', icon: 0 }, ...groups]} selected={group}
        choose={name => select('group', name)} />
    </div>
  </>
}

function ExploreCard({ place, linkProps, collected, showPhoto }) {
  const { t, name, area, duration } = useLanguage()
  return <article className="explore-card paper">
    <div className="explore-view">
      <Picture name={scenery(place)} loading="lazy" />
      {collected && <span className="explore-seal" role="img" aria-label={t.stamped} title={t.stamped} />}
      <button className="explore-photo" onClick={() => showPhoto(place)} aria-label={t.viewPhoto + ' · ' + name(place)}>
        <span><Picture name="story/watch" />{duration(place)}</span>
        <Picture name="camera" /><span>{t.viewPhoto}</span>
      </button>
    </div>
    <h3><Link to={'/attractions/' + place.id} {...linkProps}>{name(place)}</Link></h3>
    <p><Icon index={0} />{area(place)}</p>
    <Favorite place={place} />
  </article>
}

function ExploreDialog({ children, label, close, className }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={'explore-dialog ' + className} aria-label={label} onClose={close}
    onClick={e => { if (e.target === ref.current) ref.current.close() }}>
    <div>
      <button className="explore-close" aria-label={t.close} onClick={() => ref.current.close()}>×</button>
      {children}
    </div>
  </dialog>
}

function PhotoPreview({ place, close }) {
  const [failed, setFailed] = useState(false)
  const { t, lang, name } = useLanguage()
  const { alt } = getStory(place, lang)
  return <ExploreDialog className="explore-lightbox" label={name(place) + ' · ' + t.photo} close={close}>
    <h2>{name(place)}</h2>
    {failed ? <p role="alert">{t.failedPhoto} · {t.sourceHint}</p>
      : <img src={import.meta.env.BASE_URL + 'photos/' + place.id + '.webp'} alt={alt} onError={() => setFailed(true)} />}
    <p>{alt}</p>
    <PhotoCredit place={place} />
  </ExploreDialog>
}

function Inspiration({ theme, results, count, linkProps }) {
  const [pick, setPick] = useState(null)
  const { t, name, area, duration } = useLanguage()
  const title = t[invitations[theme] || '今天去哪玩？']
  return <>
    <button className="explore-invite" disabled={!count} aria-haspopup="dialog"
      onClick={() => setPick(pickPlace(results))}>
      <Picture name="manman-letter" />{title}
    </button>
    {pick && <ExploreDialog className="explore-inspiration" label={t.idea} close={() => setPick(null)}>
      <h2>{t.idea}</h2>
      <div key={pick.id} className="explore-letter paper" aria-live="polite">
        <Picture name={scenery(pick)} />
        <h3>{name(pick)}</h3>
        <p>{area(pick)} · {duration(pick)}</p>
        <Picture name="manman-letter" />
      </div>
      <div className="explore-actions">
        {count > 1 && <button className="outline" onClick={() => setPick(pickPlace(results, pick))}>{t.again}</button>}
        <Link to={'/attractions/' + pick.id} {...linkProps} className="peach">{t.attractions} →</Link>
      </div>
    </ExploreDialog>}
  </>
}

export function Attractions({ memory }) {
  const { t, cityName, districtName, countPlaces } = useLanguage()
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
      <h1><Picture name="binoculars" />{t.attractions}</h1>
      <label className="explore-search">
        <input type="search" aria-label={t.findPlace} placeholder={t.findPlace} value={query}
          onChange={event => change('q', event.target.value)} />
      </label>
      <button className="explore-filter-toggle" aria-expanded={filtersOpen} aria-controls="explore-region"
        onClick={() => setFiltersOpen(!filtersOpen)}>
        {districtName(district) || cityName(city) || t.region} {filtersOpen ? '⌃' : '⌄'}
      </button>
      <div id="explore-region" className={filtersOpen ? 'is-open' : ''}>
        <select aria-label={t.city} value={city} onChange={event => change('city', event.target.value)}>
          <option value="">{t.both}</option>
          {cities.map(name => <option key={name} value={name}>{cityName(name)}</option>)}
        </select>
        <select aria-label={t.district} value={district} onChange={event => change('district', event.target.value)}>
          <option value="">{t.district}</option>
          {districts.map(name => <option key={name} value={name}>{districtName(name)}</option>)}
        </select>
      </div>
      <div className="explore-count">
        <span role="status">{countPlaces(count, true)}</span>
        {(city || district || query || type) && <button onClick={reset}>{t.clear}</button>}
      </div>
      <Inspiration theme={theme} results={results} count={count} linkProps={linkProps} />
    </header>
    <Categories theme={theme} group={group} groups={groups} change={change} />
    {type && <button className="outline" onClick={() => change('type', '')}>{Object.hasOwn(t, type) ? t[type] : type} ×</button>}
    {results.map(item => {
      const expandable = preview && item.places.length > previewSize
      const expanded = expandable && opened.includes(item.name)
      const compact = preview && !expanded
      const id = 'explore-' + item.name
      return <section className="explore-section" key={theme + item.name}>
        <header>
          <h2><Icon index={item.icon} />{t[item.title]}</h2>
          <small>{countPlaces(item.places.length)}</small>
          <span />
          {expandable && <button aria-expanded={expanded} aria-controls={id} onClick={() => toggleSection(item.name)}
            aria-label={(expanded ? t.less : t.more) + ' · ' + t[item.title]}>
            {expanded ? t.less : t.more}<i aria-hidden="true" />
          </button>}
          {group && <button onClick={() => change('group', '')}>‹ {t.allGroups}</button>}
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
      <p>{t.emptyPlaces}</p>
      <button className="peach" onClick={reset}>{t.allPlaces}</button>
    </div>}
    {photo && <PhotoPreview place={photo} close={() => setPhoto(null)} />}
  </section>
}
