import React, { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { foodById, foods, mustDishes } from './food'
import { drawFood, findFood, streetShops } from './food-explore'
import { art, Picture, useTravel } from './ui'
import './food-street.css'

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
      <Picture name="street/chef" /><span className="peach">今天吃什麼？ →</span>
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

function StreetScene() {
  const { checkins } = useTravel()
  const [, setParams] = useSearchParams()
  function search(event) {
    event.preventDefault()
    const q = event.currentTarget.elements.q.value.trim()
    setParams(q ? { view: 'all', q } : { view: 'all' })
  }
  return <header className="street-scene">
    <h1>童話美食街</h1>
    <form role="search" onSubmit={search} className="street-search paper">
      <input aria-label="搜尋美食" name="q" type="search" placeholder="搜尋店名或餐點" />
      <button className="peach" aria-label="搜尋">→</button>
    </form>
    <Link to="?view=book" className="street-diary">
      打卡手帳 <span>{checkins.ids.length} / {foods.length}</span>
    </Link>
    <div className="storefronts">
      {streetShops.map(([id, label]) => <Link key={id} to={'?view=' + id}>
        <span>{label}<b aria-hidden="true"> →</b></span>
      </Link>)}
    </div>
    <FoodDraw />
    <Link to="?view=rank" className="street-ranking"><span>餐廳排行榜</span></Link>
  </header>
}

function Highlights({ cities, types }) {
  const [, setParams] = useSearchParams()
  return <section className="street-picks">
    <div className="street-tools">
      <h2><Picture name="notebook" />美食手帳</h2>
      <select aria-label="縣市" value="" onChange={e => setParams({ view: 'all', city: e.target.value })}>
        <option value="">雙北全區</option>
        {cities.map(city => <option key={city}>{city}</option>)}
      </select>
      <select aria-label="美食類型" value="" onChange={e => setParams({ view: 'all', type: e.target.value })}>
        <option value="">全部類型</option>
        {types.map(type => <option key={type}>{type}</option>)}
      </select>
      <Link className="peach" to="?view=all">查看全部 →</Link>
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
    <h2><Link to="?view=must">來臺必吃圖鑑 <span>{count} / {mustDishes.length} →</span></Link></h2>
    <div className="dish-stickers">
      {Object.entries(stickers).map(([dish, icon]) =>
        <Link key={dish} to={'?view=must&dish=' + dish} title={dish}
          aria-label={dish + (tried.has(dish) ? '，已打卡' : '，找店家')}>
          <Picture name={'street/' + icon} />
          {tried.has(dish) && <b>✓</b>}
        </Link>)}
      <Link className="more-dishes" to="?view=must">全部<br />圖鑑</Link>
    </div>
  </section>
}

function FoodPodium() {
  return <section className="food-podium">
    <h2><Picture name="passport/trophy" />漫漫私房榜</h2>
    <ol>
      {podium.map(food => <li key={food.id}>
        <Link to={'/food/' + food.id} title={food.name} aria-label={'第 ' + food.rank + ' 名，' + food.name}>
          <Picture name={'street/' + stickers[food.dish]} />
          <span>{food.rank}</span>
        </Link>
      </li>)}
    </ol>
    <Link className="peach" to="?view=rank">查看完整榜單 →</Link>
  </section>
}

export function FoodStreet({ tried, cities, types }) {
  return <section className="food-street">
    <StreetScene />
    <div className="wrap">
      <Highlights cities={cities} types={types} />
      <div className="street-books">
        <DishBook tried={tried} />
        <FoodPodium />
      </div>
    </div>
  </section>
}
