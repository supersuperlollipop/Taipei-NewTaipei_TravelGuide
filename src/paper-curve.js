// 以一頁的寬度為單位，從書脊往外沿紙面等距取樣。每段只改變角度，不拉長紙張。
export function paperCurve(progress, segments, single = false) {
  const t = single ? progress * .62 : progress
  const bend = Math.sin(t * Math.PI)
  const points = [{ x: 0, z: 0, angle: 0 }]
  let x = 0
  let z = 0
  for (let i = 0; i < segments; i++) {
    const u = (i + .5) / segments
    const angle = Math.min(Math.PI, Math.max(0, t * Math.PI + (u - .46) * 2.72 * bend))
    x += Math.cos(angle) / segments
    z += Math.sin(angle) / segments
    points.push({ x, z, angle })
  }
  return points
}

// 輕碰不翻頁，短促的滑動看速度，慢慢拖則可以中途放手退回原頁。
export function shouldTurn(progress, speed) {
  if (speed < -.45) return false
  return progress >= .16 || (progress >= .085 && speed > .55)
}
