import { useLayoutEffect, useRef, useState } from 'react'
import { createPaperCurl } from './paper-curl.js'
import { dragProgress, shouldTurn } from './paper-curve.js'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// 點按、鍵盤和拖曳共用同一組書頁動畫。放手前只預覽，翻完才更新頁碼。
export function usePageTurn(frame, page, pages, setPage, disabled, options = {}) {
  const { createCurl = createPaperCurl, single, lang, loop = false } = options
  const [turning, setTurning] = useState(null)
  const pointer = useRef(null)
  const returning = useRef(false)
  const suppressClick = useRef(false)

  useLayoutEffect(() => {
    if (!turning) return
    const book = frame.current
    if (disabled || !book || turning.single !== single || page !== turning.from) {
      // 翻頁中跨過手機斷點，按原先的版面抵達選中的店家；未放手的拖曳則取消。
      if (!disabled && book && turning.single !== single && !pointer.current?.held && !returning.current) {
        setPage(turning.to, turning.single ? 1 : 2)
      }
      pointer.current = null
      setTurning(null)
      return
    }
    const animations = book.getAnimations({ subtree: true })
      .filter(a => a.animationName?.startsWith('leaf-'))
    const clock = createCurl && animations.find(a => a.animationName === 'leaf-clock')
    const drag = pointer.current
    // 直接讀取整段動畫的進度，讓畫布與旁邊的書籤同步起落。
    clock?.effect.updateTiming({ easing: drag?.step ? 'linear' : 'cubic-bezier(.29,.16,.49,1)' })
    if (drag?.step) {
      drag.animations = animations
      scrub(drag)
    }
    let active = true
    let request
    let render
    let previous
    let dirty = true
    function paint() {
      if (dirty) {
        render = createCurl(book, turning.direction === 'prev', turning.tilt, single)
        if (!render) {
          for (const animation of animations) animation.finish()
          return
        }
        previous = null
        dirty = false
      }
      const progress = clock.effect.getComputedTiming().progress ?? 0
      if (previous !== progress) {
        render(progress)
        previous = progress
      }
      request = drag?.held ? null : requestAnimationFrame(paint)
    }
    function schedule() {
      if (active && request == null) request = requestAnimationFrame(paint)
    }
    function prepare() { dirty = true; schedule() }
    if (clock) {
      if (drag?.step) drag.schedule = schedule
      paint()
      book.addEventListener('load', prepare, true)
      window.addEventListener('resize', prepare)
      document.fonts.addEventListener('loadingdone', prepare)
    }
    // 改變視窗大小或切換減少動態效果，瀏覽器可能會取消動畫。
    Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (!active) return
      if (!returning.current) setPage(turning.to)
      setTurning(null)
    })
    return () => {
      active = false
      cancelAnimationFrame(request)
      book.style.removeProperty('--flat-start')
      book.style.removeProperty('--flat-end')
      book.removeEventListener('load', prepare, true)
      window.removeEventListener('resize', prepare)
      document.fonts.removeEventListener('loadingdone', prepare)
    }
  }, [turning, frame, setPage, disabled, createCurl, single, page, lang])

  function flip(requested) {
    const to = loop ? (requested + pages) % pages : requested
    if (disabled || turning || to < 0 || to >= pages || to === page) return
    returning.current = false
    if (reducedMotion()) setPage(to)
    else {
      const direction = requested > page ? 'next' : 'prev'
      const tilt = (pointer.current?.tilt ?? .135) * (direction === 'next' ? 1 : -1)
      setTurning({ from: page, to, direction, tilt, single })
    }
  }

  function scrub(drag) {
    // 點餐單和禮盒直接拖動各自的動畫，只有書頁需要從紙端位置反推捲曲角度。
    const position = !createCurl ? drag.progress : drag.step > 0 ? dragProgress(drag.progress, drag.single)
      : 1 - dragProgress(1 - drag.progress, drag.single)
    for (const animation of drag.animations || []) {
      animation.pause()
      animation.currentTime = animation.effect.getTiming().duration * position
    }
    drag.schedule?.()
  }

  function start(e) {
    suppressClick.current = false
    if (disabled || turning || !e.isPrimary || e.button !== 0 || e.target.closest('.city-tabs,.book-bear,.menu-actions,.menu-end button')) return
    const bounds = e.currentTarget.getBoundingClientRect()
    const onePage = single ?? matchMedia('(max-width: 800px)').matches
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp, speed: 0,
      single: onePage, width: bounds.width * (options.width ?? (onePage ? .89 : .924)),
      tilt: ((e.clientY - bounds.top) / bounds.height - .48) * .34 }
  }
  function move(e) {
    const drag = pointer.current
    if (!drag || drag.id !== e.pointerId) return
    const dx = drag.x - e.clientX
    if (!drag.step) {
      if (Math.abs(dx) < 9) return
      if (Math.abs(dx) < Math.abs(drag.y - e.clientY)) {
        pointer.current = null
        return
      }
      e.currentTarget.setPointerCapture(e.pointerId)
      suppressClick.current = true
      drag.step = Math.sign(dx)
      drag.held = true
      if (!reducedMotion()) flip(page + drag.step)
    }
    drag.progress = Math.min(.999, Math.max(0, dx * drag.step / drag.width))
    const speed = (drag.last - e.clientX) * drag.step / Math.max(8, e.timeStamp - drag.time)
    drag.speed = drag.speed * .45 + speed * .55
    drag.last = e.clientX
    drag.time = e.timeStamp
    scrub(drag)
  }
  function release(e) {
    // 觸控起點可能是印章。接手拖曳時，子元素也會發出失去捕捉的事件。
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return
    const drag = pointer.current
    if (drag?.id !== e.pointerId) return
    pointer.current = null
    if (!drag.step) return
    drag.held = false
    drag.schedule?.()
    const speed = e.timeStamp - drag.time > 90 ? 0 : drag.speed
    returning.current = e.type !== 'pointerup' || !shouldTurn(drag.progress, speed)
    if (!drag.animations) {
      if (returning.current) setTurning(null)
      else flip(page + drag.step)
    }
    for (const animation of drag.animations || []) {
      if (returning.current && !drag.progress) animation.cancel()
      else if (returning.current) animation.reverse()
      else {
        animation.playbackRate = 1.16 + Math.min(.8, Math.max(0, speed) * .4)
        animation.play()
      }
    }
  }
  function click(e) {
    if ((e.detail && suppressClick.current) || turning) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (e.target.closest('button,a')) return
    const bounds = e.currentTarget.getBoundingClientRect()
    flip(page + (e.clientX < bounds.left + bounds.width / 2 ? -1 : 1))
  }
  const gestures = {
    onPointerDown: start, onPointerMove: move, onPointerUp: release,
    onPointerCancel: release, onLostPointerCapture: release, onPointerLeave: release, onClickCapture: click,
    onDragStart: e => e.preventDefault(),
  }
  function settle() {
    const drag = pointer.current
    if (drag?.held) return release({ type: 'pointercancel', pointerId: drag.id })
    // 關閉時讓紙張快些落下，保持正在前翻或退回的方向。
    for (const motion of frame.current.getAnimations({ subtree: true })) {
      if (motion.animationName?.startsWith('leaf-') && motion.playState === 'running') {
        motion.updatePlaybackRate(Math.sign(motion.playbackRate) * 2.4)
      }
    }
  }
  return { turning, flip, gestures, settle }
}
