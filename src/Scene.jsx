import React, { useState } from 'react'

const modes = { sun: '晴天', sunset: '夕陽', night: '夜晚', rain: '雨天' }
const key = 'shuangbei.scene'

export function useScene() {
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (Object.hasOwn(modes, saved)) return saved
    } catch { /* 停用儲存時仍能切換 */ }
    return 'sun'
  })
  function select(value) {
    setMode(value)
    try { localStorage.setItem(key, value) } catch { /* 只在本次瀏覽生效 */ }
  }
  return { mode, select }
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

export function SceneSwitch({ scene }) {
  return <div className="scene-switch" role="group" aria-label="地圖場景">
    {Object.entries(modes).map(([id, label]) => <button key={id} type="button" title={label}
      aria-label={label} aria-pressed={scene.mode === id} onClick={() => scene.select(id)}>
      <Icon mode={id} />
    </button>)}
  </div>
}
