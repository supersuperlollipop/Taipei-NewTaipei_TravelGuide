import React from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { foodById, foodByPlace, foods, mustDishes } from './food'
import { findFood } from './food-explore'
import { byId, matchesSearch, places, reviewedOn, searchPlaces, themes } from './travel'
import { art, Favorite, Picture, PlacePicture, useTravel } from './ui'
import { StampButton } from './Passport'
import { allStations, metroPath } from './metro-lines'
import { stationForPlace } from './metro-trips'
import './guide.css'
import './food.css'

const cities = ['臺北市', '新北市']
const spotPath = id => '/attractions/' + id
const foodPath = id => '/food/' + id
function googleMaps(place, directions = false) {
  const destination = encodeURIComponent((place.mapName || place.name) + ' ' + place.address)
  const path = directions ? 'dir/?api=1&destination=' : 'search/?api=1&query='
  return 'https://www.google.com/maps/' + path + destination
}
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
  return { params, change, setParams, reset: () => setParams({}, { replace: true }) }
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
        <PlacePicture place={place} loading="lazy" />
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
  const list = searchPlaces(cityPlaces, query).filter(place => (!district || districtOf(place) === district)
    && (!type || place.type === type) && (!theme || place.themes.includes(theme)))

  return <section className="wrap page guide-page">
    <GuideTitle icon="binoculars" title="探索景點">從山城老街走到城市地標，找一站開始雙北散步。</GuideTitle>
    <GuideFilters query={query} setQuery={value => change('q', value)} queryLabel="搜尋景點"
      placeholder="景點、地址、美食或車站">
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
  const query = encodeURIComponent(`${food.address} ${food.name}`)
  return <a className={className} href={`https://www.google.com/maps/search/?api=1&query=${query}`}
    aria-label={`在地圖上找${food.name}`} target="_blank" rel="noreferrer">在地圖上找店家 ↗</a>
}

const foodTabs = [
  ['', '全部店家'], ['famous', '著名餐廳'], ['local', '國民美食'],
  ['must', '來臺必吃'], ['rank', '餐廳排行榜'], ['book', '打卡手帳'],
]

function FoodCheck({ food }) {
  const { checkins, checkIn } = useTravel()
  const done = checkins.ids.includes(food.id)
  return <button className="food-check" aria-pressed={done} onClick={() => checkIn(food)}
    aria-label={food.name + (done ? '，取消打卡' : '，美食打卡')}>
    {done ? '✓ 已打卡' : '＋ 打卡'}
  </button>
}

function FoodJournal({ checked }) {
  return <section className="food-journal" aria-label="我的美食打卡進度">
    <Picture name="passport/cheer" />
    <div>
      {cities.map(city => {
        const count = checked.filter(shop => shop.area.startsWith(city)).length
        const total = foods.filter(shop => shop.area.startsWith(city)).length
        return <label key={city}>{city}
          <progress max={total} value={count} />
          <span>{count} / {total} 家</span>
        </label>
      })}
    </div>
  </section>
}

function ShopCard({ food, returnSearch, ranked }) {
  const { checkins } = useTravel()
  return <article className="postcard paper guide-card shop-card">
    <Link to={foodPath(food.id)} state={{ returnSearch }}>
      <FoodPicture food={food} />
      {checkins.ids.includes(food.id) && <span className="taste-mark">已打卡</span>}
      {ranked && <span className="food-rank" data-medal={food.rank <= 3}>第 {food.rank} 名</span>}
      <small>{food.area}　{food.type}</small>
      <h2>{food.name}</h2>
      <p className="guide-card-summary">{ranked ? food.reason : food.intro}</p>
      <p className="shop-price">{food.price}</p>
    </Link>
    <div className="shop-actions">
      <FoodMapLink food={food} className="inline-link" />
      <FoodCheck food={food} />
    </div>
  </article>
}

