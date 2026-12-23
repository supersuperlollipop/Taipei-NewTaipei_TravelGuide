// 轉場底圖一直保持不透明，等最上層的天空與街道都顯現後才移除舊圖。
export function initialStreet(mode) {
  return { frames: [], pending: { mode, key: 0 }, failed: false, serial: 0 }
}

export function streetTransition(state, action) {
  const { frames, pending, serial } = state
  const current = frames.at(-1)
  switch (action.type) {
    case 'select': {
      if (pending?.mode === action.mode) return state
      if (current?.mode === action.mode) return { ...state, pending: null, failed: false }
      const next = { mode: action.mode, key: serial + 1 }
      return { ...state, pending: next, failed: false, serial: next.key }
    }
    case 'loaded': {
      if (pending?.key !== action.key) return state
      const animate = !!current && !action.reduced
      return { ...state, pending: null, frames: animate ? [...frames, pending] : [pending] }
    }
    case 'failed': {
      if (pending?.key !== action.key) return state
      // 上次儲存的場景無法載入時，第一次開頁先恢復晴天。
      const fallback = !current && pending.mode !== 'sun' ? { mode: 'sun', key: serial + 1 } : null
      return { ...state, failed: true, pending: fallback, serial: fallback?.key ?? serial }
    }
    case 'settled': {
      const index = frames.findIndex(frame => frame.key === action.key)
      return index > 0 ? { ...state, frames: frames.slice(index) } : state
    }
    default:
      return state
  }
}
