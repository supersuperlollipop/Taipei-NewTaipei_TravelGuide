import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from './i18n/Language'
import LanguagePicker from './i18n/LanguagePicker'
import { foodLanguage } from './i18n/food-language'
import { Link, useSearchParams } from 'react-router-dom'
import { foodById, foods, mustDishes } from './food'
import { drawFood, findFood, streetScenes, streetShops } from './food-explore'
import { art, Picture, useTravel } from './ui'
import { SceneSwitch } from './Scene'
import { useSceneBlend } from './useSceneBlend'
import './food-street.css'
import './street-light.css'
import { StreetShops } from './StreetShops'
import { StreetCat, StreetChef } from './StreetFriends'

const postcards = ['xiaolongbao', 'jiufen-taro-balls', 'yong-kang-beef-noodles']
const stickers = {
  小籠包: 'dumplings', 滷肉飯: 'pork', 牛肉麵: 'beef', 芋圓: 'taro',
  豆漿燒餅: 'soy', 阿給: 'agei', 蚵仔煎: 'oyster', 雞肉飯: 'chicken', 胡椒餅: 'pepper',
}
const podium = findFood({ tab: 'rank' }).list.slice(0, 3)

export function FoodPicture({ food }) {
  const x = (food.artIndex % 2) * 100
  const y = Math.floor(food.artIndex / 2) * 100 / 3
  const backgroundImage = `url('${art(food.artSheet)}')`
  return <div className="food-picture" aria-hidden="true"
    style={{ backgroundImage, backgroundPosition: x + '% ' + y + '%' }} />
}

export function FoodCheck({ food }) {
  const { t, shopName } = foodLanguage(useLanguage())
  const { checkins, checkIn } = useTravel()
  const done = checkins.ids.includes(food.id)
  return <button className="food-check" aria-pressed={done} onClick={() => checkIn(food)}
    aria-label={shopName(food) + ' · ' + (done ? t.取消打卡 : t.打卡)}>
    {done ? '✓ ' + t.已打卡 : '＋ ' + t.打卡}
  </button>
}

export function FoodHeart({ food, showLabel = false }) {
  const { t, shopName } = foodLanguage(useLanguage())
  const { savedFood, toggleFood } = useTravel()
  const saved = savedFood.ids.includes(food.id)
  return <button className="favorite" aria-pressed={saved} onClick={() => toggleFood(food)}
    aria-label={(saved ? t.取消收藏 : t.heart) + ' · ' + shopName(food)}>
    <span aria-hidden="true">{saved ? '♥' : '♡'}</span>{showLabel && (saved ? t.hearted : t.heart)}
  </button>
}

function FoodDraw({ mode, greeting, onGreet, spinning, onSpin }) {
  const { t, shopName, area, term } = foodLanguage(useLanguage())
  const dialog = useRef(null)
  const [food, setFood] = useState(null)
  function draw() {
    setFood(drawFood(food))
    dialog.current.showModal()
  }
  return <>
    <StreetChef mode={mode} greeting={greeting} onGreet={onGreet}
      spinning={spinning} onDraw={() => onSpin(draw)} />
    <dialog ref={dialog} className="meal-ticket paper" aria-labelledby="meal-title">
      <LanguagePicker />
      <button className="meal-close" aria-label={t.close} onClick={() => dialog.current.close()}>×</button>
      <h2 id="meal-title">{t.漫漫的美食扭蛋}</h2>
      <div aria-live="polite" aria-atomic="true">
        {food && <div key={food.id} className="draw-result">
          <FoodPicture food={food} />
          <h3>{shopName(food)}</h3>
          <p>{area(food)} · {term(food.dish)}</p>
        </div>}
      </div>
      <div className="actions">
        <button onClick={draw}>{t.again}</button>
        {food && <Link className="peach" to={'/food/' + food.id}>{t.看看店家} →</Link>}
      </div>
    </dialog>
  </>
}

const sceneKey = 'shuangbei.food.scene'

export function savedScene() {
  try {
    const name = localStorage.getItem(sceneKey)
    if (Object.hasOwn(streetScenes, name)) return name
  } catch { /* 無法讀取時沿用晴天 */ }
  return 'sun'
}

function StreetWeather({ mode }) {
  return <>
    <div className="street-tint" />
    {mode !== 'sun' && <div className="street-lights"><i /><i /><i /><i /></div>}
    {mode === 'night' && <div className="street-stars"><i /><i /><i /><i /><i /><i /></div>}
    {mode === 'sunset' && <div className="street-motes"><i /><i /><i /><i /><i /></div>}
    {mode === 'sun' && <div className="street-butterfly" />}
    {mode === 'rain' ? <div className="street-shower">
      <i /><i /><i /><i />
      <div className="eave-drops"><i /><i /><i /><i /></div>
    </div> : <div className="street-petals"><i /><i /><i /><i /><i /></div>}
    <div className="street-shimmer"><i /><i /><i /></div>
  </>
}

const mobileStreet = '(max-width: 740px)'
function preloadStreet() {
  const index = matchMedia(mobileStreet).matches ? 1 : 0
  return Object.values(streetScenes).map(names => art('street/' + names[index]))
}

function StreetArt({ layers }) {
  return <div className="street-art" aria-hidden="true">
    {layers.map(({ key, mode, phase }) => {
      const [wide, square] = streetScenes[mode]
      return <div key={key} className="street-frame scene-layer" data-sky={mode} data-blend={phase}>
        <picture>
          <source media={mobileStreet} srcSet={art('street/' + square)} />
          <img src={art('street/' + wide)} alt="" decoding="async" fetchPriority="high" />
        </picture>
        {phase !== 'wait' && <>
          <div className="cat-paving" style={{
            '--wide-street': 'url(' + art('street/' + wide) + ')',
            '--square-street': 'url(' + art('street/' + square) + ')',
          }} />
          <StreetWeather mode={mode} />
        </>}
      </div>
    })}
    <div className="bun-steam"><i /><i /><i /></div>
    <div className="tea-fizz"><i /><i /><i /></div>
  </div>
}

