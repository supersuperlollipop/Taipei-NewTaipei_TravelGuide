import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useParams, useLocation, useSearchParams } from 'react-router-dom'
import { places, themes, stories, byId, matches } from './travel'
import { TravelContext, useTravel, useCollection, Header, Footer, Picture, PlacePicture, Favorite } from './ui'
import TravelMap from './TravelMap'
import { PassportProvider, StampButton } from './Passport'
import '@fontsource/noto-serif-tc/800.css'
import './styles.css'
import './map.css'
import './passport.css'

const detail = place => '/attractions/' + place.id
const onMap = place => '/map?spot=' + place.id

function Home() {
  return <>
    <h1 className="sr-only">雙北漫遊</h1>
    <TravelMap />
    <section className="wrap themes">
      <h2 className="heading">今天想怎麼玩？</h2>
      <div className="theme-links">
        {themes.map(t => <Link key={t.name} to={'/attractions?theme=' + t.name}>
          <Picture name={t.art} loading="lazy" /><span>{t.name}</span>
        </Link>)}
      </div>
    </section>
    <section className="wrap journal">
      <h2 className="heading">旅行手帳</h2>
      <div className="grid">
        {stories.map(s => <Link key={s.id} className="postcard paper taped" to={detail(byId[s.id])}>
          <PlacePicture place={byId[s.id]} />
          <small><Picture name="clock" />{s.time}</small>
          <h3>{s.title}</h3>
          <p>{byId[s.id].stops.join(' → ')}</p>
        </Link>)}
      </div>
    </section>
  </>
}

function Empty({ children }) {
  return <div className="empty">
    <Picture name="puzzled" />
    <p>{children}</p>
    <Link className="peach" to="/attractions">探索景點 →</Link>
  </div>
}

function PlaceGrid({ list, food = false }) {
  return <div className="grid">
    {list.map(place => <article key={place.id} className="postcard paper">
      <Link to={detail(place)}>
        <PlacePicture place={place} />
        <small>{place.area}</small>
        <h2>{food ? place.food.name : place.name}</h2>
        {food && <p>{place.food.note}</p>}
      </Link>
      <Favorite place={place} />
      {food && <Link className="inline-link" to={detail(place)}>附近景點・{place.name} →</Link>}
    </article>)}
  </div>
}

