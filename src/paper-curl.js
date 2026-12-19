import { paperCurve } from './paper-curve.js'

function surface(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

// 只在翻頁期間繪製紙面。沿用目前頁面中的印章、收集狀態和實際排版。
function printPage(page, paper, width, height) {
  const face = surface(width, height)
  const ctx = face.getContext('2d')
  const scale = width / paper.width
  ctx.scale(scale, height / paper.height)
  const w = paper.width
  const h = paper.height
  const left = page.dataset.side === '0'
  const wash = ctx.createLinearGradient(0, 0, w, h)
  wash.addColorStop(0, '#ffe6bf')
  wash.addColorStop(.45, '#fff6e6')
  wash.addColorStop(1, '#ffebce')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, w, h)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function label(el, fill) {
    const rect = el.getBoundingClientRect()
    if (!rect.width) return
    const x = rect.left - paper.left
    const y = rect.top - paper.top
    const style = getComputedStyle(el)
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, y, rect.width, rect.height, rect.height * .28)
    ctx.fill()
    ctx.fillStyle = '#572a14'
    ctx.font = '800 ' + style.fontSize + ' ' + style.fontFamily
    const text = el.textContent
    const mid = Math.ceil(text.length / 2)
    const lines = rect.height > parseFloat(style.lineHeight) * 1.5 ? [text.slice(0, mid), text.slice(mid)] : [text]
    lines.forEach((line, i) => ctx.fillText(line, x + rect.width / 2, y + rect.height * (i + .5) / lines.length, rect.width * .97))
  }
  label(page.querySelector('h2'), left ? '#b8dffa' : '#e2cefa')
  for (const slot of page.querySelectorAll('.stamp-slot')) {
    const art = slot.querySelector('.stamp-art')
    const rect = art.getBoundingClientRect()
    const x = rect.left - paper.left
    const y = rect.top - paper.top
    const d = rect.width
    const img = art.querySelector('.ink, .sketch')
    const scenic = art.classList.contains('scenic-stamp')
    ctx.save()
    ctx.beginPath()
    ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2)
    ctx.clip()
    if (img?.naturalWidth) {
      if (scenic && img.classList.contains('sketch')) {
        ctx.filter = 'url(#pencil)'
        ctx.globalCompositeOperation = 'multiply'
      }
      const size = Math.min(img.naturalWidth, img.naturalHeight)
      ctx.drawImage(img, (img.naturalWidth - size) / 2, (img.naturalHeight - size) / 2, size, size, x, y, d, d)
    }
    ctx.restore()
    if (scenic) {
      ctx.strokeStyle = '#eb8767'
      ctx.lineWidth = Math.max(1, d * .012)
      ctx.setLineDash([d * .035, d * .021])
      ctx.stroke()
      ctx.setLineDash([])
    }
    const check = art.querySelector('.stamp-check')
    if (check?.naturalWidth) ctx.drawImage(check, x + d * .4, y + d * .81, d * .2, d * .2)
    label(slot.querySelector('span'), '#ffe4b9')
  }
  ctx.strokeStyle = '#e4b67e'
  ctx.lineWidth = w * .006
  ctx.strokeRect(0, 0, w, h)
  return face
}

