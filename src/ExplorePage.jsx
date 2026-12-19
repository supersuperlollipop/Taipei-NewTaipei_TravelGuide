import React, { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { places, themes } from './travel'
import { filterGroups, groupsFor } from './explore'
import { Favorite, Picture } from './ui'
import { usePassportStamps } from './Passport'
import './explore.css'

const previewSize = 3
const cities = ['臺北市', '新北市']
const themeOptions = [{ name: '' }, ...themes]

function Icon({ index }) {
  const backgroundPosition = (index % 4) * 100 / 3 + '% ' + Math.floor(index / 4) * 100 / 3 + '%'
  return <span className="explore-icon" aria-hidden="true" style={{ backgroundPosition }} />
}

function FilterRow({ label, options, selected, choose, isTheme = false }) {
  const row = useRef(null)
  useEffect(() => {
    const bar = row.current
    const active = bar.querySelector('[aria-pressed="true"]')
    bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2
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

function ExploreCard({ place, returnSearch, collected }) {
  return <article className="explore-card paper">
    <Link to={'/attractions/' + place.id} state={{ returnSearch }}>
      <div className="explore-view">
        <Picture name={place.view || 'journey/' + place.id} loading="lazy" />
        {collected && <Picture name="journey/seal" className="explore-seal" alt="已集章" title="已集章" />}
      </div>
      <h3>{place.name}</h3>
      <p><Icon index={0} />{place.area}</p>
    </Link>
    <Favorite place={place} />
  </article>
}

export function Attractions() {
  const [params, setParams] = useSearchParams()
  const stamps = usePassportStamps()
  const theme = themeOptions.find(t => t.name === params.get('theme'))?.name || ''
  const groups = groupsFor(theme)
  const group = groups.find(g => g.name === params.get('group'))?.name || ''
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const district = params.get('district') || ''
  const districts = [...new Set(places.filter(p => p.area.startsWith(city)).map(p => p.area.split('・')[1]))]
  const type = params.get('type') // 保留舊版景點類型連結
  const results = filterGroups(groups, { group, city, district, query, type })
  const count = results.reduce((sum, item) => sum + item.places.length, 0)
  const preview = !group && !query.trim() && !city && !district && !type
  const reset = () => setParams({}, { replace: true })

  function change(key, value) {
    const next = new URLSearchParams(params)
    if (key === 'theme') next.delete('group')
    if (key === 'theme' || key === 'group') next.delete('type')
    if (key === 'city') next.delete('district')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  function openGroup(name) {
    change('group', name)
    window.scrollTo(0, 0)
  }

  return <section className="explore">
    <header className="explore-top">
      <h1><Picture name="binoculars" />探索景點</h1>
      <label className="explore-search">
        <input type="search" aria-label="搜尋景點" placeholder="搜尋景點" value={query}
          onChange={event => change('q', event.target.value)} />
      </label>
      <select aria-label="城市" value={city} onChange={event => change('city', event.target.value)}>
        <option value="">雙北全區</option>
        {cities.map(name => <option key={name}>{name}</option>)}
      </select>
      <select aria-label="行政區" value={district} onChange={event => change('district', event.target.value)}>
        <option value="">全部行政區</option>
        {districts.map(name => <option key={name}>{name}</option>)}
      </select>
      <div className="explore-count">
        <span role="status">找到 {count} 個景點</span>
        {(city || district || query || type) && <button onClick={reset}>清除篩選</button>}
      </div>
    </header>
    <FilterRow label="旅遊主題" options={themeOptions} selected={theme} isTheme
      choose={name => change('theme', name)} />
    <FilterRow label="景點分類" options={[{ name: '', icon: 0 }, ...groups]} selected={group}
      choose={name => change('group', name)} />
    {type && <button className="outline" onClick={() => change('type', '')}>{type} ×</button>}
    {results.map(item => <section className="explore-section" key={item.name}>
      <header>
        <h2><Icon index={item.icon} />{item.title}</h2>
        <span />
        {preview && item.places.length > previewSize && <button onClick={() => openGroup(item.name)}
          aria-label={'查看全部' + item.title + '，共 ' + item.places.length + ' 個景點'}>查看全部 ›</button>}
        {group && <button onClick={() => openGroup('')}>全部分類 ‹</button>}
      </header>
      <div className={'explore-grid' + (preview ? ' is-preview' : '')}>
        {(preview ? item.places.slice(0, previewSize) : item.places).map(place =>
          <ExploreCard key={place.id} place={place} collected={stamps.includes(place.id)} returnSearch={params.toString()} />)}
      </div>
    </section>)}
    {!count && <div className="empty">
      <Picture name="puzzled" />
      <p>找不到符合條件的景點，試試其他關鍵字或分類。</p>
      <button className="peach" onClick={reset}>查看所有景點</button>
    </div>}
  </section>
}
