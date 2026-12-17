import React from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { foodById, foods } from './food'
import { nearbyByPlace, nextStops } from './nearby'
import { mapSearchUrl, NearbyFoodList } from './NearbyFood'
import { byId, matches, matchesSearch, places, reviewedOn, themes } from './travel'
import { art, Favorite, Picture, PlacePicture, useTravel } from './ui'
import './guide.css'

const cities = ['臺北市', '新北市']
const spotPath = id => '/attractions/' + id
const foodPath = id => '/food/' + id
const mapPath = id => '/map?spot=' + id
const districtOf = place => place.area.split('・')[1]
const foodArea = food => food.area || byId[food.placeId].area
const foodTypeOptions = [...new Set(foods.map(food => food.type))]

function useFilters() {
  const [params, setParams] = useSearchParams()
  function change(key, value) {
    const next = new URLSearchParams(params)
    if (key === 'city') next.delete('district')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  return { params, change, reset: () => setParams({}, { replace: true }) }
}

function GuideTitle({ icon, title, children }) {
  return <header className="guide-title">
    <Picture name={icon} />
    <div><h1>{title}</h1><p>{children}</p></div>
  </header>
}

function FilterSelect({ title, value, onChange, all, options }) {
  return <label>
    <span>{title}</span>
    <select value={value} onChange={event => onChange(event.target.value)}>
      <option value="">{all}</option>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </label>
}

function GuideFilters({ query, setQuery, queryLabel, placeholder, children }) {
  return <div className="guide-filters paper">
    <div className="guide-fields">
      <label className="guide-query">
        <span>{queryLabel}</span>
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={placeholder} />
      </label>
      {children}
    </div>
  </div>
}

function Results({ count, unit, filtered, reset }) {
  return <div className="guide-results">
    <p role="status">找到 {count} {unit}</p>
    {filtered && <button className="inline-link" onClick={reset}>清除篩選</button>}
  </div>
}

function EmptyGuide({ children, to, label }) {
  return <div className="empty">
    <Picture name="puzzled" />
    <p>{children}</p>
    {to && <Link className="peach" to={to}>{label} →</Link>}
  </div>
}

export function PlaceGrid({ list, returnSearch }) {
  return <div className="grid guide-grid">
    {list.map(place => <article key={place.id} className="postcard paper guide-card">
      <Link to={spotPath(place.id)} state={returnSearch ? { returnSearch } : undefined}>
        <PlacePicture place={place} />
        <small>{place.area}</small>
        <h2>{place.name}</h2>
        <p className="guide-card-summary">{place.intro}</p>
      </Link>
      <Favorite place={place} />
      <div className="guide-card-tags">
        <span>{place.type}</span><span>{place.duration}</span>
      </div>
    </article>)}
  </div>
}

export function Attractions() {
  const { params, change, reset } = useFilters()
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const district = params.get('district') || ''
  const type = params.get('type') || ''
  const theme = params.get('theme') || ''
  const cityPlaces = places.filter(place => place.area.startsWith(city))
  const districts = [...new Set(cityPlaces.map(districtOf))]
  const types = [...new Set(places.map(place => place.type))]
  const list = cityPlaces.filter(place => (!district || districtOf(place) === district)
    && (!type || place.type === type) && (!theme || place.themes.includes(theme)) && matches(place, query))

  return <section className="wrap page guide-page">
    <GuideTitle icon="binoculars" title="探索景點">從山城老街走到城市地標，找一站開始雙北散步。</GuideTitle>
    <GuideFilters query={query} setQuery={value => change('q', value)} queryLabel="搜尋景點"
      placeholder="景點、美食或車站">
      <FilterSelect title="城市" value={city} onChange={value => change('city', value)} all="雙北全區" options={cities} />
      <FilterSelect title="行政區" value={district} onChange={value => change('district', value)} all="全部行政區" options={districts} />
      <FilterSelect title="景點類型" value={type} onChange={value => change('type', value)} all="全部類型" options={types} />
    </GuideFilters>
    <div className="guide-themes" role="group" aria-label="依旅遊主題篩選">
      {['', ...themes.map(item => item.name)].map(name => <button key={name} type="button"
        aria-pressed={theme === name} onClick={() => change('theme', name)}>{name || '全部主題'}</button>)}
    </div>
    <Results count={list.length} unit="個景點" filtered={Boolean(query || city || district || type || theme)} reset={reset} />
    {list.length ? <PlaceGrid list={list} returnSearch={params.toString()} />
      : <EmptyGuide>找不到符合條件的景點，試試其他關鍵字或清除篩選。</EmptyGuide>}
  </section>
}

function FoodPicture({ food }) {
  const x = (food.artIndex % 2) * 100
  const y = Math.floor(food.artIndex / 2) * 100 / 3
  const backgroundImage = `url('${art(food.artSheet)}')`
  return <div className="food-picture" aria-hidden="true"
    style={{ backgroundImage, backgroundPosition: x + '% ' + y + '%' }} />
}

function FoodMapLink({ food, className }) {
  return <a className={className} href={mapSearchUrl(`${food.address} ${food.name}`)}
    aria-label={`在地圖上找${food.name}`} target="_blank" rel="noreferrer">在地圖上找店家 ↗</a>
}

export function Food() {
  const { params, change, reset } = useFilters()
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const type = params.get('type') || ''
  const list = foods.filter(food => {
    const place = byId[food.placeId]
    const area = foodArea(food)
    return area.startsWith(city) && (!type || food.type === type)
      && matchesSearch([food.name, food.type, food.location, place?.name, area, food.order,
        food.address, food.station], query)
  })

  return <section className="wrap page guide-page food-page">
    <GuideTitle icon="pudding" title="在地美食">從市場早餐到夜市小吃，用店名、招牌菜或捷運站找想吃的美食。</GuideTitle>
    <GuideFilters query={query} setQuery={value => change('q', value)} queryLabel="搜尋美食" placeholder="店名、招牌菜或捷運站">
      <FilterSelect title="縣市" value={city} onChange={value => change('city', value)} all="雙北全區" options={cities} />
      <FilterSelect title="美食類型" value={type} onChange={value => change('type', value)} all="全部類型" options={foodTypeOptions} />
    </GuideFilters>
    <Results count={list.length} unit="項美食" filtered={Boolean(query || city || type)} reset={reset} />
    {list.length ? <div className="grid guide-grid food-grid">
      {list.map(food => <article key={food.id} className="postcard paper guide-card">
        <Link to={foodPath(food.id)} state={{ returnSearch: params.toString() }}>
          <FoodPicture food={food} />
          <small>{foodArea(food)}　{food.type}</small>
          <h2>{food.name}</h2>
          <p className="guide-card-summary">{food.intro}</p>
        </Link>
        {food.address ? <FoodMapLink food={food} className="inline-link" />
          : <Link className="inline-link" to={spotPath(food.placeId)}>順遊・{byId[food.placeId].name} →</Link>}
      </article>)}
    </div> : <EmptyGuide>找不到符合條件的美食，試試其他關鍵字或清除篩選。</EmptyGuide>}
  </section>
}

function GuideDetail({ area, title, intro, parent, backLabel, illustration, actions, children }) {
  const { state } = useLocation()
  const listLink = state?.returnSearch ? parent + '?' + state.returnSearch : parent
  return <article className="wrap page guide-page guide-detail">
    <Link className="inline-link guide-back" to={listLink}>← {backLabel}</Link>
    <header className="guide-detail-heading">
      <p>{area}</p>
      <h1>{title}</h1>
    </header>
    <div className="guide-detail-layout">
      <div className="guide-detail-visual">
        <div className="photo paper taped">{illustration}</div>
        <p className="guide-image-label">手繪風格插畫</p>
        {actions}
      </div>
      <div className="guide-detail-body paper">
        <p className="guide-detail-intro">{intro}</p>
        {children}
      </div>
    </div>
  </article>
}

function GuideSources({ links, checkedOn = reviewedOn }) {
  return <section className="guide-sources" aria-label="資料來源">
    <h2>資料來源</h2>
    <p>資料查核 <time dateTime={checkedOn}>{checkedOn.replaceAll('-', '/')}</time>。營業、費用與臨時異動以官方或店家公告為準。</p>
    <ul>{links.map(([name, url]) => <li key={url}>
      <a className="inline-link" href={url} target="_blank" rel="noreferrer">{name} ↗</a>
    </li>)}</ul>
  </section>
}

function GuideFacts({ items }) {
  return <dl className="guide-facts">
    {items.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}
  </dl>
}

function AttractionActions({ place }) {
  const { plan, toggle } = useTravel()
  const added = plan.ids.includes(place.id)
  return <div className="actions guide-actions">
    <Link className="peach" to={mapPath(place.id)}>在地圖上看</Link>
    <button className="outline" aria-pressed={added} onClick={() => toggle('plan', place)}>
      {added ? '移出行程' : '加入行程'}
    </button>
    {added && <Link className="inline-link" to="/planner">查看行程 →</Link>}
  </div>
}

export function AttractionDetail() {
  const { id } = useParams()
  const place = Object.hasOwn(byId, id) ? byId[id] : null
  if (Object.hasOwn(nextStops, id)) return <NextStopDetail stop={nextStops[id]} />
  if (!place) return <EmptyGuide to="/attractions" label="回到探索景點">找不到這個景點。</EmptyGuide>
  const nearby = nearbyByPlace[id]
  const links = [['官方景點資訊', place.source]]
  if (place.extraSource) links.push(place.extraSource)

  return <GuideDetail area={place.area + ' ・ ' + place.type} title={place.name} intro={place.intro} parent="/attractions"
    backLabel="探索景點" illustration={<><PlacePicture place={place} /><Favorite place={place} /></>}
    actions={<AttractionActions place={place} />}>
    {place.notice && <p className="guide-notice">{place.notice}</p>}
    <section>
      <h2>出發前看這裡</h2>
      <GuideFacts items={[
        ['地址', place.address], ['交通參考', place.station], ['建議停留', place.duration],
        ['開放資訊', place.hours], ['費用', place.fee],
      ]} />
    </section>
    <section>
      <h2>散步順序</h2>
      <ol className="guide-stops">{place.stops.map(stop => <li key={stop}>{stop}</li>)}</ol>
      <p>{place.tip}</p>
    </section>
    {nearby && <section aria-label="順路吃一口">
      <h2>順路吃一口</h2>
      <NearbyFoodList route={nearby} />
    </section>}
    <GuideSources links={links} />
  </GuideDetail>
}

function NextStopDetail({ stop }) {
  return <article className="wrap page guide-page guide-detail">
    <Link className="inline-link guide-back" to={mapPath(stop.placeId)}>← 返回旅遊地圖</Link>
    <GuideTitle icon="map" title={stop.name}>{stop.intro}</GuideTitle>
    <div className="guide-detail-body paper">
      <h2>怎麼去</h2>
      <GuideFacts items={[
        ['地址', stop.address], ['從哪裡走', stop.directions],
      ]} />
      <div className="actions guide-actions">
        <a className="peach" href={mapSearchUrl(stop.address + ' ' + stop.name)} target="_blank" rel="noreferrer">在地圖上找下一站 ↗</a>
        <a className="inline-link" href={stop.source} target="_blank" rel="noreferrer">官方景點資訊 ↗</a>
      </div>
    </div>
  </article>
}

export function FoodDetail() {
  const { id } = useParams()
  const food = Object.hasOwn(foodById, id) ? foodById[id] : null
  if (!food) return <EmptyGuide to="/food" label="回到在地美食">找不到這項美食。</EmptyGuide>
  const next = nearbyByPlace[food.placeId]?.next
  const facts = [['哪裡找', food.location], ['地址', food.address], ['最近捷運', food.station],
    ['營業時間', food.hours], ['每人預算', food.price], ['推薦點法', food.order]].filter(([, value]) => value)

  return <GuideDetail area={foodArea(food) + ' ・ ' + food.type} title={food.name} intro={food.intro} parent="/food"
    backLabel="在地美食" illustration={<FoodPicture food={food} />}
    actions={food.address && <div className="actions guide-actions"><FoodMapLink food={food} className="peach" /></div>}>
    {food.manualReview && <p className="guide-notice">待人工核實｜{food.manualReview}</p>}
    <section>
      <h2>怎麼吃</h2>
      <GuideFacts items={facts} />
      <p>{food.tip}</p>
    </section>
    {next && <section aria-label="吃完接著玩">
      <h2>吃完接著玩</h2>
      <Link className="guide-pair" to={spotPath(next.id)}>
        <Picture name="map" /><span>{next.name} →<small>{next.directions}</small></span>
      </Link>
    </section>}
    <GuideSources checkedOn={food.checkedOn} links={[[food.sourceName, food.source], ...(food.extraSources || [])]} />
  </GuideDetail>
}
