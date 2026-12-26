import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from './i18n/Language'
import LanguagePicker from './i18n/LanguagePicker'
import { passportLanguage } from './i18n/passport-language'
import { byId, landmarks } from './travel'
import { Picture, PlacePicture, art, useCollection } from './ui'
import { reducedMotion, usePageTurn } from './usePageTurn'
import { PassportEffects, PrizeCompanion } from './PassportEffects'
import {
  chapters, cities, classic, filterChapters, findStamp, hasClassic, rewards, spreadSize,
  stampArt, stampDay, totals, unlockedBy, validDates,
} from './passport-data'

const Passport = createContext(null)
const progressKey = 'shuangbei.passport'
const infoKey = progressKey + '.details'

function useFolio() {
  return passportLanguage(useLanguage())
}

function fontFamily() {
  return getComputedStyle(document.documentElement).getPropertyValue('--serif').trim() || 'serif'
}

function readDetails() {
  try {
    const value = JSON.parse(localStorage.getItem(infoKey))
    return { dates: validDates(value?.dates), captain: value?.captain === true, midnight: value?.midnight === true }
  } catch {
    return { dates: {} }
  }
}

export function PassportProvider({ children }) {
  const { ids, save } = useCollection(progressKey)
  const [details, setDetails] = useState(readDetails)
  const [temporary, setTemporary] = useState(false)
  const [arrival, setArrival] = useState(null)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  useEffect(() => {
    function sync(event) {
      if (!event.key || event.key === infoKey) setDetails(readDetails())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useLayoutEffect(() => {
    if (pathname !== '/passport') setArrival(null)
  }, [pathname])

  function update(next) {
    setDetails(next)
    try {
      localStorage.setItem(infoKey, JSON.stringify(next))
    } catch {
      setTemporary(true)
    }
  }

  function stamp(id) {
    const fresh = !ids.includes(id)
    if (fresh) {
      // 先記錄進度，即使中途離開動畫也能保留這一枚。
      if (!save([...ids, id])) setTemporary(true)
      update({ ...details, dates: { ...details.dates, [id]: stampDay() } })
    }
    setArrival({ id, fresh })
    navigate('/passport', { state: pathname === '/' || pathname === '/map' ? { map: { pathname, search } } : undefined })
  }

  const wearing = key => details[key] && ids.length >= rewards.find(r => r.art === key).count
  function wear(key) {
    update({ ...details, [key]: !details[key] })
  }

  return <Passport.Provider value={{ ids, stamp, arrival, temporary, dates: details.dates, wear, wearing }}>
    {children}
  </Passport.Provider>
}

export function usePassportStamps() {
  return useContext(Passport).ids
}

export function PassportButton() {
  const { t, original } = useLanguage()
  const { ids, wearing } = useContext(Passport)
  const { pathname, search } = useLocation()
  return <Link className="passport-entry" to="/passport" state={{ map: { pathname, search } }} aria-label={t.passport + ' ' + ids.length + ' / ' + totals}>
    <Picture name="cloud" />
    <Picture name={wearing('midnight') ? 'passport/midnight' : 'passport/cover'} />
    {!original && !wearing('midnight') && <b>{t.cover}</b>}
    <span>{ids.length}/{totals}</span>
  </Link>
}

export function StampButton({ place, compact = false }) {
  const { t, name, m } = useFolio()
  const { ids, stamp } = useContext(Passport)
  const saved = ids.includes(place.id)
  return <button className="stamp-button" onClick={() => stamp(place.id)}
    aria-label={saved ? t.stamped + ' · ' + t.passport : t.stamp + ' · ' + name(place)}>
    <Picture name={saved ? 'passport/check' : 'passport/stamp'} />
    {compact ? (saved ? t.stamped : t.stamp) : m(saved ? '已集章・查看護照' : '蓋上這一站的紀念章')}
  </button>
}

function StampSlot({ place, fresh, view }) {
  const { ids, dates } = useContext(Passport)
  const { t, m, day, name } = useFolio()
  const { id } = place
  const collected = ids.includes(id)
  const date = collected && day(dates[id])
  const status = m(collected ? '已收集' : '未收集')
  const label = [name(place), status, date, t.view].filter(Boolean).join(' · ')
  return <Link className={'stamp-slot' + (fresh ? ' newly-stamped' : '')}
    data-stamp={id} aria-label={label} title={label} to={'/attractions/' + id} state={{ fromPassport: view }}>
    <div className="stamp-art">
      {(!collected || fresh) && <Picture className="sketch" name={stampArt(place, false)} />}
      {collected && <>
        <Picture className="ink" name={stampArt(place)} />
        <Picture className="stamp-check" name="passport/check" />
      </>}
      {fresh && <>
        <Picture className="wood-stamp" name="journey/seal" />
        <Picture className="stamp-stars" name="passport/stars" />
      </>}
    </div>
    <span>{name(place)}</span>
    {view.overview && collected && <small>{date || status}</small>}
  </Link>
}

function RewardDialog({ reward, close }) {
  const dialog = useRef(null)
  const { ids, wearing, wear } = useContext(Passport)
  const locale = useFolio()
  const { t, lang, original, m, remaining } = locale
  const { art: icon, wearable, count } = reward
  const name = m(reward.name)
  const needed = reward === classic ? landmarks.filter(p => !ids.includes(p.id)).length : count - ids.length
  const unlocked = needed <= 0
  const [postcard, setPostcard] = useState(null)
  const translateCard = unlocked && reward === classic && !original
  const card = postcard?.lang === lang ? postcard : null
  const image = translateCard ? card?.url : art('passport/' + icon)
  const filename = t.brand + '-' + name + (translateCard && card?.type === 'image/png' ? '.png' : '.webp')
  useEffect(() => {
    setPostcard(null)
    if (!translateCard) return
    let active = true
    let url
    const family = fontFamily()
    import('./passport-image').then(({ makePostcard }) => makePostcard(locale, family))
      .then(blob => {
        if (!active) return
        url = URL.createObjectURL(blob)
        setPostcard({ lang, url, type: blob.type })
      })
      .catch(() => { if (active) setPostcard({ lang, error: true }) })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [translateCard, lang])
  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog lang={lang} ref={dialog} className="prize-dialog paper" aria-label={name} onCancel={close}
    onClick={e => { if (e.target === dialog.current) close() }}>
    <div>
      <button className="passport-close" aria-label={t.close} onClick={close}><Picture name="passport/close" /></button>
      <LanguagePicker />
      {unlocked && <PrizeCompanion captain={wearing('captain')} />}
      <p>{m(unlocked ? '已解鎖' : '尚未解鎖')} · {m(reward.title)}</p>
      <h2>{name}</h2>
      {image ? <img className={'prize-art' + (unlocked ? '' : ' locked')} src={image} alt={name} />
        : <p role="status">{card?.error ? m('圖片製作失敗，請再試一次。') : m('製作紀念圖中…')}</p>}
      {unlocked ? <div className="prize-buttons">
        {wearable && <button className="folio-button" onClick={() => wear(icon)}>
          {m(wearing(icon) ? '恢復原樣' : icon === 'captain' ? '套用造型' : '套用封面')}
        </button>}
        {image && <a className="peach" href={image} download={filename}>{m('下載獎勵')} ↓</a>}
      </div> : <p>{remaining(needed)}</p>}
    </div>
  </dialog>
}

function Milestones({ count, show }) {
  const { ids } = useContext(Passport)
  const { m, stamps } = useFolio()
  return <section className="milestones">
    <h2>{m('我的里程碑')}</h2>
    <div>{rewards.map(reward => {
      const locked = count < reward.count
      return <button key={reward.art} onClick={() => show(reward)} aria-haspopup="dialog"
        aria-label={[stamps(reward.count), m(reward.name), m(locked ? '尚未解鎖' : '已解鎖')].join(' · ')}>
        <span className={'prize-icon ' + reward.art}>
          <Picture name={'passport/' + reward.art} />
          {locked ? <i className="prize-lock" /> : <Picture name="passport/check" className="prize-tick" />}
        </span>
        <strong>{stamps(reward.count)}</strong>
        <small>{m(reward.title)}</small>
      </button>
    })}</div>
    {hasClassic(ids) && <button className="inline-link" onClick={() => show(classic)}>{m(classic.name)} →</button>}
  </section>
}

function Recommendation({ next, view }) {
  const { wearing } = useContext(Passport)
  const { m, name } = useFolio()
  return <section className="stamp-next">
    <Picture name={'passport/' + (wearing('captain') ? 'captain' : next ? 'guide' : 'cheer')} />
    <div>
      <h2>{m(next ? '漫漫推薦下一站' : '雙北傳奇旅人')}</h2>
      {next ? <Link to={'/attractions/' + next.id} state={{ fromPassport: view }}>
        <span className="taped"><PlacePicture place={next} /></span>
        <span>{name(next)}<b className="peach">{m('前往集章')} →</b></span>
      </Link> : <p>{m('恭喜你集滿 # 枚紀念章！').replace('#', totals)}<br />{m('下載護照，留下這趟旅行的回憶。')}</p>}
    </div>
  </section>
}

function DownloadButton() {
  const locale = useFolio()
  const { m, original } = locale
  const { ids, dates, wearing } = useContext(Passport)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function download() {
    setBusy(true)
    setError(false)
    try {
      const family = fontFamily()
      const { downloadPassport } = await import('./passport-image')
      await downloadPassport(ids, dates, wearing('midnight'), wearing('captain'), locale, family)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return <div className="passport-download">
    <button className="peach" disabled={busy} onClick={download}>
      <Picture name={original ? 'passport/cover' : 'passport/stamp'} />{m(busy ? '製作紀念圖中…' : '下載旅行護照')}
    </button>
    {error && <small role="alert">{m('圖片製作失敗，請再試一次。')}</small>}
  </div>
}

function PageControls({ page, pages, turn }) {
  const { t, m } = useFolio()
  return <div className="turn-pages" role="group" aria-label={m('護照翻頁')}>
    <button disabled={!page} onClick={() => turn(page - 1)} aria-label={t.上一頁}>‹</button>
    <label className="page-index" title={t.跳到指定頁}>
      <span aria-live="polite">{page + 1} / {pages}</span>
      <select aria-label={t.跳到指定頁} value={page} onChange={e => turn(Number(e.target.value))}>
        {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>{m('第 # 頁').replace('#', i + 1)}</option>)}
      </select>
    </label>
    <button disabled={page + 1 === pages} onClick={() => turn(page + 1)} aria-label={t.下一頁}>›</button>
  </div>
}

function StampPage({ list, side, active, counts, view, fresh, empty }) {
  const { cityName } = useLanguage()
  return <section aria-label={cityName(cities[side])} data-side={side}
    className={'stamp-page' + (side === active ? ' current' : '')}>
    <h2>{cityName(cities[side])} <small>{counts[side]} / {chapters[side].length}</small></h2>
    {list.length ? list.map(place => <StampSlot key={place.id} place={place} fresh={fresh === place.id} view={view} />)
      : <p>{empty}</p>}
  </section>
}

export function PassportPage() {
  const { t, lang, original, m, name, cityName, countPlaces } = useFolio()
  const navigate = useNavigate()
  const dialog = useRef(null)
  const title = useRef(null)
  const wrap = useRef(null)
  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    title.current.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  const { ids, temporary, arrival, wearing } = useContext(Passport)
  const { state } = useLocation()
  const initial = findStamp(arrival?.id) || state?.returnView
  const [cover, setCover] = useState(() => !initial && !reducedMotion() ? 'opening' : null)
  const [closePending, setClosePending] = useState(false)
  const [city, setCity] = useState(initial?.city || 0)
  const [page, setPage] = useState(initial?.page || 0)
  const [query, setQuery] = useState(initial?.query || '')
  const [filter, setFilter] = useState(initial?.filter || '全部')
  const [overview, setOverview] = useState(initial?.overview || false)
  const [extras, setExtras] = useState(initial?.extras || false)
  const view = { city, page, query, filter, overview, extras }
  function leave() {
    if (state?.map) navigate(-1)
    else navigate('/', { replace: true })
  }
  function close() {
    if (cover === 'closing') return
    if (reducedMotion()) return leave()
    if (turning) {
      setClosePending(true)
      settle()
      return
    }
    if (cover === 'opening') {
      // 使用者還沒等書攤開就關閉，從當下位置收回。
      for (const animation of dialog.current.getAnimations({ subtree: true })) {
        if (animation.effect.getTiming().iterations !== Infinity && animation.playbackRate > 0 &&
          animation.playState === 'running') animation.reverse()
      }
      return
    }
    setOverview(false)
    setExtras(false)
    setFresh(null)
    setPressing(false)
    dialog.current.scrollTop = 0
    setCover('closing')
  }
  useLayoutEffect(() => {
    if (!cover) return
    const book = wrap.current
    const entry = document.querySelector('.passport-entry')?.getBoundingClientRect()
    if (entry?.width) {
      book.style.setProperty('--entry-x', entry.left + entry.width / 2 - innerWidth / 2 + 'px')
      book.style.setProperty('--entry-y', entry.top + entry.height / 2 - innerHeight / 2 + 'px')
      book.style.setProperty('--entry-scale', entry.width / book.offsetWidth * (innerWidth > 800 ? 2 : 1))
    }
    let active = true
    const motion = book.getAnimations()
    Promise.allSettled(motion.map(a => a.finished)).then(() => {
      if (!active) return
      if (cover === 'closing' || motion.some(a => a.playbackRate < 0)) leave()
      else setCover(null)
    })
    return () => { active = false }
  }, [cover])
  function switchPanel(panel) {
    if (cover || turning) return
    turn(current)
    setExtras(panel === 'extras')
    setOverview(panel === 'overview')
    dialog.current.scrollTop = 0
  }
  const [reward, setReward] = useState(null)
  const [fresh, setFresh] = useState(arrival?.fresh ? arrival.id : null)
  const [pressing, setPressing] = useState(() => Boolean(fresh) && !reducedMotion())
  const frame = useRef(null)
  useEffect(() => {
    if (!arrival) return
    const job = requestAnimationFrame(() => {
      frame.current?.querySelector('[data-stamp="' + arrival.id + '"]')?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(job)
  }, [arrival])

  useEffect(() => {
    if (!fresh) return
    const reveal = setTimeout(() => setPressing(false), 650)
    const finish = setTimeout(() => {
      setFresh(null)
      const [prize] = unlockedBy(ids, fresh)
      if (prize) setReward(currentPrize => currentPrize || prize)
    }, reducedMotion() ? 100 : 1550)
    return () => { clearTimeout(reveal); clearTimeout(finish) }
  }, [fresh, ids])

  const progress = pressing ? ids.filter(id => id !== fresh) : ids
  const count = progress.length
  const filtered = overview ? filterChapters(ids, filter, query) : chapters
  const totalPages = Math.max(...filtered.map(list => Math.ceil(list.length / spreadSize)))
  const current = Math.max(0, Math.min(page, totalPages - 1))
  useEffect(() => {
    if (overview || extras) return
    // 趁讀者看這頁，低優先載入相鄰跨頁，避免第一次捲起時露出空白章。
    for (const index of [current - 1, current + 1]) {
      if (index < 0 || index >= totalPages) continue
      for (const list of chapters) {
        for (const place of list.slice(index * spreadSize, (index + 1) * spreadSize)) {
          const img = new Image()
          img.fetchPriority = 'low'
          img.src = art(stampArt(place, ids.includes(place.id)))
          img.decode?.().catch(() => {})
        }
      }
    }
  }, [current, totalPages, overview, extras, ids])
  const { turning, flip, gestures, settle } = usePageTurn(frame, current, totalPages, setPage,
    Boolean(cover || overview || extras || fresh || reward), { lang })
  useLayoutEffect(() => {
    if (closePending && !turning) {
      setClosePending(false)
      close()
    }
  }, [closePending, turning])
  useLayoutEffect(() => {
    // 拖曳時原本取得焦點的景點會離開畫面，讓方向鍵仍可繼續翻頁。
    if (document.activeElement === document.body) title.current.focus({ preventScroll: true })
  }, [turning, current, overview, extras, city])
  const spread = index => filtered.map(list => list.slice(index * spreadSize, (index + 1) * spreadSize))
  const sections = overview ? filtered : spread(turning?.to ?? current)
  const active = sections[city].length ? city : 1 - city
  const counts = chapters.map(list => list.filter(p => progress.includes(p.id)).length)
  const next = chapters[city].find(p => !ids.includes(p.id)) || chapters[1 - city].find(p => !ids.includes(p.id))

  function turn(index) {
    setPage(index)
    setFresh(null)
    setPressing(false)
  }
  function reset() {
    setFilter('全部')
    setQuery('')
    turn(0)
  }

  return <dialog lang={lang} className={'passport-home' + (wearing('midnight') ? ' midnight' : '')} ref={dialog}
    data-cover={cover} aria-label={t.passport} onKeyDown={event => {
      if (overview || extras || reward || event.target.tagName === 'SELECT') return
      if (event.key === 'ArrowLeft') flip(current - 1)
      if (event.key === 'ArrowRight') flip(current + 1)
    }} onCancel={e => { if (e.target === dialog.current) { e.preventDefault(); close() } }}
    onClick={e => { if (e.target === dialog.current) close() }}>
    <div ref={wrap} className={'passport-wrap' + (overview || extras ? ' folio-panel' : '')}>
      <h1 ref={title} tabIndex={-1}>
        {original ? <Picture name="passport/title" alt={t.passport} />
          : <span className="folio-title"><Picture name="passport/compass" />{t.passport}</span>}
      </h1>
      <LanguagePicker />
      <button className="passport-close" aria-label={t.close + ' · ' + t.passport} onClick={close}>
        <Picture name="passport/close" />
      </button>
      {(overview || extras) && <button className="folio-button back-book" onClick={() => switchPanel('book')}>‹ {m('返回護照')}</button>}
      {overview && <div className="stamp-tools">
        <label><span className="sr-only">{t.findPlace}</span><input type="search" value={query} placeholder={t.findPlace}
          onChange={e => { setQuery(e.target.value); turn(0) }} /></label>
        <div role="group" aria-label={m('集章狀態')}>
          {['全部', '已收集', '未收集'].map(value => <button key={value} aria-pressed={value === filter}
            onClick={() => { setFilter(value); turn(0) }}>{value === '全部' ? t.all : m(value)}</button>)}
        </div>
      </div>}
      {temporary && <p role="alert" className="folio-note">{m('瀏覽器未能儲存全部變更。離開前請下載護照留念。')}</p>}
      {overview && (query || filter !== '全部') && <p className="folio-note" role="status">
        {countPlaces(filtered.flat().length)}　<button className="inline-link" onClick={reset}>{t.clear}</button>
      </p>}
      {extras ? <div className="passport-extras">
        <Recommendation next={next} view={view} />
        <Milestones count={count} show={setReward} />
      </div> : totalPages ? <>
        <div ref={frame} className={overview ? 'stamp-overview' : 'passport-book'}
          data-turn={turning?.direction} data-stamping={fresh || undefined} {...(!overview && gestures)}>
          {!overview && <>
            {cover && <>
              <div className="cover-stack" aria-hidden="true"><i /><i /><i /><i /></div>
              <div className="passport-lid" aria-hidden="true"><div className="lid-face">
                {!original && !wearing('midnight') && <b>{t.cover}</b>}
                <i className="compass-gleam" />
              </div></div>
            </>}
            <div className="page-stack" aria-hidden="true" style={{ '--read': current / Math.max(1, totalPages - 1) }}>
              <i /><i />
            </div>
            <PassportEffects cover={cover} captain={wearing('captain')} fresh={fresh} turning={turning} />
            <div className="city-tabs" role="group" aria-label={t.city}>
              {cities.map((name, i) => <button key={name} aria-pressed={active === i} disabled={!filtered[i].length}
                onClick={() => { if (!cover && !turning) { turn(sections[i].length ? current : 0); setCity(i) } }}>
                {cityName(name)} <small>{counts[i]}/{chapters[i].length}</small>
              </button>)}
            </div>
          </>}
          {/* 留住正在看的那一頁，翻動時不用重新載入它的印章。 */}
          {(turning ? [current, turning.to] : [current]).map(index => {
            const previous = Boolean(turning && index === current)
            const pages = previous ? spread(current) : sections
            return <div key={index} className={previous ? 'previous-spread' : 'open-spread'}
              inert={previous} aria-hidden={previous || undefined}>
              {pages.map((list, i) => <StampPage key={cities[i]} list={list} side={i} active={active}
                counts={counts} fresh={fresh} view={view} empty={m(filtered[i].length ? '這一頁沒有其他章了' : '沒有符合條件的景點')} />)}
            </div>
          })}
          {turning && <canvas className="curl-sheet" aria-hidden="true" />}
          {!overview && <>
            <button className="page-edge left" disabled={!current} aria-label={t.上一頁}
              onClick={() => flip(current - 1)}>‹</button>
            <button className="page-edge right" disabled={current + 1 === totalPages} aria-label={t.下一頁}
              onClick={() => flip(current + 1)}>›</button>
          </>}
        </div>
      </> : <div className="folio-empty"><Picture name="puzzled" />
        <p>{m(query ? '沒有符合條件的景點' : filter === '未收集' && count === totals ? '全部收集完成！' : '這裡還沒有紀念章。')}</p>
        <button className="folio-button" onClick={reset}>{t.allPlaces}</button></div>}
      {!overview && !extras && <div className="folio-toolbar">
        <div className="folio-progress">
          <div className="stamp-count" role="status">
            {m('已收集')} {count} / {totals}
            <span className="stamp-track"><span style={{ width: count / totals * 100 + '%' }} /></span>
          </div>
          <PageControls page={current} pages={totalPages} turn={flip} />
        </div>
        <div className="folio-options">
          <button className="folio-button" disabled={!!turning} onClick={() => switchPanel('overview')}><i aria-hidden="true" />{m('集章總覽')}</button>
          <button className="folio-button" disabled={!!turning} onClick={() => switchPanel('extras')}>
            <Picture name="passport/trophy" />{m('成就獎勵')}
          </button>
          <DownloadButton />
        </div>
        {arrival && ids.includes(arrival.id) && initial?.page === current &&
          <span className="sr-only" role="status">{name(byId[arrival.id])} · {m('已收集')}</span>}
      </div>}
      {overview && <DownloadButton />}
    </div>
    {reward && <RewardDialog reward={reward} close={() => setReward(null)} />}
  </dialog>
}
