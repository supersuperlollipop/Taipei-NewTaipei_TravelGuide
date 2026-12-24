// 以一頁的寬度為單位，從書脊往外沿紙面等距取樣。每段只改變角度，不拉長紙張。
export function paperCurve(progress, segments) {
  const rotation = progress * Math.PI
  const bend = Math.sin(rotation)
  const points = [{ x: 0, z: 0, angle: 0 }]
  let x = 0
  let z = 0
  for (let i = 0; i < segments; i++) {
    const u = (i + .5) / segments
    // 起頁時靠書脊的部分先貼住書，落頁時換外緣先攤平。彎曲集中在紙腰。
    const curl = 1.38 * Math.sin((u - .5) * 2.5) - .48 * Math.cos(rotation)
    const angle = Math.min(Math.PI, Math.max(0, rotation + curl * bend))
    x += Math.cos(angle) / segments
    z += Math.sin(angle) / segments
    points.push({ x, z, angle })
  }
  return points
}

// 以紙端水平位置反查翻頁角度，拖曳時避免再套用自動翻頁的緩動。
export const singleRotation = .77
const positions = Array.from({ length: 101 }, (_, i) => paperCurve(i / 100, 32).at(-1).x)
export function dragProgress(distance, single) {
  if (distance <= 0 || distance >= 1) return Math.max(0, Math.min(1, distance))
  const end = single ? singleRotation * 100 : 100
  const target = 1 - distance * (1 - positions[end])
  const i = positions.findIndex(x => x <= target)
  return (i - 1 + (positions[i - 1] - target) / (positions[i - 1] - positions[i])) / end
}

// 輕碰不翻頁，短促的滑動看速度，慢慢拖則可以中途放手退回原頁。
export function shouldTurn(progress, speed) {
  if (speed < -.45) return false
  return progress >= .16 || (progress >= .085 && speed > .55)
}