// 換頁的正反面各印一次。翻過曲面最前端的部分取背面，從書脊向外畫可自然遮住底層。
export function createPaperCurl(book, backwards) {
  const canvas = book.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const single = matchMedia('(max-width: 800px)').matches
  const side = single ? '.current' : '[data-side="1"]'
  const right = book.querySelector((backwards ? ':scope > ' : '.previous-spread ') + side)
  const left = book.querySelector((backwards ? '.previous-spread ' : ':scope > ') + '[data-side="0"]')
  const bounds = book.getBoundingClientRect()
  const page = right.getBoundingClientRect()
  const scale = Math.max(1.35, Math.min(2, devicePixelRatio))
  const w = bounds.width * (single ? .89 : .462)
  const h = page.height + bounds.width * (single ? .045 : .023)
  const spine = bounds.width * (single ? .055 : .5)
  const top = page.top - bounds.top - bounds.width * (single ? .014 : .01)
  const size = Math.round(w * scale)
  const height = Math.round(h * scale)
  const segments = Math.ceil(w)
  canvas.width = Math.round(bounds.width * scale)
  canvas.height = Math.round(bounds.height * 1.5 * scale)
  const pad = bounds.height * .25
  const front = printPage(right, { left: bounds.left + spine, top: bounds.top + top, width: w, height: h }, size, height)
  const back = single ? null : printPage(left, { left: bounds.left + spine - w, top: bounds.top + top, width: w, height: h }, size, height)
  const lit = surface(size, height * (single ? 1 : 2))
  const light = lit.getContext('2d')
  const crease = w * .065

  function render(progress) {
    const t = backwards ? 1 - progress : progress
    const points = paperCurve(t, segments, single)
    const lift = Math.sin(Math.PI * t)
    const slide = single ? Math.pow(t, 5) * w * .36 : 0
    // 在平面上先做好明暗，再隨紙面一起捲。斜照的光會落在不同的紙纖維上。
    for (const [i, face] of [front, back].entries()) {
      if (!face) continue
      const shade = light.createLinearGradient(i ? size : 0, 0, i ? 0 : size, 0)
      for (let k = 0; k <= 16; k++) {
        const u = k / 16
        const angle = points[Math.max(1, Math.round(u * segments))].angle
        const amount = (.11 - .19 * Math.cos(angle - 1.05) * (i ? -1 : 1)) * lift
        shade.addColorStop(u, amount > 0 ? 'rgba(115,49,8,' + amount + ')' : 'rgba(255,255,241,' + (-amount * 6) + ')')
      }
      light.drawImage(face, 0, i * height)
      light.fillStyle = shade
      light.fillRect(0, i * height, size, height)
    }

    ctx.setTransform(scale, 0, 0, scale, (spine - slide) * scale, (pad + top) * scale)
    ctx.clearRect(slide - spine, -pad - top, bounds.width, bounds.height * 1.5)
    const reach = points.at(-1).x * w
    const shadow = ctx.createLinearGradient(Math.min(0, reach) - w * .18, 0, Math.max(0, reach) + w * .28, 0)
    shadow.addColorStop(0, '#81330600')
    shadow.addColorStop(.48, '#853a09a6')
    shadow.addColorStop(1, '#853a0900')
    ctx.globalAlpha = lift
    ctx.fillStyle = shadow
    ctx.fillRect(single ? slide : -w, 0, single ? w : 2 * w, h)
    ctx.globalAlpha = 1

    // 每條紙帶依高度投影。下角比上角先動，紙端保留圓角。
    const projected = points.map(({ x, z }, i) => {
      const edge = Math.max(0, crease - w * (1 - i / segments))
      const trim = crease - Math.sqrt(Math.max(0, crease ** 2 - edge ** 2))
      const rise = z * w
      return { x: x * w + rise * .26, y: trim - rise * .31,
        skew: -rise * .42, length: h - 2 * trim + rise * .17 }
    })
    for (let i = 0; i < segments; i++) {
      const a = projected[i]
      const b = projected[i + 1]
      const reverse = points[i + 1].angle > Math.PI / 2
      const dx = b.x - a.x
      const span = Math.max(Math.abs(dx), Math.abs(dx + b.skew - a.skew))
      const start = reverse && back ? segments - i - 1 : i
      ctx.setTransform(scale, 0, a.skew * scale, a.length * scale,
        (spine - slide + a.x + Math.min(0, dx)) * scale, (pad + top + a.y) * scale)
      ctx.drawImage(lit, start * size / segments, reverse && back ? height : 0, size / segments, height,
        -.5 / scale, 0, span + 1 / scale, 1)
    }
    // 紙緣反光使捲起的薄頁與下面的紙堆分開。
    const tip = projected.at(-1)
    ctx.setTransform(scale, 0, 0, scale, (spine - slide) * scale, (pad + top) * scale)
    ctx.beginPath()
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(tip.x + tip.skew, tip.y + tip.length)
    ctx.strokeStyle = '#fff3d4'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
  return render
}
