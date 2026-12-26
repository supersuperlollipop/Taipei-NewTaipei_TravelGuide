import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { themes } from './travel'
import { TravelContext, useCollection, Header, Footer, Picture } from './ui'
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
import { AttractionDetail, Food, FoodDetail } from './Guide'
import { Empty, Favorites, Planner } from './Collections'
import { Attractions } from './ExplorePage'
import { Registration, useMember } from './Registration'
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
import './i18n/passport.css'
import './i18n/member.css'
import { foodLanguage } from './i18n/food-language'

const SiteInfo = lazy(() => import('./SiteInfo'))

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

function App() {
  const language = useLanguage()
  const { t } = language
  const member = useMember()
  const favorites = useCollection('shuangbei.favorites')
  const plan = useCollection('shuangbei.plan')
  const savedFood = useCollection('shuangbei.food.favorites', foodById)
  const checkins = useCollection('shuangbei.food.checkins', foodById)
  const [notice, setNotice] = useState(null)
  // 提示還在顯示時切換語言，連同景點或店名一起更新，不延長提示時間。
  const toast = useMemo(() => {
    if (!notice) return null
    const { t, name, shopName } = foodLanguage(language)
    const label = notice.place ? name(notice.place) : notice.foodId ? shopName(foodById[notice.foodId]) : ''
    return { message: (label ? label + ' · ' : '') + t[notice.key] }
  }, [notice, language])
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
    if (!notice) return
    const timeout = setTimeout(() => setNotice(null), 2400)
    return () => clearTimeout(timeout)
  }, [notice])
  function save(key, next, messageKey, place) {
    const saved = (key === 'favorites' ? favorites : plan).save(next)
    setNotice(saved ? { key: messageKey, place } : { key: 'temporary' })
  }
  function toggle(key, place) {
    const { ids } = key === 'favorites' ? favorites : plan
    const remove = ids.includes(place.id)
    const next = remove ? ids.filter(id => id !== place.id) : [...ids, place.id]
    const messageKey = key === 'favorites' ? (remove ? 'removed' : 'saved') : (remove ? 'planRemoved' : 'planAdded')
    save(key, next, messageKey, place)
  }
  function toggleFood(food) {
    const { ids } = savedFood
    const remove = ids.includes(food.id)
    const saved = savedFood.save(remove ? ids.filter(id => id !== food.id) : [food.id, ...ids])
    setNotice(saved ? { key: remove ? 'removed' : 'saved', foodId: food.id } : { key: 'temporary' })
  }
  function checkIn(food) {
    const { ids } = checkins
    const cancel = ids.includes(food.id)
    const saved = checkins.save(cancel ? ids.filter(id => id !== food.id) : [food.id, ...ids])
    setNotice(saved ? { key: cancel ? '已取消打卡' : '打卡成功！', foodId: food.id } : { key: 'temporary' })
  }
  return <TravelContext.Provider value={{ member, favorites, plan, save, toggle, scene, checkins, checkIn, savedFood, toggleFood, toast }}>
    {expanded ? <header className="map-toolbar paper">
      <Link to="/" aria-label={t.back}>← <span>{t.home}</span></Link>
      <SceneSwitch scene={scene} />
      <LanguagePicker />
    </header> : !shopOpen && <Header />}
    <main>
      <Routes location={background}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Registration />} />
        <Route path="/privacy" element={<Suspense fallback={<p role="status">{t.privacy}…</p>}><SiteInfo privacy /></Suspense>} />
        <Route path="/terms" element={<Suspense fallback={<p role="status">{t.terms}…</p>}><SiteInfo /></Suspense>} />
        <Route path="/map" element={<TravelMap expanded />} />
        <Route path="/attractions" element={<Attractions memory={exploreMemory} />} />
        <Route path="/attractions/:id" element={<AttractionDetail />} />
        <Route path="/food" element={<Food />} />
        <Route path="/food/:id" element={<FoodDetail />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/metro" element={<Metro />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="*" element={<Empty>{t.notFound}</Empty>} />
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
