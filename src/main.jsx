import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { places, themes, byId } from './travel'
import { TravelContext, useTravel, useCollection, Header, Footer, Picture } from './ui'
import TravelMap from './TravelMap'
import { PassportPage, PassportProvider } from './Passport'
import { SceneSwitch, useScene } from './Scene'
import Metro from './Metro'
import '@fontsource/noto-serif-tc/800.css'
import './styles.css'
import './map.css'
import './passport.css'
import './passport-effects.css'
import './scene.css'
import { foodById } from './food'
import { AttractionDetail, Food, FoodDetail, PlaceGrid } from './Guide'
import { Attractions } from './ExplorePage'
import { Registration, useMember } from './Registration'
import { SiteInfo } from './SiteInfo'
import './registration.css'
import './member.css'
import { LanguageProvider, useLanguage } from './i18n/Language'
import TravelTools from './i18n/TravelTools'
import LanguagePicker from './i18n/LanguagePicker'
import '@fontsource/noto-sans-thai/thai-700.css'
import '@fontsource/noto-sans-myanmar/myanmar-700.css'
import '@fontsource/noto-serif-jp/700.css'
import '@fontsource/noto-serif-kr/700.css'
import './i18n/language.css'
import './i18n/food.css'
import { foodLanguage } from './i18n/food-language'

const detail = place => '/attractions/' + place.id

function Home() {
  const { t } = useLanguage()
  return <>
    <h1 className="sr-only">{t.brand}</h1>
    <TravelMap />
    <section className="wrap themes">
      <h2 className="heading"><span>{t.style}</span></h2>
      <p className="note">{t.intro}</p>
      <div className="theme-links">
        {themes.map(theme => <Link key={theme.name} to={'/attractions?theme=' + theme.name}>
          <Picture name={theme.art} loading="lazy" /><span>{t[theme.name]}</span>
        </Link>)}
      </div>
      <TravelTools />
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
        <Link to={detail(place)}><Picture name={place.position ? id : place.view} /><div><h2>{i + 1}．{place.name}</h2>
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
  const { t, name, shopName } = foodLanguage(useLanguage())
  const member = useMember()
  const favorites = useCollection('shuangbei.favorites')
  const plan = useCollection('shuangbei.plan')
  const savedFood = useCollection('shuangbei.food.favorites', foodById)
  const checkins = useCollection('shuangbei.food.checkins', foodById)
  const [toast, setToast] = useState(null)
  const location = useLocation()
  const passport = location.pathname === '/passport'
  // 開啟護照時保持地圖元件掛載，關閉後仍在原來的縮放和位置。
  const background = passport ? location.state?.map || { pathname: '/' } : location
  const shopOpen = Object.hasOwn(foodById, background.pathname.match(/^\/food\/([^/]+)\/?$/)?.[1])
  const expanded = background.pathname === '/map'
  const scene = useScene(background.pathname === '/' || expanded)
  const exploreMemory = useRef(null)
  useEffect(() => {
    if (background.pathname !== '/attractions') window.scrollTo(0, 0)
  }, [background.pathname])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), 2400)
    return () => clearTimeout(timeout)
  }, [toast])
  function save(key, next, message) {
    const saved = (key === 'favorites' ? favorites : plan).save(next)
    setToast({ message: saved ? message : t.temporary })
  }
  function toggle(key, place) {
    const { ids } = key === 'favorites' ? favorites : plan
    const remove = ids.includes(place.id)
    const next = remove ? ids.filter(id => id !== place.id) : [...ids, place.id]
    save(key, next, key === 'favorites' ? name(place) + ' · ' + (remove ? t.removed : t.saved)
      : name(place) + ' · ' + (remove ? t.planRemoved : t.planAdded))
  }
  function toggleFood(food) {
    const { ids } = savedFood
    const remove = ids.includes(food.id)
    const saved = savedFood.save(remove ? ids.filter(id => id !== food.id) : [food.id, ...ids])
    const message = shopName(food) + ' · ' + (remove ? t.removed : t.saved)
    setToast({ message: saved ? message : t.temporary })
  }
  function checkIn(food) {
    const { ids } = checkins
    const cancel = ids.includes(food.id)
    const saved = checkins.save(cancel ? ids.filter(id => id !== food.id) : [food.id, ...ids])
    const message = shopName(food) + ' · ' + (cancel ? t.已取消打卡 : t['打卡成功！'])
    setToast({ message: saved ? message : t.temporary })
  }
  return <TravelContext.Provider value={{ member, favorites, plan, save, toggle, scene, checkins, checkIn, savedFood, toggleFood, toast }}>
    {expanded ? <header className="map-toolbar paper">
      <Link to="/" aria-label={t.back}>← <span>{t.home}</span></Link>
      <SceneSwitch scene={scene} />
      <LanguagePicker />
    </header> : !shopOpen && <Header />}
    <main lang={expanded || background.pathname === '/' || /^\/(?:attractions|food|metro)(?:\/|$)/.test(background.pathname) ? undefined : 'zh-TW'}>
      <Routes location={background}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Registration />} />
        <Route path="/privacy" element={<SiteInfo privacy />} />
        <Route path="/terms" element={<SiteInfo />} />
        <Route path="/map" element={<TravelMap expanded />} />
        <Route path="/attractions" element={<Attractions memory={exploreMemory} />} />
        <Route path="/attractions/:id" element={<AttractionDetail />} />
        <Route path="/food" element={<Food />} />
        <Route path="/food/:id" element={<FoodDetail />} />
        <Route path="/favorites" element={<section className="wrap page">
          <h1 className="heading">我的收藏</h1>
          <p className="note"><Link className="peach" to="/food?view=saved">美食收藏・{savedFood.ids.length} 家 →</Link></p>
          {favorites.ids.length ? <><p className="note">收藏保存在這個瀏覽器。</p>
            <PlaceGrid list={favorites.ids.map(id => byId[id])} /></> : <Empty>點選景點旁的愛心，就能在這裡找到它。</Empty>}
        </section>} />
        <Route path="/metro" element={<Metro />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="*" element={<Empty>找不到這個頁面。</Empty>} />
      </Routes>
      {passport && <PassportPage />}
    </main>
    {!expanded && !shopOpen && background.pathname !== '/login' && <Footer compact={background.pathname === '/attractions' ? 'wave'
      : background.pathname.startsWith('/food/') || (background.pathname === '/food' && !background.search) ? 'street/chef' : null} />}
    <div role="status" className={toast ? 'toast' : ''}>{toast?.message}</div>
  </TravelContext.Provider>
}

// GitHub Pages 直接開啟子頁時會補上目錄斜線，站內路由一律使用同一種寫法。
const base = import.meta.env.BASE_URL
const { pathname, search, hash } = window.location
if (pathname.startsWith(base) && pathname !== base && pathname.endsWith('/')) {
  window.history.replaceState(window.history.state, '', pathname.slice(0, -1) + search + hash)
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={base}><LanguageProvider><PassportProvider><App /></PassportProvider></LanguageProvider></BrowserRouter>
)
