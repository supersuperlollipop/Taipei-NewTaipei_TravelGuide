import { useLayoutEffect, useRef, useState } from 'react'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// 點按、鍵盤和拖曳共用同一組書頁動畫。放手前只預覽，翻完才更新頁碼。
export function usePageTurn(frame, page, pages, setPage, disabled) {
  const [turning, setTurning] = useState(null)
  const pointer = useRef(null)
  const suppressClick = useRef(false)

  useLayoutEffect(() => {
    if (!turning) return
    const animations = frame.current.getAnimations({ subtree: true })
      .filter(a => a.animationName?.startsWith('leaf-'))
    const drag = pointer.current
    if (drag?.step) {
      drag.animations = animations
      scrub(drag)
    }
    let active = true
    // 改變視窗大小或切換減少動態效果，瀏覽器可能會取消動畫。
    Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (!active) return
      if (!drag?.cancelled) setPage(turning.to)
      setTurning(null)
    })
    return () => { active = false }
  }, [turning, frame, setPage])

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
    if (disabled || turning || !e.isPrimary || e.button !== 0 || e.target.closest('button')) return
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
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
    scrub(drag)
  }
  function release(e) {
    // 觸控起點可能是印章。接手拖曳時，子元素也會發出失去捕捉的事件。
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return
    const drag = pointer.current
    if (drag?.id !== e.pointerId) return
    pointer.current = null
    if (!drag.step) return
    drag.cancelled = e.type !== 'pointerup' || drag.progress < .16
    if (!drag.animations) {
      if (drag.cancelled) setTurning(null)
      else flip(page + drag.step)
    }
    for (const animation of drag.animations || []) {
      if (drag.cancelled) animation.reverse()
      else animation.play()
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