function StreetScene() {
  const { t } = useLanguage()
  const { checkins } = useTravel()
  const [params, setParams] = useSearchParams()
  const [initial] = useState(savedScene)
  const scene = useSceneBlend(initial, preloadStreet)
  const { current } = scene
  const mode = scene.pending?.mode ?? current?.mode
  const [action, setAction] = useState(null)
  const [friend, setFriend] = useState(null)
  const nextShop = useRef(0)
  const entering = params.get('menu')

  // 只有扭蛋需要等搖動結束。進店直接跟隨連結，街景和菜單同時開始過渡。
  useEffect(() => {
    if (!action && !friend) return
    const timer = setTimeout(() => {
      if (action) {
        setAction(null)
        action.draw()
      }
      setFriend(null)
    }, action ? 640 : 4200)
    function cancel(event) {
      if (event.key === 'Escape') {
        setFriend(null)
        setAction(null)
      }
    }
    window.addEventListener('keydown', cancel)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', cancel)
    }
  }, [action, friend])

  function enter(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (action) event.preventDefault()
    else setFriend(null)
  }
  function spin(draw) {
    if (action) return
    setFriend(null)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw()
    else setAction({ draw })
  }
  function guide() {
    if (action) return
    setFriend(streetShops[nextShop.current][0])
    nextShop.current = (nextShop.current + 1) % streetShops.length
  }

  useEffect(() => {
    if (!current) return
    try { localStorage.setItem(sceneKey, current.mode) } catch { /* 本頁仍能切換 */ }
  }, [current])

  function select(mode) {
    setFriend(null)
    scene.select(mode)
  }
  function search(event) {
    event.preventDefault()
    const q = event.currentTarget.elements.q.value.trim()
    setParams(q ? { view: 'all', q } : { view: 'all' })
  }
  return <div className="street-window">
    <header ref={scene.root} className="street-scene" data-enter={entering} data-light={current?.mode} aria-busy={!!scene.pending}>
      <StreetArt layers={scene.layers} />
      {scene.failed && <span role="status" className="street-error">{t['街景載入失敗，請重新選擇場景']}</span>}
      <h1>{t.童話美食街}</h1>
      <form role="search" onSubmit={search} className="street-search paper">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="m15 15 7 7" />
        </svg>
        <input aria-label={t.搜尋美食} name="q" type="search" placeholder={t.店名或餐點} />
        <button className="peach" aria-label={t.搜尋}>→</button>
      </form>
      <SceneSwitch label={t.美食街場景} allowAuto={false} scene={{ mode, select }} />
      <Link to="?view=book" className="street-diary">
        {t.打卡手帳} <span>{checkins.ids.length} / {foods.length}</span>
      </Link>
      <StreetShops entering={entering} suggested={friend} onEnter={enter} />
      <FoodDraw mode={current?.mode ?? 'sun'} greeting={friend === 'chef'}
        onGreet={() => !action && setFriend(friend === 'chef' ? null : 'chef')}
        spinning={!!action?.draw} onSpin={spin} />
      {current && <StreetCat friend={friend} onGuide={guide} />}
      <Link to="?view=rank" className="street-ranking"><span>{t.餐廳排行榜}</span></Link>
    </header>
  </div>
}

function Highlights() {
  const { t, shopName, district, term } = foodLanguage(useLanguage())
  return <section className="street-picks">
    <div className="street-tools">
      <h2><Picture name="notebook" />{t.美食手帳}</h2>
      <Link to="?view=all">{t.seeShops.replace('#', foods.length)} 〉</Link>
    </div>
    <div className="street-cards">
      {postcards.map(id => {
        const food = foodById[id]
        return <article className="postcard taped paper" key={id}>
          <Link to={'/food/' + id}>
            <Picture name={'street/' + id} />
            <h3>{shopName(food)}</h3>
            <small>{district(food)} · {term(food.dish)}</small>
          </Link>
          <FoodHeart food={food} />
          <FoodCheck food={food} />
        </article>
      })}
    </div>
  </section>
}

function DishBook({ tried }) {
  const { t } = useLanguage()
  const count = mustDishes.filter(name => tried.has(name)).length
  return <section className="dish-book">
    <div className="dish-pages" aria-hidden="true">
      <Picture name="street/dumplings" /><Picture name="street/pork" />
    </div>
    <div>
      <h2><Link to="?view=must">{t.來臺必吃圖鑑}</Link></h2>
      <div className="dish-count">
        {count} / {mustDishes.length}
        <progress aria-label={t.必吃料理打卡進度} value={count} max={mustDishes.length} />
      </div>
    </div>
  </section>
}

function FoodPodium() {
  const { t, shopName } = foodLanguage(useLanguage())
  return <section className="food-podium">
    <h2><Link to="?view=rank"><Picture name="passport/trophy" />{t.漫漫私房榜}</Link></h2>
    <ol>
      {podium.map(food => <li key={food.id}>
        <Link to={'/food/' + food.id} title={shopName(food)} aria-label={t.foodRank.replace('#', food.rank) + ' · ' + shopName(food)}>
          <Picture name={'street/' + stickers[food.dish]} />
          <span>{food.rank}</span>
        </Link>
      </li>)}
    </ol>
  </section>
}

export function FoodStreet({ tried }) {
  return <section className="food-street">
    <StreetScene />
    <div className="wrap">
      <Highlights />
      <div className="street-books">
        <DishBook tried={tried} />
        <FoodPodium />
      </div>
    </div>
  </section>
}
