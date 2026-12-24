// 地圖與街景共用。舊圖保持不透明，等新圖完全顯現後才移除。
export function initialScene(mode) {
  return { frames: [], pending: { mode, key: 0 }, failed: false, serial: 0 }
}

export function sceneTransition(state, action) {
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
      // 快速連點時至多混合兩個畫面，只記住最後一次選擇。
      if (!action.reduced && frames.length > 1) {
        return { ...state, pending: { ...pending, ready: true } }
      }
      return { ...state, pending: null, frames: current && !action.reduced ? [current, pending] : [pending] }
    }
    case 'failed': {
      if (pending?.key !== action.key) return state
      // 上次儲存的場景無法載入時，第一次開頁先恢復晴天。
      const fallback = !current && pending.mode !== 'sun' ? { mode: 'sun', key: serial + 1 } : null
      return { ...state, failed: true, pending: fallback, serial: fallback?.key ?? serial }
    }
    case 'settled': {
      if (frames.length < 2 || current.key !== action.key) return state
      if (pending?.ready) {
        const next = { mode: pending.mode, key: pending.key }
        return { ...state, pending: null, frames: action.reduced ? [next] : [current, next] }
      }
      return { ...state, frames: [current] }
    }
    default:
      return state
  }
}
