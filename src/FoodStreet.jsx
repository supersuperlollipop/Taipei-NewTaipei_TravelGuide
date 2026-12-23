import React, { useEffect, useReducer, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { foodById, foods, mustDishes } from './food'
import { drawFood, findFood, streetScenes, streetShops } from './food-explore'
import { art, Picture, useTravel } from './ui'
import { SceneSwitch } from './Scene'
import { initialStreet, streetTransition } from './street-transition'
import './food-street.css'
import './street-light.css'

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
  const { checkins, checkIn } = useTravel()
  const done = checkins.ids.includes(food.id)
  return <button className="food-check" aria-pressed={done} onClick={() => checkIn(food)}
    aria-label={food.name + (done ? '，取消打卡' : '，美食打卡')}>
    {done ? '✓ 已打卡' : '＋ 打卡'}
  </button>
}

export function FoodHeart({ food }) {
  const { savedFood, toggleFood } = useTravel()
  const saved = savedFood.ids.includes(food.id)
  return <button className="favorite" aria-pressed={saved} onClick={() => toggleFood(food)}
    aria-label={(saved ? '取消收藏' : '收藏') + food.name}>
    <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
  </button>
}

function FoodDraw() {
  const dialog = useRef(null)
  const [food, setFood] = useState(null)
  function draw() {
    setFood(drawFood(food))
    dialog.current.showModal()
  }
  return <>
    <button className="street-draw" aria-haspopup="dialog" onClick={draw}>
      <span className="street-chef"><Picture name="street/chef" /></span>
      <span className="peach">今天吃什麼？ →</span>
    </button>
    <dialog ref={dialog} className="meal-ticket paper" aria-labelledby="meal-title">
      <button className="meal-close" aria-label="關閉扭蛋" onClick={() => dialog.current.close()}>×</button>
      <h2 id="meal-title">漫漫的美食扭蛋</h2>
      <div aria-live="polite" aria-atomic="true">
        {food && <div key={food.id} className="draw-result">
          <FoodPicture food={food} />
          <h3>{food.name}</h3>
          <p>{food.area}・{food.dish}</p>
        </div>}
      </div>
      <div className="actions">
        <button onClick={draw}>再抽一次</button>
        {food && <Link className="peach" to={'/food/' + food.id}>看看店家 →</Link>}
      </div>
    </dialog>
  </>
}

const sceneKey = 'shuangbei.food.scene'

