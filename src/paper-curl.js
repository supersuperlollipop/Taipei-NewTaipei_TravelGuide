import { paperCurve, singleRotation } from './paper-curve.js'
import { drawStamp } from './draw-stamp.js'

function surface(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

// 從實際排版讀取每行的字元範圍，避免翻頁時拆開音節或把文字硬切成兩半。
export function printWrappedText(ctx, el, paper, rect, lineHeight) {
  const text = el.firstChild.data
  const range = document.createRange()
  let middle, line = ''
  function flush() {
    if (line.trim()) ctx.fillText(line.trim(), rect.left - paper.left + rect.width / 2,
      middle - paper.top, rect.width)
    line = ''
  }
  const segments = new Intl.Segmenter(document.documentElement.lang).segment(text)
  for (const { segment, index } of segments) {
    range.setStart(el.firstChild, index)
    range.setEnd(el.firstChild, index + segment.length)
    const glyph = range.getBoundingClientRect()
    const center = glyph.top + glyph.height / 2
    if (middle === undefined || Math.abs(center - middle) > lineHeight / 2) {
      flush()
      middle = center
    }
    line += segment
  }
  flush()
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
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    const count = el.querySelector('small')
    if (count) {
      const badge = count.getBoundingClientRect()
      const title = el.firstChild.textContent.trim()
      ctx.fillText(title, x + parseFloat(style.paddingLeft) + ctx.measureText(title).width / 2, y + rect.height / 2)
      ctx.font = '800 ' + getComputedStyle(count).fontSize + ' ' + style.fontFamily
      ctx.fillText(count.textContent, badge.left - paper.left + badge.width / 2, badge.top - paper.top + badge.height / 2)
      return
    }
    const lineHeight = parseFloat(style.lineHeight)
    if (Intl.Segmenter && rect.height > lineHeight * 1.5) {
      printWrappedText(ctx, el, paper, rect, lineHeight)
    } else ctx.fillText(el.textContent, x + rect.width / 2, y + rect.height / 2, rect.width)
  }
  label(page.querySelector('h2'), left ? '#b8dffa' : '#e2cefa')
  for (const slot of page.querySelectorAll('.stamp-slot')) {
    const art = slot.querySelector('.stamp-art')
    const rect = art.getBoundingClientRect()
    drawStamp(ctx, art.querySelector('.ink, .sketch'), art.querySelector('.stamp-check'),
      rect.left - paper.left, rect.top - paper.top, rect.width)
    label(slot.querySelector('span'), '#ffe4b9')
  }
  ctx.strokeStyle = '#e4b67e'
  ctx.lineWidth = w * .006
  ctx.strokeRect(0, 0, w, h)
  return face
}

// 換頁的正反面各印一次。翻過曲面最前端的部分取背面，從書脊向外畫可自然遮住底層。
export function createPaperCurl(book, backwards, tilt) {
  const single = matchMedia('(max-width: 800px)').matches
  const side = single ? '.current' : '[data-side="1"]'
  const right = book.querySelector((backwards ? '.open-spread ' : '.previous-spread ') + side)
  const left = book.querySelector((backwards ? '.previous-spread ' : '.open-spread ') + '[data-side="0"]')
  const bounds = book.getBoundingClientRect()
  const page = right.getBoundingClientRect()
  const w = bounds.width * (single ? .89 : .462)
  const h = page.height + bounds.width * (single ? .045 : .023)
  const spine = bounds.width * (single ? .055 : .5)
  const top = page.top - bounds.top - bounds.width * (single ? .014 : .01)
  return renderSheet(book, backwards, tilt, { single, right, left, w, h, spine, top, print: printPage })
}