export function Food() {
  const { checkins } = useTravel()
  const { params, change, reset, setParams } = useFilters()
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const district = params.get('district') || ''
  const type = params.get('type') || ''
  const tab = foodTabs.find(([id]) => id === params.get('view'))?.[0] || ''
  const dish = tab === 'must' && mustDishes.includes(params.get('dish')) ? params.get('dish') : ''
  const districts = [...new Set(foods.filter(food => food.area.startsWith(city)).map(districtOf))]
  const tasting = tab === 'must' && !dish
  const checked = checkins.ids.map(id => foodById[id])
  const tried = new Set(checked.map(food => food.dish))
  const { list, choices } = findFood({ tab, dish, city, district, type, query, checked })
  const filtered = Boolean(query || city || district || type)
  const clear = () => setParams({ ...(tab && { view: tab }), ...(dish && { dish }) }, { replace: true })
  const intro = React.useRef(null)
  function chooseDish(name) {
    change('dish', name)
    intro.current?.scrollIntoView({ block: 'start' })
  }
  function switchTab(id) {
    const next = new URLSearchParams(params)
    next.delete('dish')
    if (id) next.set('view', id)
    else next.delete('view')
    setParams(next)
  }
  return <section className="wrap page guide-page food-page">
    <header className="food-header">
      <Picture name="pudding" />
      <div><h1>美食探索</h1><p>跟著漫漫，從市場早餐吃到老街甜點。</p></div>
      <button className="food-book" onClick={() => setParams({ view: 'book' })}>
        <Picture name="notebook" /><span>我的美食足跡<strong>打卡 {checked.length} 家</strong></span>
      </button>
    </header>
    <div className="guide-themes food-tabs" role="group" aria-label="美食主題">
      {foodTabs.map(([id, label]) => <button key={id} aria-pressed={tab === id}
        onClick={() => switchTab(id)}>{label}</button>)}
    </div>
    <GuideFilters query={query} setQuery={value => change('q', value)} queryLabel="搜尋美食" placeholder="店名或餐點">
      <FilterSelect title="縣市" value={city} onChange={value => change('city', value)} all="雙北全區" options={cities} />
      <FilterSelect title="行政區" value={district} onChange={value => change('district', value)} all="全部行政區" options={districts} />
      <FilterSelect title="美食類型" value={type} onChange={value => change('type', value)} all="全部類型" options={foodTypeOptions} />
    </GuideFilters>
    <div className="food-intro" ref={intro}>
      {tab === 'book' && <FoodJournal checked={checked} />}
      {tab === 'rank' && <p><b>漫漫私房榜・前十名</b>　編輯依在地特色、招牌菜和順遊便利性排序。篩選後保留原名次。</p>}
      {tab === 'book' && <p>最近打卡的店排在最前面。再按一次「已打卡」就能取消，紀錄只存在這個瀏覽器。</p>}
      {tab === 'famous' && <p>從老字號到人氣名店，挑一間值得特地走一趟的店。</p>}
      {tab === 'local' && <p>早起喝豆漿、午餐來碗滷肉飯，跟著在地人的日常口味逛雙北。</p>}
      {tasting && <p><b>必吃足跡　{mustDishes.filter(name => tried.has(name)).length} / {mustDishes.length} 道</b>　點料理找店，打卡就能留下足跡。</p>}
      {dish && <p><button className="inline-link" onClick={() => change('dish', '')}>← 返回必吃清單</button>　<b>{dish}</b></p>}
      {!tab && <p>點插畫看營業時間與來源。價格以新臺幣計，打卡只存在這個瀏覽器。</p>}
    </div>
    <Results count={tasting ? choices.length : list.length} unit={tasting ? '道料理' : '家店'} filtered={filtered} reset={clear} />
    {!list.length ? <EmptyGuide>
      {tab === 'book' && !checked.length ? '手帳還是空的，到吃過的店按「＋ 打卡」吧！' : '找不到符合條件的店家，試試別的關鍵字。'}
      <button className="peach" onClick={reset}>探索全部店家</button>
    </EmptyGuide> : <div className="grid guide-grid food-grid">
      {tasting ? choices.map(({ name, shops }) => <button key={name} className="postcard paper dish-choice"
        onClick={() => chooseDish(name)}>
        <FoodPicture food={shops[0]} />
        <strong>{name}</strong>
        <span>{tried.has(name) && '✓ 已走訪・'}{shops.length} 家店 →</span>
      </button>) : list.map(food => <ShopCard key={food.id} food={food} ranked={tab === 'rank'} returnSearch={params.toString()} />)}
    </div>}
  </section>
}