function savedScene() {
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

function StreetArt({ scene, dispatch }) {
  const { frames, pending } = scene
  const mode = frames.at(-1)?.mode
  const layers = pending ? [...frames, pending] : frames
  return <div className="street-art" data-light={mode} aria-hidden="true">
    {layers.map(frame => {
      const { key, mode } = frame
      const [wide, square] = streetScenes[mode]
      const visible = frame !== pending
      return <div key={key} className="street-frame" data-sky={mode} hidden={!visible}
        onAnimationEnd={event => {
          if (event.target === event.currentTarget) dispatch({ type: 'settled', key })
        }}>
        <picture className={visible ? 'lit' : ''}>
          <source media="(max-width: 740px)" srcSet={art('street/' + square)} />
          <img src={art('street/' + wide)} alt=""
            onLoad={() => dispatch({ type: 'loaded', key, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })}
            onError={() => dispatch({ type: 'failed', key })} />
        </picture>
        {visible && <StreetWeather mode={mode} />}
      </div>
    })}
    <div className="bun-steam"><i /><i /><i /></div>
    <div className="tea-fizz"><i /><i /><i /></div>
    <StreetKitten />
  </div>
}

function StreetKitten() {
  return <svg className="street-kitten" viewBox="0 0 82 62" fill="#fff3dd" stroke="#793f30"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="46" cy="56" rx="30" ry="4" fill="#723b425c" stroke="none" />
    <g className="kitten-tail" fill="none">
      <path d="M25 37Q7 36 10 17T4 9" strokeWidth="7" />
      <path d="M25 37Q7 36 10 17T4 9" stroke="#e58444" strokeWidth="4" />
    </g>
    <g className="kitten-paws" strokeWidth="6" stroke="#995a40"><path d="M26 43v10h2M48 43v10h2" /></g>
    <g className="kitten-paws front" strokeWidth="6" stroke="#fff1d9"><path d="M21 42v10h2M54 42v10h2" /></g>
    <g className="kitten-body">
      <path d="M49 25C18 14 10 40 20 44Q34 51 54 45Q68 35 49 25Z" />
      <path d="M16 37Q18 19 37 24Q36 42 16 37" stroke="none" fill="#b76b42" />
      <path d="M44 25L44 9L55 16Q61 14 67 16L76 10L75 26Q79 42 61 42Q40 42 44 25Z" />
      <path d="M45 25L45 11L55 17Q55 25 45 25" stroke="none" fill="#c97b46" />
      <path d="M55 28v1M68 28v1" strokeWidth="4" />
      <path d="M60 33q2 3 4 0M49 32l-7 1M73 32l6 1" fill="none" />
    </g>
  </svg>
}

function StreetScene() {
  const { checkins } = useTravel()
  const [, setParams] = useSearchParams()
  const [scene, dispatch] = useReducer(streetTransition, null, () => initialStreet(savedScene()))
  const current = scene.frames.at(-1)
  const mode = scene.pending?.mode ?? current?.mode
  const [entering, setEntering] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!entering) return
    const timer = setTimeout(() => navigate('?view=' + entering), 320)
    return () => clearTimeout(timer)
  }, [entering, navigate])

  function enter(event, id) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    if (!entering) setEntering(id)
  }
  useEffect(() => {
    if (!current) return
    try { localStorage.setItem(sceneKey, current.mode) } catch { /* 本頁仍能切換 */ }
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function stopMotion() {
      if (media.matches) dispatch({ type: 'settled', key: current.key })
    }
    media.addEventListener('change', stopMotion)
    return () => media.removeEventListener('change', stopMotion)
  }, [current])

  function select(mode) {
    dispatch({ type: 'select', mode })
  }
  function search(event) {
    event.preventDefault()
    const q = event.currentTarget.elements.q.value.trim()
    setParams(q ? { view: 'all', q } : { view: 'all' })
  }
  return <div className="street-window">
    <header className="street-scene" data-enter={entering} data-light={current?.mode} aria-busy={!!scene.pending}>
      <StreetArt scene={scene} dispatch={dispatch} />
      {scene.failed && <span role="status" className="street-error">街景載入失敗，請重新選擇場景</span>}
      <h1>童話美食街</h1>
      <form role="search" onSubmit={search} className="street-search paper">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <circle cx="10" cy="10" r="7" /><path d="m15 15 7 7" />
        </svg>
        <input aria-label="搜尋美食" name="q" type="search" placeholder="搜尋店名或餐點" />
        <button className="peach" aria-label="搜尋">→</button>
      </form>
      <SceneSwitch label="美食街場景" allowAuto={false} scene={{ mode, select }} />
      <Link to="?view=book" className="street-diary">
        打卡手帳 <span>{checkins.ids.length} / {foods.length}</span>
      </Link>
      <div className="storefronts">
        {streetShops.map(([id, label]) => <Link key={id} to={'?view=' + id}
          onClick={event => enter(event, id)} className={entering === id ? 'entering' : ''}>
          <span>{label}<b aria-hidden="true"> →</b></span>
        </Link>)}
      </div>
      <FoodDraw />
      <Link to="?view=rank" className="street-ranking"><span>餐廳排行榜</span></Link>
    </header>
  </div>
}

function Highlights() {
  return <section className="street-picks">
    <div className="street-tools">
      <h2><Picture name="notebook" />美食手帳</h2>
      <Link to="?view=all">查看全部 {foods.length} 家 〉</Link>
    </div>
    <div className="street-cards">
      {postcards.map(id => {
        const food = foodById[id]
        return <article className="postcard taped paper" key={id}>
          <Link to={'/food/' + id}>
            <Picture name={'street/' + id} />
            <h3>{food.name}</h3>
            <small>{food.area.split('・')[1]}・{food.dish}</small>
          </Link>
          <FoodHeart food={food} />
          <FoodCheck food={food} />
        </article>
      })}
    </div>
  </section>
}

function DishBook({ tried }) {
  const count = mustDishes.filter(name => tried.has(name)).length
  return <section className="dish-book">
    <div className="dish-pages" aria-hidden="true">
      <Picture name="street/dumplings" /><Picture name="street/pork" />
    </div>
    <div>
      <h2><Link to="?view=must">來臺必吃圖鑑</Link></h2>
      <div className="dish-count">
        {count} / {mustDishes.length}
        <progress aria-label="必吃料理打卡進度" value={count} max={mustDishes.length} />
      </div>
    </div>
  </section>
}

function FoodPodium() {
  return <section className="food-podium">
    <h2><Link to="?view=rank"><Picture name="passport/trophy" />漫漫私房榜</Link></h2>
    <ol>
      {podium.map(food => <li key={food.id}>
        <Link to={'/food/' + food.id} title={food.name} aria-label={'第 ' + food.rank + ' 名，' + food.name}>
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
