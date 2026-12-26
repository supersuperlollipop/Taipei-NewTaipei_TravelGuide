import React, { useEffect, useRef, useState } from 'react'
import { automaticScene, weatherUrl } from './scene-weather'
import { useLanguage } from './i18n/Language'

const modes = ['sun', 'sunset', 'night', 'rain']
const key = 'shuangbei.scene'

export function useScene(onMap) {
  const { t, original } = useLanguage()
  const [choice, setChoice] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (modes.includes(saved)) return saved
    } catch { /* 停用儲存時仍能切換 */ }
    return 'auto'
  })
  const [now, setNow] = useState(Date.now)
  const [forecast, setForecast] = useState(null)
  const nextUpdate = useRef(0)
  const auto = choice === 'auto'

  useEffect(() => {
    if (!onMap || !auto) return
    let stopped = false
    let request
    async function update() {
      if (document.hidden) return
      const time = Date.now()
      setNow(time)
      if (request || time < nextUpdate.current) return

      request = new AbortController()
      const timeout = setTimeout(() => request.abort(), 10_000)
      try {
        const response = await fetch(weatherUrl, { signal: request.signal, referrerPolicy: 'no-referrer' })
        if (!response.ok) throw new Error('天氣服務暫時無法使用')
        const data = await response.json()
        if (!Array.isArray(data) || !automaticScene(Date.now(), data).weather) throw new Error('沒有近期天氣')
        if (request.signal.aborted) return
        setForecast(data)
        nextUpdate.current = Date.now() + 15 * 60_000
      } catch {
        if (stopped) return
        // 保留尚在有效期內的上一筆天氣，超時的雨況會由 automaticScene 排除。
        setForecast(previous => previous ?? [])
        nextUpdate.current = Date.now() + 3 * 60_000
      } finally {
        clearTimeout(timeout)
        request = null
      }
    }
    update()
    const timer = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      request?.abort()
    }
  }, [onMap, auto])

  function select(value) {
    setChoice(value)
    try { localStorage.setItem(key, value) } catch { /* 只在本次瀏覽生效 */ }
  }
  const scene = auto ? automaticScene(now, forecast, original ? null : t) : { mode: choice }
  const label = scene.wetNight ? t.wetNight : t[scene.mode]
  const status = scene.weather || (forecast ? t.weatherMissing : t.weatherWait)
  return { ...scene, auto, select, description: t.auto + ' · ' + label + '　' + status }
}

export function WeatherNote({ scene }) {
  const { t } = useLanguage()
  if (!scene.auto) return null
  return <div className="weather-note">
    <span role="status">{scene.description}</span>
    <span>{t.credit} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
      {' · '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
    </span>
  </div>
}

function Icon({ mode }) {
  return <svg viewBox="0 0 36 36" aria-hidden="true" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {mode === 'night' ? <>
      <path d="M18 4a14 14 0 1 0 14 16C21 26 12 14 18 4Z" fill="#ac9cdb" stroke="#66508a" />
      <path d="M25 5l1.5 4.5L31 11l-4.5 1.5L25 17l-1.5-4.5L19 11l4.5-1.5Z" fill="#ffe87b" stroke="#cc8437" />
    </> : mode === 'rain' ? <>
      <path d="M9 21C0 21 2 9 10 11C13 1 26 4 26 12C35 10 35 21 28 21Z" fill="#a8d9ee" stroke="#5a6890" />
      <path d="M9 25l-2 4m10-3-2 5m10-6-2 4" stroke="#377eba" strokeWidth="3" />
    </> : <g stroke={mode === 'sun' ? '#c57827' : '#bf5331'}>
      {[0,45,90,135,180,225,270,315].map(a => <path key={a} d="M18 2v3" transform={'rotate(' + a + ' 18 18)'} />)}
      <circle cx="18" cy="18" r="10" fill={mode === 'sun' ? '#ffce50' : '#ff8954'} />
      <path d="M12 17q1-5 6-5" stroke="#fffad2" />
      {mode === 'sunset' && <><path d="M1 21H35V35H1Z" fill="#fff3db" stroke="none" />
        <path d="M3 21h30M8 26h20M13 31h10" strokeWidth="2.2" /></>}
    </g>}
  </svg>
}

export function SceneSwitch({ scene, label, allowAuto = true }) {
  const { t } = useLanguage()
  return <div className="scene-switch" role="group" aria-label={label || t.scene}>
    {allowAuto && <button type="button" className="scene-auto" aria-pressed={scene.auto}
      title={scene.auto ? scene.description : t.autoHint} onClick={() => scene.select('auto')}>{t.auto}</button>}
    {modes.map(id => <button key={id} type="button" title={t[id]}
      aria-label={t[id]} aria-pressed={!scene.auto && scene.mode === id}
      data-current={scene.auto && scene.mode === id} onClick={() => scene.select(id)}>
      <Icon mode={id} />
    </button>)}
  </div>
}
