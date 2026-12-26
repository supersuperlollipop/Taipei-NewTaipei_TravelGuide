import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from './i18n/Language'
import LanguagePicker from './i18n/LanguagePicker'
import { foodLanguage } from './i18n/food-language'
import { FoodPicture } from './FoodStreet'
import { WrappedSelect } from './ui'
import { priceSources } from './dishes'
import { shopSources } from './i18n/shop-sources'
import { estimate, limit, readPlan, teaRates, validPrice } from './meal-plan'
import { downloadReceipt } from './meal-receipt'
import './meal-book.css'

export function useMealPlan(food) {
  const key = 'shuangbei.meals.v1.' + food.id
  const locale = foodLanguage(useLanguage())
  const { menu, info } = locale.mealData(food)
  const [plan, setPlan] = useState(() => {
    try { return readPlan(menu, JSON.parse(localStorage.getItem(key))) }
    catch { return readPlan(menu) }
  })
  const latest = useRef(plan)
  const [temporary, setTemporary] = useState(false)
  const [screen, open] = useState(null)
  const bill = estimate(menu, plan)
  if (bill.warning) bill.warning = locale.t.mealLimit.replace('#', menu.minimum * plan.people)
  function update(patch) {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setPlan(next)
    try { localStorage.setItem(key, JSON.stringify(next)) }
    catch { setTemporary(true) }
  }
  function setCount(item, count) {
    update({ counts: { ...latest.current.counts, [item.key]: count } })
  }
  return { food: info, locale, menu, plan, bill, temporary, update, setCount, screen, open }
}

