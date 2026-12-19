import { useLayoutEffect, useRef, useState } from 'react'
import { createPaperCurl } from './paper-curl.js'
import { shouldTurn } from './paper-curve.js'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// 點按、鍵盤和拖曳共用同一組書頁動畫。放手前只預覽，翻完才更新頁碼。
export function usePageTurn(frame, page, pages, setPage, disabled) {
  const [turning, setTurning] = useState(null)
  const pointer = useRef(null)
  const suppressClick = useRef(false)

  useLayoutEffect(() => {
    if (!turning) return
    const book = frame.current
    if (disabled || !book) {
      pointer.current = null
      setTurning(null)
      return
    }
    const animations = book.getAnimations({ subtree: true })
      .filter(a => a.animationName?.startsWith('leaf-'))
    const clock = animations.find(a => a.animationName === 'leaf-clock')
    const drag = pointer.current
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
        render = createPaperCurl(book, turning.direction === 'prev')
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
      request = requestAnimationFrame(paint)
    }
    function prepare() { dirty = true }
    if (clock) {
      paint()
      book.addEventListener('load', prepare, true)
      window.addEventListener('resize', prepare)
    }
    // 改變視窗大小或切換減少動態效果，瀏覽器可能會取消動畫。
    Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (!active) return
      if (!drag?.cancelled) setPage(turning.to)
      setTurning(null)
    })
    return () => {
      active = false
      cancelAnimationFrame(request)
      book.removeEventListener('load', prepare, true)
      window.removeEventListener('resize', prepare)
    }
  }, [turning, frame, setPage, disabled])

  function flip(to) {
    if (disabled || turning || to < 0 || to >= pages || to === page) return
    if (reducedMotion()) setPage(to)
    else setTurning({ to, direction: to > page ? 'next' : 'prev' })
  }

  function scrub(drag) {
    for (const animation of drag.animations || []) {
      animation.pause()
      animation.currentTime = animation.effect.getTiming().duration * drag.progress
    }
  }

  function start(e) {
    suppressClick.current = false
    if (disabled || turning || !e.isPrimary || e.button !== 0 || e.target.closest('.city-tabs,.book-bear')) return
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp, speed: 0 }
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
      if (!reducedMotion()) flip(page + drag.step)
    }
    drag.progress = Math.min(.99, Math.max(0, dx * drag.step / (e.currentTarget.clientWidth * .62)))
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
    const speed = e.timeStamp - drag.time > 90 ? 0 : drag.speed
    drag.cancelled = e.type !== 'pointerup' || !shouldTurn(drag.progress, speed)
    if (!drag.animations) {
      if (drag.cancelled) setTurning(null)
      else flip(page + drag.step)
    }
    for (const animation of drag.animations || []) {
      if (drag.cancelled && !drag.progress) animation.cancel()
      else if (drag.cancelled) animation.reverse()
      else {
        animation.playbackRate = 1 + Math.min(1.2, Math.max(0, speed) * .48)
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
  return { turning, flip, gestures }
}
