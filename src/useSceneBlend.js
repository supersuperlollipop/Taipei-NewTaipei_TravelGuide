import { useCallback, useEffect, useReducer, useRef } from 'react'
import { initialScene, sceneTransition } from './scene-transition'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// 在目前畫面穩定後才預載，避開省流量模式。使用與顯示時相同的圖片網址。
function warmImages(urls, warmed) {
  let stopped = false
  let timer, idle
  async function next() {
    if (stopped || document.hidden) return
    const url = urls.find(src => !warmed.has(src))
    if (!url) return
    warmed.add(url)
    const image = new Image()
    image.fetchPriority = 'low'
    image.decoding = 'async'
    image.src = url
    try { await image.decode() } catch { /* 切換時仍會重新嘗試 */ }
    if (!stopped) schedule()
  }
  function schedule() {
    timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = requestIdleCallback(next, { timeout: 1500 })
      else next()
    }, 250)
  }
  schedule()
  return () => {
    stopped = true
    clearTimeout(timer)
    if (idle != null) cancelIdleCallback(idle)
  }
}

// 直接等待即將顯示的圖片解碼。切換手機與桌機版時 picture 可能重新選圖。
async function prepare(image) {
  const src = image.currentSrc
  try {
    await image.decode()
  } catch (error) {
    if (!image.complete || (image.currentSrc && src !== image.currentSrc)) await image.decode()
    else throw error
  }
}

export function useSceneBlend(initial, preload) {
  const root = useRef(null)
  const warmed = useRef(new Set())
  const [state, dispatch] = useReducer(sceneTransition, initial, initialScene)
  const select = useCallback(mode => dispatch({ type: 'select', mode }), [])
  const { pending, frames, failed } = state
  const current = frames.at(-1)
  const blending = frames.length > 1

  useEffect(() => {
    if (!pending || pending.ready) return
    let active = true
    const images = root.current.querySelectorAll('img[data-blend="wait"], [data-blend="wait"] img')
    Promise.all(Array.from(images, prepare)).then(() => {
      if (!active) return
      for (const image of images) warmed.current.add(image.currentSrc)
      dispatch({ type: 'loaded', key: pending.key, reduced: reducedMotion() })
    }, () => {
      if (active) dispatch({ type: 'failed', key: pending.key })
    })
    return () => { active = false }
  }, [pending])

  useEffect(() => {
    if (!blending) return
    let active = true
    const layer = root.current.querySelector('.scene-layer[data-blend="in"]')
    // 使用實際動畫完成時間，包含使用者中途開啟「減少動態效果」的取消情形。
    Promise.allSettled(layer.getAnimations().map(animation => animation.finished)).then(() => {
      if (active) dispatch({ type: 'settled', key: current.key, reduced: reducedMotion() })
    })
    return () => { active = false }
  }, [blending, current])

  useEffect(() => {
    if (!pending?.ready) return
    // 新圖已備妥就加快上一段的收尾，不跳到終點，也不排隊播放過期的選擇。
    for (const animation of root.current.getAnimations({ subtree: true })) {
      if (animation.animationName?.startsWith('blend-')) animation.updatePlaybackRate(3.5)
    }
  }, [pending])

  useEffect(() => {
    const connection = navigator.connection
    if (!current || pending || blending || failed || connection?.saveData || /2g/.test(connection?.effectiveType)) return
    const urls = preload().map(src => new URL(src, document.baseURI).href)
    return warmImages(urls, warmed.current)
  }, [current, pending, blending, failed, preload])

  const layers = (pending ? [...frames, pending] : frames).map(frame => ({
    ...frame, phase: frame === pending ? 'wait' : !blending ? 'still' : frame === current ? 'in' : 'out',
  }))
  return { root, current, pending, layers, failed, select }
}