function Attractions() {
  const [params, setParams] = useSearchParams()
  const theme = params.get('theme') || ''
  const query = params.get('q') || ''
  const city = params.get('city') || ''
  function change(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const list = places.filter(place => (!theme || place.themes.includes(theme))
    && place.area.startsWith(city) && matches(place, query))
  return <section className="wrap page">
    <h1 className="heading">探索景點</h1>
    <div className="filters">
      <div>
        <input type="search" aria-label="搜尋景點" placeholder="景點、美食或捷運站" value={query}
          onChange={e => change('q', e.target.value)} />
        <select value={city} aria-label="選擇城市" onChange={e => change('city', e.target.value)}>
          <option value="">雙北全區</option><option>臺北市</option><option>新北市</option>
        </select>
      </div>
      <div>
        {['', ...themes.map(t => t.name)].map(name =>
          <button key={name} aria-pressed={theme === name} onClick={() => change('theme', name)}>{name || '全部主題'}</button>)}
      </div>
    </div>
    {list.length ? <PlaceGrid list={list} /> : <div className="empty">
      <p>沒有符合條件的景點。</p><button className="peach" onClick={() => setParams({})}>清除篩選</button>
    </div>}
  </section>
}

function Detail() {
  const { id } = useParams()
  const { plan, toggle } = useTravel()
  const place = places.find(p => p.id === id)
  if (!place) return <Empty>找不到這個景點。</Empty>
  const added = plan.ids.includes(id)
  return <article className="wrap detail page">
    <div className="photo paper taped"><PlacePicture place={place} /><Favorite place={place} /></div>
    <div>
      <small>{place.area}</small>
      <h1>{place.name}</h1>
      <StampButton place={place} />
      <p>{place.intro}</p>
      <h2>散步路線</h2>
      <p>{place.stops.join(' → ')}</p>
      <p>交通參考｜{place.station}</p>
      {place.food && <><h2>{place.food.name}</h2><p>{place.food.note}</p></>}
      <div className="references">
        <a href={place.source} target="_blank" rel="noreferrer">官方景點資訊 ↗</a>
        {place.food?.source && <a href={place.food.source} target="_blank" rel="noreferrer">美食資料 ↗</a>}
      </div>
      <div className="actions">
        <Link className="peach" to={onMap(place)}>在地圖上看</Link>
        <button className="outline" onClick={() => toggle('plan', place)}>{added ? '移出行程' : '加入行程'}</button>
        {added && <Link className="inline-link" to="/planner">查看行程 →</Link>}
      </div>
    </div>
  </article>
}

function Planner() {
  const { plan, save, toggle } = useTravel()
  const available = places.filter(place => !plan.ids.includes(place.id))
  function move(i, offset) {
    const next = [...plan.ids]
    const [id] = next.splice(i, 1)
    next.splice(i + offset, 0, id)
    save('plan', next, '已更新行程順序')
  }
  return <section className="wrap page planner">
    <h1 className="heading">行程規劃</h1>
    <p className="note">依照想去的順序安排景點，行程會保存在這個瀏覽器。</p>
    {available.length > 0 && <select aria-label="新增行程景點" value="" onChange={e => toggle('plan', byId[e.target.value])}>
      <option disabled value="">＋ 新增景點</option>
      {available.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>}
    {!plan.ids.length && <Empty>挑一個想去的地方，開始今天的旅程。</Empty>}
    <ol>{plan.ids.map((id, i) => {
      const place = byId[id]
      return <li key={id} className="paper">
        <Link to={detail(place)}><Picture name={id} /><div><h2>{i + 1}．{place.name}</h2>
          <small>{place.stops.join(' → ')}</small></div></Link>
        <div className="order">
          <button aria-label={'上移' + place.name} disabled={!i} onClick={() => move(i, -1)}>↑</button>
          <button aria-label={'下移' + place.name} disabled={i === plan.ids.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button aria-label={'移除' + place.name} onClick={() => toggle('plan', place)}>移除</button>
        </div>
      </li>
    })}</ol>
  </section>
}

function App() {
  const favorites = useCollection('shuangbei.favorites')
  const plan = useCollection('shuangbei.plan')
  const [toast, setToast] = useState(null)
  const { pathname } = useLocation()
  const expanded = pathname === '/map'
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), 2400)
    return () => clearTimeout(timeout)
  }, [toast])
  function save(key, next, message) {
    const saved = (key === 'favorites' ? favorites : plan).save(next)
    setToast({ message: saved ? message : '無法儲存，這次變更只在本頁有效' })
  }
  function toggle(key, place) {
    const { ids } = key === 'favorites' ? favorites : plan
    const remove = ids.includes(place.id)
    const next = remove ? ids.filter(id => id !== place.id) : [...ids, place.id]
    save(key, next, place.name + (remove ? '已移出' : '已加入') + (key === 'favorites' ? '收藏' : '行程'))
  }
  return <TravelContext.Provider value={{ favorites, plan, save, toggle }}>
    {!expanded && <Header />}
    <main>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<TravelMap expanded />} />
        <Route path="/attractions" element={<Attractions />} />
        <Route path="/attractions/:id" element={<Detail />} />
        <Route path="/food" element={<section className="wrap page">
          <h1 className="heading">在地美食</h1>
          <PlaceGrid list={places.filter(p => p.food)} food />
        </section>} />
        <Route path="/favorites" element={<section className="wrap page">
          <h1 className="heading">我的收藏</h1>
          {favorites.ids.length ? <><p className="note">收藏保存在這個瀏覽器。</p>
            <PlaceGrid list={favorites.ids.map(id => byId[id])} /></> : <Empty>點選景點旁的愛心，就能在這裡找到它。</Empty>}
        </section>} />
        <Route path="/planner" element={<Planner />} />
        <Route path="*" element={<Empty>找不到這個頁面。</Empty>} />
      </Routes>
    </main>
    {!expanded && <Footer />}
    <div role="status" className={toast ? 'toast' : ''}>{toast?.message}</div>
  </TravelContext.Provider>
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter><PassportProvider><App /></PassportProvider></BrowserRouter>
)
