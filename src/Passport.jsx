import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { byId } from './travel'
import { Picture, useCollection } from './ui'

const pages = [
  { city: '臺北市', spots: ['taipei-101', 'memorial-hall', 'beitou', 'maokong'] },
  { city: '新北市', spots: ['jiufen', 'shifen', 'tamsui', 'wulai'] },
]
const spots = pages.flatMap(page => page.spots)
const Passport = createContext(null)

export function PassportProvider({ children }) {
  const stamps = useCollection('shuangbei.passport')
  const [book, setBook] = useState(null)
  const [temporary, setTemporary] = useState(false)
  const location = useLocation()
  const ids = spots.filter(id => stamps.ids.includes(id))
  const [pressing, setPressing] = useState(false)

  useLayoutEffect(() => setBook(null), [location])
  // 先存進度，讓畫面在木印章碰到紙面時才更新。提早關閉也不會漏掉這枚章。
  useEffect(() => {
    if (!pressing || !book) return
    const timeout = setTimeout(() => setPressing(false), 650)
    return () => clearTimeout(timeout)
  }, [book, pressing])

  function open(id) {
    const collect = spots.includes(id) && !ids.includes(id)
    if (collect) setTemporary(!stamps.save([...ids, id]))
    const fresh = collect && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setPressing(fresh)
    setBook({ id, fresh })
  }

  const visibleIds = pressing && book ? ids.filter(id => id !== book.id) : ids
  return <Passport.Provider value={{ ids, visibleIds, open }}>
    {children}
    {book && <PassportDialog book={book} temporary={temporary} close={() => setBook(null)} />}
  </Passport.Provider>
}

export function PassportButton() {
  const { visibleIds, open } = useContext(Passport)
  const count = visibleIds.length
  return <button className="passport-entry" aria-haspopup="dialog" onClick={() => open()}
    aria-label={'旅行護照，已收集 ' + count + ' / ' + spots.length}>
    <Picture name="cloud" />
    <Picture name="passport/cover" />
    <span>{count}/{spots.length}</span>
  </button>
}

export function StampButton({ place, compact = false }) {
  const { ids, open } = useContext(Passport)
  if (!spots.includes(place.id)) return null
  const saved = ids.includes(place.id)
  return <button className="stamp-button" aria-haspopup="dialog" onClick={() => open(place.id)}
    aria-label={saved ? '已集章，查看旅行護照' : '收集' + place.name + '紀念章'}>
    <Picture name={saved ? 'passport/check' : 'passport/stamp'} />
    {compact ? (saved ? '已集章' : '蓋章') : (saved ? '已集章・查看護照' : '蓋上這一站的紀念章')}
  </button>
}

function StampSlot({ id, collected, fresh }) {
  const place = byId[id]
  const label = place.name + (collected ? '，已收集' : '，尚未收集') + '，查看景點'
  return <Link className={'stamp-slot' + (fresh ? ' newly-stamped' : '')}
    aria-label={label} title={label} to={'/attractions/' + id}>
    <div className="stamp-art">
      {(!collected || fresh) && <Picture className="sketch" name={'passport/' + id + '-outline'} />}
      {collected && <>
        <Picture className="ink" name={'passport/' + id} />
        <Picture className="stamp-check" name="passport/check" />
      </>}
      {fresh && <>
        <Picture className="wood-stamp" name="passport/stamp" />
        <Picture className="stamp-stars" name="passport/stars" />
      </>}
    </div>
    <span>{place.name.replace(' ', '')}</span>
  </Link>
}

function PassportDialog({ book, temporary, close }) {
  const dialog = useRef(null)
  const [headerVisible] = useState(() => window.scrollY === 0)
  const { ids, visibleIds } = useContext(Passport)
  const count = visibleIds.length
  const { pathname } = useLocation()
  const [city, setCity] = useState(() => pages[1].spots.includes(book.id) ? 1 : 0)
  const [reward, setReward] = useState(false)
  const [animating, setAnimating] = useState(book.fresh)
  const complete = count === spots.length
  const showingCard = complete && reward
  const onMap = pathname === '/' || pathname === '/map'

  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  return <dialog ref={dialog} aria-label={showingCard ? '八景紀念明信片' : '旅行護照'}
    className={'passport-dialog' + (headerVisible && pathname !== '/map' ? ' with-header' : '')} onCancel={close}
    onClick={event => { if (event.target === dialog.current) close() }}>
    <div className={showingCard ? 'passport-reward' : 'passport-panel'}>
      <button className="passport-close" aria-label="關閉旅行護照" onClick={close}>
        <Picture name="passport/close" />
      </button>
      {showingCard ? <>
        <img className="souvenir" src="/art/passport/postcard.webp" alt="雙北漫遊八景紀念明信片，漫漫在夕陽下揮手" />
        <div className="passport-actions">
          <button className="paper" onClick={() => setReward(false)}>返回護照</button>
          <a className="peach" href="/art/passport/postcard.webp" download="雙北漫遊-八景紀念.webp">下載明信片 ↓</a>
        </div>
      </> : <>
        <div className={'passport-book' + (complete ? ' completed' : '')}
          onAnimationEnd={event => { if (event.animationName === 'burst') setAnimating(false) }}>
          <Picture className="book-title" name="passport/title" alt="旅行護照" />
          <Picture className="book-bear" name={complete ? 'passport/cheer' : 'passport/peek'} />
          {complete && <div className="book-celebration" aria-hidden="true">
            <Picture name="sparkles" /><Picture name="petals" />
            <Picture name="sparkles" /><Picture name="petals" />
          </div>}
          <div className="city-tabs" role="group" aria-label="切換護照頁面">
            {pages.map(({ city: name, spots }, i) => <button key={name} aria-pressed={city === i}
              onClick={() => { setCity(i); setAnimating(false) }}>
              {name} <small>{spots.filter(id => visibleIds.includes(id)).length}/{spots.length}</small>
            </button>)}
          </div>
          {pages.map(({ city: name, spots }, i) => <section key={name} aria-label={name}
            className={'stamp-page' + (i === city ? ' current' : '')}>
            <h2>{name}</h2>
            {spots.map(id => <StampSlot key={id} id={id} collected={ids.includes(id)}
              fresh={animating && book.id === id && ids.includes(id)} />)}
          </section>)}
        </div>
        <div className="passport-actions">
          <div className="stamp-count paper" role="status">
            {book.fresh && <span className="sr-only">已蓋上{byId[book.id].name}紀念章。</span>}
            已收集 {count} / {spots.length}
            <span className="stamp-track"><span style={{ width: count / spots.length * 100 + '%' }} /></span>
          </div>
          {complete ? <button className="peach" onClick={() => { setReward(true); setAnimating(false) }}>領取明信片 →</button>
            : onMap ? <button className="peach" onClick={close}>繼續探索 →</button>
              : <Link className="peach" to={'/?spot=' + book.id}>繼續探索 →</Link>}
        </div>
        {(temporary || !ids.length) && <div className="passport-note" role="status">
          {temporary ? '無法儲存進度，重新整理後會遺失這次的章。' : '點選章面看景點，在景點頁蓋章，集滿八枚領明信片！'}
        </div>}
      </>}
    </div>
  </dialog>
}
