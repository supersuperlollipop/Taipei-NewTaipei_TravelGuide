import React from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { foodById, foodByPlace, foods, mustDishes } from './food'
import { nearbyByPlace, nextStops } from './nearby'
import { mapSearchUrl, NearbyFoodList } from './NearbyFood'
import { findFood, streetShops } from './food-explore'
import { streetMenus } from './street-menu'
import { StreetMenu } from './StreetMenu'
import { byId } from './travel'
import { FoodStreet, FoodCheck, FoodHeart, FoodPicture } from './FoodStreet'
import { Favorite, Picture, PlacePicture, useTravel } from './ui'
import { ShopBook } from './ShopBook'
import { foodLanguage } from './i18n/food-language'
import { useLanguage } from './i18n/Language'
import { directions, extraStops } from './i18n/nearby-text'
import { streets } from './i18n/streets'
import { stationLabel } from './i18n/stories'
import { PlaceStory } from './PlaceStory'
import { allStations, metroPath } from './metro-lines'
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

function FilterSelect({ title, value, onChange, all, options, display }) {
  return <label>
    <span>{title}</span>
    <select value={value} onChange={event => onChange(event.target.value)}>
      <option value="">{all}</option>
      {options.map(option => <option key={option} value={option}>{display(option)}</option>)}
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

function Results({ count, filtered, reset }) {
  const { t } = useLanguage()
  return <div className="guide-results">
    <p role="status">{count}</p>
    {filtered && <button className="inline-link" onClick={reset}>{t.clear}</button>}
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

function FoodMapLink({ food, className }) {
  const { t, shopName } = foodLanguage(useLanguage())
  return <a className={className} href={mapSearchUrl(food.address + ' ' + food.name)}
    aria-label={t.在地圖上找店家 + " · " + shopName(food)} target="_blank" rel="noreferrer">{t.在地圖上找店家} ↗</a>
}

const foodTabs = [
  ['all', '全部店家'], ...streetShops,
  ['must', '來臺必吃'], ['rank', '餐廳排行榜'], ['book', '打卡手帳'], ['saved', '美食收藏'],
]

function FoodJournal({ checked }) {
  const { t, cityName } = foodLanguage(useLanguage())
  return <section className="food-journal" aria-label={t.我的美食足跡}>
    <Picture name="passport/cheer" />
    <div>
      {cities.map(city => {
        const count = checked.filter(shop => shop.area.startsWith(city)).length
        const total = foods.filter(shop => shop.area.startsWith(city)).length
        return <label key={city}>{cityName(city)}
          <progress max={total} value={count} />
          <span>{count} / {total}</span>
        </label>
      })}
    </div>
  </section>
}

function ShopCard({ food, returnSearch, ranked }) {
  const { t, describe } = foodLanguage(useLanguage())
  const { checkins } = useTravel()
  const info = describe(food)
  return <article className="postcard paper guide-card shop-card">
    <Link to={foodPath(food.id)} state={{ returnSearch }}>
      <div className="shop-picture">
        <FoodPicture food={food} />
        {checkins.ids.includes(food.id) && <span className="taste-mark">{t.已打卡}</span>}
      </div>
      {ranked && <span className="food-rank" data-medal={food.rank <= 3}>{t.foodRank.replace('#', food.rank)}</span>}
      <small>{info.area} · {info.type}</small>
      <h2>{info.name}</h2>
      <p className="guide-card-summary">{ranked ? info.reason : info.intro}</p>
      <p className="shop-price">{info.price}</p>
    </Link>
    <FoodHeart food={food} />
    <div className="shop-actions">
      <FoodMapLink food={food} className="inline-link" />
      <FoodCheck food={food} />
    </div>
  </article>
}

export function Food() {
  const { t, count, term, cityName, districtName } = foodLanguage(useLanguage())
  const { checkins, savedFood } = useTravel()
  const { params, change, setParams } = useFilters()
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  const district = params.get('district') || ''
  const type = params.get('type') || ''
  const tab = foodTabs.find(([id]) => id === params.get('view'))?.[0] || 'all'
  const dish = tab === 'must' && mustDishes.includes(params.get('dish')) ? params.get('dish') : ''
  const districts = [...new Set(foods.filter(food => food.area.startsWith(city)).map(districtOf))]
  const tasting = tab === 'must' && !dish
  const checked = checkins.ids.map(id => foodById[id])
  const saved = savedFood.ids.map(id => foodById[id])
  const tried = new Set(checked.map(food => food.dish))
  const { list, choices } = findFood({ tab, dish, city, district, type, query, checked, saved })
  const filtered = Boolean(query || city || district || type)
  const clear = () => setParams({ view: tab, ...(dish && { dish }) }, { replace: true })
  const intro = React.useRef(null)
  function chooseDish(name) {
    change('dish', name)
    intro.current?.scrollIntoView({ block: 'start' })
  }
  function switchTab(id) {
    const next = new URLSearchParams(params)
    next.delete('dish')
    next.set('view', id)
    setParams(next)
  }
  const menu = streetMenus.find(m => m.id === params.get('menu'))
  const street = !params.size || !!menu
  React.useEffect(() => { window.scrollTo(0, 0) }, [tab, street])
  if (street) return <>
    <FoodStreet tried={tried} />
    {menu && <StreetMenu key={menu.id} menu={menu} />}
  </>
  return <section className="wrap page guide-page food-page">
    <Link className="inline-link guide-back" to="/food">← {t.回童話美食街}</Link>
    <header className="food-header">
      <Picture name="pudding" />
      <h1>{t[foodTabs.find(([id]) => id === tab)[1]]}</h1>
      <button className="food-book" onClick={() => setParams({ view: 'book' })}>
        <Picture name="notebook" /><span>{t.我的美食足跡}<strong>{count(checked.length)}</strong></span>
      </button>
    </header>
    <div className="guide-themes food-tabs" role="group" aria-label={t.美食主題}>
      {foodTabs.map(([id, label]) => <button key={id} aria-pressed={tab === id}
        onClick={() => switchTab(id)}>{t[label]}</button>)}
    </div>
    <GuideFilters query={query} setQuery={value => change('q', value)} queryLabel={t.搜尋美食} placeholder={t.店名或餐點}>
      <FilterSelect display={cityName} title={t.city} value={city} onChange={value => change('city', value)} all={t.both} options={cities} />
      <FilterSelect display={districtName} title={t.district} value={district} onChange={value => change('district', value)} all={t.全部行政區} options={districts} />
      <FilterSelect display={key => t[key]} title={t.美食類型} value={type} onChange={value => change('type', value)} all={t.全部類型} options={foodTypeOptions} />
    </GuideFilters>
    <div className="food-intro" ref={intro}>
      {tab === 'book' && <FoodJournal checked={checked} />}
      {tab === 'rank' && <p><b>{t.漫漫私房榜} · {t.foodTop}</b>　{t.rankGuide}</p>}
      {['book', 'famous', 'local', 'saved', 'all'].includes(tab) && <p>{t[tab + 'Guide']}</p>}
      {tasting && <p><b>{t.必吃足跡}　{mustDishes.filter(name => tried.has(name)).length} / {mustDishes.length}</b>　{t.mustGuide}</p>}
      {dish && <p><button className="inline-link" onClick={() => change('dish', '')}>← {t.返回必吃清單}</button>　<b>{term(dish)}</b></p>}
    </div>
    <Results count={count(tasting ? choices.length : list.length, tasting)} filtered={filtered} reset={clear} />
    {!list.length ? <EmptyGuide>
      {tab === 'book' && !checked.length ? t.emptyBook
        : tab === 'saved' && !saved.length ? t.emptySaved : t.emptyShops}
      <button className="peach" onClick={() => setParams({ view: 'all' })}>{t.探索全部店家}</button>
    </EmptyGuide> : <div className="grid guide-grid food-grid">
      {tasting ? choices.map(({ name, shops }) => <button key={name} className="postcard paper dish-choice"
        onClick={() => chooseDish(name)}>
        <FoodPicture food={shops[0]} />
        <strong>{term(name)}</strong>
        <span>{tried.has(name) && '✓ ' + t.已打卡 + ' · '}{count(shops.length)} →</span>
      </button>) : list.map(food => <ShopCard key={food.id} food={food} ranked={tab === 'rank'} returnSearch={params.toString()} />)}
    </div>}
  </section>
}

function GuideBack({ parent, backLabel }) {
  const { t, lang } = useLanguage()
  const { state } = useLocation()
  const navigate = useNavigate()
  if (state?.fromStreetMenu) return <button className="inline-link guide-back"
    onClick={() => navigate(-1)}>← {t.backMenu}</button>
  const from = state?.metroFrom
  const station = from && allStations.find(s => s.code === from.code && s.line.id === from.line)
  const listLink = state?.returnSearch ? parent + '?' + state.returnSearch : parent
  return <Link className="inline-link guide-back" to={state?.fromPassport ? '/passport' : station ? metroPath(station) : listLink}
    state={state?.fromPassport ? { returnView: state.fromPassport }
      : state?.exploreKey ? { exploreKey: state.exploreKey } : undefined}>
    ← {state?.fromPassport ? t.passport : station ? t.metro + ' · ' + stationLabel(station, lang) : backLabel}
  </Link>
}

function GuideFacts({ items }) {
  return <dl className="guide-facts">
    {items.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}
  </dl>
}

export function AttractionDetail() {
  const { t, original, shopName, term } = foodLanguage(useLanguage())
  const { id } = useParams()
  const place = Object.hasOwn(byId, id) ? byId[id] : null
  if (!place && Object.hasOwn(nextStops, id)) return <NextStopDetail stop={nextStops[id]} />
  if (!place) return <EmptyGuide to="/attractions" label={t.attractions}>{t.missingPlace}</EmptyGuide>
  const food = foodByPlace[id]
  const address = <a className="story-address" href={googleMaps(place)} target="_blank" rel="noopener noreferrer">
    {!original && <span lang="en">{streets[id]}</span>}
    <span lang="zh-TW">{place.mapName && <>{place.mapName}<br /></>}{place.address}</span>
  </a>

  return <PlaceStory key={place.id} place={place} address={address} directions={googleMaps(place, true)}
    back={<GuideBack parent="/attractions" backLabel={t.attractions} />}
    food={nearbyByPlace[id] ? <NearbyFoodList route={nearbyByPlace[id]} /> : food && <Link className="guide-pair" to={foodPath(food.id)}>
      <FoodPicture food={food} /><span>{shopName(food)} →<small>{original ? food.location : term(food.dish)}</small></span>
    </Link>} />
}

function NextStopDetail({ stop }) {
  const { t, name, nextStopName, translated } = useLanguage()
  const start = byId[stop.placeId]
  return <article className="wrap page next-stop">
    <Link className="inline-link guide-back" to={'/map?spot=' + start.id}>← {t.returnMap} · {name(start)}</Link>
    <div className="paper">
      <Picture name="map" />
      <h1 className="heading">{nextStopName(stop)}</h1>
      <p>{translated(extraStops[stop.id], stop.intro)}</p>
      <GuideFacts items={[[t.address, <span lang="zh-TW">{stop.address}</span>],
        [t.directions, translated(directions[start.id], stop.directions)]]} />
      <a className="peach" href={googleMaps(stop, true)} target="_blank" rel="noreferrer">{t.navigate} ↗</a>
      <a className="inline-link" href={stop.source} target="_blank" rel="noreferrer">{t.placeSource} ↗</a>
    </div>
  </article>
}

export function FoodDetail() {
  const { t } = useLanguage()
  const { id } = useParams()
  const food = Object.hasOwn(foodById, id) ? foodById[id] : null
  if (!food) return <EmptyGuide to="/food" label={t.food}>{t['找不到這項美食。']}</EmptyGuide>
  return <ShopBook key={id} food={food} directions={googleMaps(food, true)} map={googleMaps(food)}
    back={<GuideBack parent="/food" backLabel={t.food} />} />
}