export function MealArt({ tile }) {
  return <span aria-hidden="true" className="meal-art" style={{
    backgroundPosition: (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 50 + '%',
  }} />
}

function Counter({ label, value, change, min = 0, max = limit, suffix = '' }) {
  const { t } = useLanguage()
  return <span className="meal-counter" role="group" aria-label={label}>
    <button type="button" aria-label={t.減少 + ' · ' + label} disabled={value <= min} onClick={() => change(value - 1)}>−</button>
    <output aria-label={label}>{value}{suffix}</output>
    <button type="button" aria-label={t.增加 + ' · ' + label} disabled={value >= max} onClick={() => change(value + 1)}>＋</button>
  </span>
}

function People({ meal }) {
  return <Counter label={meal.locale.t.用餐人數} min={1} value={meal.plan.people} suffix={meal.locale.original ? ' 人' : ''} change={people => meal.update({ people })} />
}

function DishCounter({ meal, item }) {
  return <Counter label={dishLabel(item)} value={item.count} change={n => meal.setCount(item, n)} />
}

function dishLabel(item) {
  return item.name + (item.plain ? '' : ' ' + item.size)
}

export function Signature({ meal }) {
  const { t, amount } = meal.locale
  const { food, menu, plan, bill, open } = meal
  return <section className="shop-signature">
    <h2>{t.招牌料理}</h2>
    <div className={food.signaturePlate ? 'dish-plates' : 'dish-list'}>
      {bill.items.map(item => <div key={item.key}>
        <button className="dish-open" onClick={() => open(item.index)} aria-haspopup="dialog">
          {food.signaturePlate && <MealArt tile={6 + item.index} />}
          <span>{plan.hearts.includes(item.key) && <i aria-label={t.hearted}>♥ </i>}{dishLabel(item)} ›</span>
          <strong>{item.custom ? t.自訂 + ' ' : t.約 + ' '}{amount(item.unit)}</strong>
        </button>
        <DishCounter meal={meal} item={item} />
      </div>)}
    </div>
    <small>{menu.note || t.mealHint}</small>
    {bill.chosen.length > 0 && <button className="meal-shortcut" aria-haspopup="dialog"
      onClick={() => open('budget')}>{t.查看試算} · {t.約} {amount(bill.total)} ›</button>}
  </section>
}

export function MiniBill({ meal }) {
  const { t, amount } = meal.locale
  const { menu, bill, open, temporary } = meal
  return <section className="meal-mini meal-paper">
    <MealArt tile={0} />
    <People meal={meal} />
    <button aria-haspopup="dialog" onClick={() => open('budget')} className="meal-summary">
      <b>{t.漫漫的點餐助手} ›</b>
      {bill.chosen.length ? <>
        <span>{t.餐點} {amount(bill.subtotal)}
          {menu.service && ' ＋ ' + t.服務費 + ' ' + amount(bill.fees)}
          {menu.tea && ' ＋ ' + t.茶水費 + ' ' + amount(bill.water)}
        </span>
        <strong aria-live="polite">{t.預估} {amount(bill.total)} <em>{t.每人約} {amount(bill.average)}</em></strong>
      </> : <span>{t.mealPrompt}<br />{t.mealShare}</span>}
      {bill.warning && <small>{bill.warning}</small>}
      {temporary && <small>{t.temporary}</small>}
    </button>
  </section>
}

function DishCard({ meal, item }) {
  const { t, amount } = meal.locale
  const { food, plan, menu, update, setCount, open } = meal
  const [quantity, setQuantity] = useState(1)
  const liked = plan.hearts.includes(item.key)
  const remaining = limit - item.count
  const steps = food.id === 'xiaolongbao' && item.index === 0
  const tips = ['', t.riceTip, t.chiliTip]
  function toggle() {
    update({ hearts: liked ? plan.hearts.filter(key => key !== item.key) : [...plan.hearts, item.key] })
  }
  return <div className="dish-card">
    <button className="dish-like" aria-label={(liked ? t.取消收藏 : t.heart) + ' · ' + dishLabel(item)} aria-pressed={liked}
      onClick={toggle}>{liked ? '♥' : '♡'}</button>
    <div className="dish-story">
      {food.signaturePlate ? <MealArt tile={6 + item.index} /> :
        <figure><FoodPicture food={food} /><figcaption>{t.店家手繪示意}</figcaption></figure>}
      <div>
        <h3>{item.name}</h3>
        <div>{steps ? t.一籠 + ' ' : ''}{item.size} <strong>{item.custom ? t.自訂 + ' ' : t.約 + ' '}{amount(item.unit)}</strong></div>
        <p>{item.description}</p>
      </div>
    </div>
    <div className="dish-tip meal-paper">
      <MealArt tile={1} />
      {steps ? <div><b>{t.漫漫教你吃}</b>
        <ol>{[t.放上湯匙, t.咬開小口, t.稍涼再吃].map((step, i) =>
          <li key={step}><MealArt tile={3 + i} />{step}</li>)}</ol>
      </div> : <div><b>{t.漫漫小提醒}</b>
        <p>{food.signaturePlate ? tips[item.index] : food.tip || food.order}</p>
      </div>}
    </div>
    <div className="dish-price">
      {menu.note && <span>{menu.note}</span>}
      {priceSources(food).map(([label, href], i) => <a key={href} href={href} title={meal.locale.translated(shopSources[label], label)} target="_blank" rel="noopener noreferrer">
        {t.價目依據}{menu.sources?.length > 1 ? ' ' + (i + 1) : ''} ↗</a>)}
    </div>
    <div className="dish-add">
      {remaining > 0 && <Counter label={t.加入份數} min={1} max={remaining} value={quantity} change={setQuantity} />}
      <button className="meal-cta" onClick={() => {
        if (remaining) setCount(item, item.count + quantity)
        open('budget')
      }}>{remaining ? '＋ ' + t.加入試算清單 : t['已達上限，查看清單']}</button>
    </div>
    <small>{t['僅供預算試算，不會送出訂單']}</small>
  </div>
}

function UnitPrice({ meal, item }) {
  const { t, amount } = meal.locale
  const [draft, setDraft] = useState(String(item.custom || ''))
  const value = Number(draft)
  const { plan, update } = meal
  function apply(event, price) {
    event.preventDefault()
    if (price !== null && !validPrice(price)) return
    update({ prices: { ...plan.prices, [item.key]: price } })
    setDraft(price ? String(price) : '')
    event.currentTarget.closest('details').open = false
  }
  return <details className="meal-edit">
    <summary>{item.custom ? t.自訂 + ' ' : ''}{amount(item.unit)} × {item.count} ✎</summary>
    <form onSubmit={e => apply(e, value)}>
      <label>{t.現場單價} <input inputMode="numeric" maxLength={5} placeholder={meal.locale.original ? '元' : 'NT$'} value={draft}
        onChange={e => setDraft(e.target.value.replace(/\D/g, ''))} /></label>
      <button disabled={!validPrice(value)}>{t.套用}</button>
      {item.custom && <button type="button" onClick={e => apply(e, null)}>{t.還原} {t.約} {amount([item.low, item.high])}</button>}
    </form>
  </details>
}

function Budget({ meal, close }) {
  const { t, amount } = meal.locale
  const { bill, menu, food, plan, update } = meal
  return <div className="meal-spread">
    <section>
      <h3>{t.我的試算清單}</h3>
      {!bill.chosen.length && <div className="meal-empty"><MealArt tile={1} />
        <p>{t['清單還是空的，先挑一道想吃的吧！']}</p></div>}
      {bill.chosen.map(item => <div className="meal-line" key={item.key}>
        {food.signaturePlate && <MealArt tile={6 + item.index} />}
        <div><b>{dishLabel(item)}</b><UnitPrice meal={meal} item={item} /></div>
        <DishCounter meal={meal} item={item} />
      </div>)}
      <button className="meal-cta meal-more" onClick={close}>‹　{t.繼續選料理}</button>
    </section>
    <section>
      <h3>{t.用餐人數} <People meal={meal} /></h3>
      {menu.tea && <label>{t.泡茶時段} <WrappedSelect label={t.泡茶時段}
        value={String(plan.tea || '')} onChange={rate => update({ tea: Number(rate) || null })}
        options={[
          ['', t.未定 + ' · ' + t.每人 + ' ' + amount([90, 140])],
          ...teaRates.map(([rate, time]) => [String(rate),
            (meal.locale.original ? time : time.replace(' 時', '')) + ' · ' + t.每人 + ' ' + amount([rate, rate])]),
        ]} /></label>}
      <dl className="meal-totals meal-paper">
        <div><dt>{t.餐點小計}</dt><dd>{amount(bill.subtotal)}</dd></div>
        {menu.service && <div><dt>{t.服務費} {menu.service}%</dt><dd>{amount(bill.fees)}</dd></div>}
        {menu.tea && <div><dt>{t.茶水費}</dt><dd>{amount(bill.water)}</dd></div>}
        <div><dt>{t.預估總額}</dt><dd>{amount(bill.total)}</dd></div>
      </dl>
      {(menu.note || bill.warning) && <small>{menu.note}　{bill.warning}</small>}
      <div className="meal-split"><MealArt tile={0} /><p>{plan.people === 1 ? t.mealSolo : t.mealSplit.replace('#', plan.people)}
        <strong aria-live="polite">{t.每人約} {amount(bill.average)}</strong></p></div>
      <button className="meal-cta" disabled={!bill.chosen.length}
        onClick={() => downloadReceipt(food, menu, plan.people, bill, meal.locale)}>⇩ {t.下載預算收據}</button>
      <small>{t['僅供預算試算，不會送出訂單']}</small>
    </section>
    <span className="meal-rings" aria-hidden="true"><i /><i /><i /><i /><i /></span>
  </div>
}

export function MealDialog({ meal }) {
  const { t } = meal.locale
  const ref = useRef(null)
  const { screen, open } = meal
  const budget = screen === 'budget'
  const close = () => ref.current.close()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    ref.current.scrollTop = 0
    ref.current.querySelector('h2').focus({ preventScroll: true })
  }, [screen])
  return <dialog className="meal-dialog" data-budget={budget} ref={ref} aria-labelledby="meal-heading"
    onClose={e => { if (!e.currentTarget.open) open(null) }}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="meal-cover">
      <LanguagePicker />
      <h2 id="meal-heading" tabIndex={-1}>{budget ? t.漫漫的點餐助手 : t.招牌料理}</h2>
      <button className="shop-dismiss" onClick={close} aria-label={t.close}>×</button>
      {budget ? <Budget meal={meal} close={close} /> : <DishCard meal={meal} item={meal.bill.items[screen]} />}
    </div>
  </dialog>
}