function GuideDetail({ area, title, intro, parent, backLabel, illustration, actions, children }) {
  const { state } = useLocation()
  const from = state?.metroFrom
  const station = from && allStations.find(s => s.code === from.code && s.line.id === from.line)
  const listLink = state?.returnSearch ? parent + '?' + state.returnSearch : parent
  return <article className="wrap page guide-page guide-detail">
    <Link className="inline-link guide-back" to={state?.fromPassport ? '/passport' : station ? metroPath(station) : listLink}
      state={state?.fromPassport ? { returnView: state.fromPassport } : undefined}>
      ← {state?.fromPassport ? '旅行護照' : station ? '捷運線探索・' + station.name : backLabel}
    </Link>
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
  const { state } = useLocation()
  const metro = stationForPlace(place.id, state?.metroFrom)
  return <div className="actions guide-actions">
    <StampButton place={place} />
    <a className="peach" href={googleMaps(place, true)} target="_blank" rel="noopener noreferrer">Google 地圖導航 ↗</a>
    {metro && <Link className="outline" to={metroPath(metro)}>捷運線探索・{metro.name}</Link>}
    <button className="outline" aria-pressed={added} onClick={() => toggle('plan', place)}>
      {added ? '移出行程' : '加入行程'}
    </button>
    {added && <Link className="inline-link" to="/planner">查看行程 →</Link>}
  </div>
}

export function AttractionDetail() {
  const { id } = useParams()
  const place = Object.hasOwn(byId, id) ? byId[id] : null
  if (!place) return <EmptyGuide to="/attractions" label="回到探索景點">找不到這個景點。</EmptyGuide>
  const food = foodByPlace[id]
  const address = <a className="inline-link" href={googleMaps(place)} target="_blank" rel="noopener noreferrer">
    {place.mapName && <>{place.mapName}<br /></>}{place.address} ↗
  </a>

  return <GuideDetail area={place.area + ' ・ ' + place.type} title={place.name} intro={place.intro} parent="/attractions"
    backLabel="探索景點" illustration={<><PlacePicture place={place} /><Favorite place={place} /></>}
    actions={<AttractionActions place={place} />}>
    {place.notice && (!place.noticeUntil || Date.now() < Date.parse(place.noticeUntil + 'T23:59:59.999+08:00')) &&
      <p className="guide-notice">{place.notice}</p>}
    <section>
      <h2>出發前看這裡</h2>
      <GuideFacts items={[
        [place.mapName ? '導航起點' : '地址', address], ['交通參考', place.station], ['建議停留', place.duration],
        ['開放資訊', place.hours], ['費用', place.fee],
      ]} />
    </section>
    <section>
      <h2>散步順序</h2>
      <ol className="guide-stops">{place.stops.map(stop => <li key={stop}>{stop}</li>)}</ol>
      <p>{place.tip}</p>
    </section>
    {food && <section>
      <h2>順路吃一口</h2>
      <Link className="guide-pair" to={foodPath(food.id)}>
        <FoodPicture food={food} /><span>{food.name} →<small>{food.location}</small></span>
      </Link>
    </section>}
  </GuideDetail>
}

export function FoodDetail() {
  const { id } = useParams()
  const food = Object.hasOwn(foodById, id) ? foodById[id] : null
  if (!food) return <EmptyGuide to="/food" label="回到美食探索">找不到這項美食。</EmptyGuide>
  const place = byId[food.placeId]
  const facts = [[food.placeId ? '地標美食' : '哪裡找', food.location], ['地址', food.address], ['交通參考', food.station],
    ['營業時間', food.hours], ['餐點參考價', food.price], ['推薦點法', food.order]].filter(([, value]) => value)

  return <GuideDetail area={foodArea(food) + ' ・ ' + food.type} title={food.name} intro={food.intro} parent="/food"
    backLabel="美食探索" illustration={<FoodPicture food={food} />}
    actions={<div className="actions guide-actions"><FoodMapLink food={food} className="peach" /><FoodCheck food={food} /></div>}>
    {food.rank && <p className="guide-notice">漫漫私房榜第 {food.rank} 名・{food.reason}</p>}
    {food.manualReview && <p className="guide-notice">行前提醒｜{food.manualReview}</p>}
    <section>
      <h2>怎麼吃</h2>
      <GuideFacts items={facts} />
      {food.tip && <p>{food.tip}</p>}
    </section>
    {place && <section>
      <h2>吃完接著玩</h2>
      <Link className="guide-pair" to={spotPath(place.id)}>
        <PlacePicture place={place} /><span>{place.name} →<small>{place.area}</small></span>
      </Link>
    </section>}
    <GuideSources checkedOn={food.checkedOn} links={[[food.sourceName, food.source], ...(food.extraSources || [])]} />
  </GuideDetail>
}