// 護照和菜單各自排版，只共用紙張的捲曲、投影及正反面切換。
export function renderSheet(book, backwards, tilt, layout) {
  const { single, right, left, w, h, spine, top, print, liftScale = 1, paper = '#fff0d5' } = layout
  const canvas = book.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const bounds = book.getBoundingClientRect()
  const scale = Math.max(1, Math.min(1.65, devicePixelRatio))
  const size = Math.round(w * scale)
  const height = Math.round(h * scale)
  const segments = Math.min(180, Math.ceil(w / 3))
  const area = canvas.getBoundingClientRect()
  canvas.width = Math.round(area.width * scale)
  canvas.height = Math.round(area.height * scale)
  const front = print(right, { left: bounds.left + spine, top: bounds.top + top, width: w, height: h }, size, height)
  const back = single ? null : print(left, { left: bounds.left + spine - w, top: bounds.top + top, width: w, height: h }, size, height)
  if (!front || (!single && !back)) return null
  // 手機沒有可攤開的左頁，翻過去時只露出紙背，避免出現鏡像文字。
  const crease = w * .065
  const offset = bounds.top - area.top + top
  const origin = spine * scale
  const trims = Array.from({ length: segments + 1 }, (_, i) => {
    const edge = Math.max(0, crease - w * (1 - i / segments))
    return crease - Math.sqrt(Math.max(0, crease ** 2 - edge ** 2))
  })

  function render(progress) {
    const t = backwards ? 1 - progress : progress
    const points = paperCurve(single ? t * singleRotation : t, segments)
    const lift = Math.sin(Math.PI * t)
    const projected = points.map(({ x, z }, i) => {
      const rise = z * w * liftScale
      const trim = trims[i]
      const skew = rise * tilt
      return { x: x * w + skew, y: trim - rise * .23,
        bottom: x * w - skew, base: h - trim + rise * .09 }
    })
    const tip = projected.at(-1)
    const fold = points.findIndex(p => p.angle > Math.PI / 2)
    const peak = fold < 0 ? segments : fold - 1

    // 紙張尚未抬起、即將貼平時，與原來的圖文交接。
    const flat = Math.max(0, 1 - (single ? t : Math.min(t, 1 - t)) / .055)
    canvas.style.opacity = 1 - flat
    // 透明時下方只留同一頁，畫布完全遮住後才換底頁。
    book.style.setProperty('--flat-start', progress < .5 && flat > 0 ? 1 : 0)
    book.style.setProperty('--flat-end', progress > .5 && flat > 0 ? 1 : 0)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(scale, 0, 0, scale, origin, offset * scale)
    ctx.save()
    if (single) {
      ctx.beginPath()
      ctx.rect(0, -offset, w * 1.06, area.height)
      ctx.clip()
    }

    // 投影跟著紙端移動，紙張越高，陰影越寬、邊界越柔和。
    const reach = (tip.x + tip.bottom) / 2
    const width = w * (.045 + lift * .29)
    const shadow = ctx.createLinearGradient(reach - width, 0, reach + width, 0)
    shadow.addColorStop(0, '#70340e00')
    shadow.addColorStop(.55, '#71331288')
    shadow.addColorStop(1, '#70340e00')
    ctx.globalAlpha = lift
    ctx.fillStyle = shadow
    ctx.fillRect(-w, 0, 2 * w, h)
    ctx.globalAlpha = 1

    // 正反面分開畫，直接在投影後的紙面覆上明暗，省去逐幀重印兩張大圖。
    function drawSide(from, to, reverse) {
      if (from === to) return
      const face = reverse ? back : front
      if (face) {
        for (let i = from; i < to; i++) {
          const a = projected[i]
          const b = projected[i + 1]
          const dx = b.x - a.x
          const span = Math.max(Math.abs(dx), Math.abs(b.bottom - a.bottom))
          const start = reverse ? segments - i - 1 : i
          ctx.setTransform(scale, 0, (a.bottom - a.x) * scale, (a.base - a.y) * scale,
            origin + (a.x + Math.min(0, dx)) * scale, (offset + a.y) * scale)
          ctx.drawImage(face, start * size / segments, 0, size / segments, height,
            -.5 / scale, 0, span + 1 / scale, 1)
        }
        ctx.setTransform(scale, 0, 0, scale, origin, offset * scale)
      }

      ctx.beginPath()
      for (let i = from; i <= to; i++) ctx.lineTo(projected[i].x, projected[i].y)
      for (let i = to; i >= from; i--) ctx.lineTo(projected[i].bottom, projected[i].base)
      ctx.closePath()
      if (!face) {
        ctx.fillStyle = paper
        ctx.fill()
      }
      const start = projected[from]
      const end = projected[to]
      const shade = ctx.createLinearGradient(start.x, start.y, end.x, end.y)
      shade.addColorStop(0, reverse ? '#87431a84' : '#7937134d')
      shade.addColorStop(.2, reverse ? '#b06b3433' : '#b56a3219')
      shade.addColorStop(.64, '#fffee8a8')
      shade.addColorStop(1, reverse ? '#c887473b' : '#a05e306b')
      ctx.globalAlpha = lift
      ctx.fillStyle = shade
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.strokeStyle = '#d59d69'
      ctx.lineWidth = .8
      ctx.stroke()
    }
    drawSide(0, peak, false)
    drawSide(peak, segments, true)
    ctx.beginPath()
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(tip.bottom, tip.base)
    ctx.strokeStyle = '#fff8dc'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
  }
  return render
}
