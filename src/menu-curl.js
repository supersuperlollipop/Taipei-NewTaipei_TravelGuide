import { renderSheet } from './paper-curl.js'

function printTrim(ctx, page, w, h, sweet) {
  const deck = page.closest('.menu-deck')
  const blossom = deck.querySelector('.menu-blossom')
  const petals = deck.querySelector('.menu-petals')
  const right = page.previousElementSibling
  const unit = w / (page.parentElement.childElementCount === 1 ? 80 : 42.5)
  ctx.save()
  if (right) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  const shade = ctx.createLinearGradient(w * .85, 0, w, 0)
  shade.addColorStop(0, '#7f341500')
  shade.addColorStop(1, '#7f34154f')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
  function flower(image, x, y, size) {
    if (!image?.naturalWidth) return
    const height = size * image.naturalHeight / image.naturalWidth
    ctx.drawImage(image, (w - size - 2 * unit) * x + unit, (h - height - 2 * unit) * y + unit, size, height)
  }
  flower(sweet ? petals : blossom, .01, .01, sweet ? w * .19 : 4.2 * unit)
  flower(blossom, .98, sweet ? .75 : .95, sweet ? w * .11 : 3 * unit)
  ctx.restore()
}

function printIcon(ctx, icon, paper) {
  const rect = icon.getBoundingClientRect()
  const style = getComputedStyle(icon)
  ctx.save()
  ctx.translate(rect.left - paper.left, rect.top - paper.top)
  const path = icon.querySelector('path')
  if (path) {
    const box = icon.viewBox.baseVal
    ctx.scale(rect.width / box.width, rect.height / box.height)
    ctx.fillStyle = getComputedStyle(path).fill
    ctx.fill(new Path2D(path.getAttribute('d')), 'evenodd')
  } else {
    ctx.fillStyle = style.color
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    ctx.fillText(icon.textContent, rect.width / 2, rect.height / 2)
  }
  ctx.restore()
  return rect.width + parseFloat(getComputedStyle(icon.parentElement).columnGap)
}

// 將這一頁實際使用的料理圖、換行和打卡狀態印到紙面，拖曳時不必逐幀讀取版面。
function printMenu(page, paper, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const { width: w, height: h } = paper
  const sweet = page.closest('[data-menu]').dataset.menu === 'sweet'
  const sheet = getComputedStyle(page).getPropertyValue('--sheet').trim()
  ctx.scale(width / w, height / h)
  const wash = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * .72)
  wash.addColorStop(0, '#fffaf0')
  wash.addColorStop(.76, sheet)
  wash.addColorStop(1, '#f8d0a4')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = sweet ? '#f7999f' : '#e3a66b'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.roundRect(5, 5, w - 10, h - 10, w * .055)
  ctx.stroke()
  if (sweet) {
    ctx.setLineDash([2, 3])
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    ctx.setLineDash([])
  }
  printTrim(ctx, page, w, h, sweet)

  const image = page.querySelector('img')
  if (image?.naturalWidth) {
    const dish = page.querySelector('.food-picture')
    const rect = (dish || image).getBoundingClientRect()
    const x = rect.left - paper.left
    const y = rect.top - paper.top
    if (dish) {
      const index = Number(image.dataset.cell)
      const sw = image.naturalWidth / 2
      const sh = image.naturalHeight / 4
      ctx.save()
      ctx.translate(x + rect.width / 2, y + rect.height / 2)
      ctx.scale(rect.width, rect.height)
      ctx.beginPath()
      ctx.ellipse(0, 0, .5, .5, 0, 0, 2 * Math.PI)
      ctx.clip()
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(image, index % 2 * sw, Math.floor(index / 2) * sh, sw, sh, -.5, -.5, 1, 1)
      ctx.globalCompositeOperation = 'source-over'
      const edge = ctx.createRadialGradient(0, 0, .38, 0, 0, .5)
      edge.addColorStop(0, '#fffaf000')
      edge.addColorStop(1, sheet)
      ctx.fillStyle = edge
      ctx.fillRect(-.5, -.5, 1, 1)
      ctx.restore()
    } else {
      ctx.drawImage(image, x, y, rect.width, rect.height)
    }
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const el of page.querySelectorAll('h3, small, .menu-bill > *, .menu-end > strong, button, .menu-end a')) {
    const style = getComputedStyle(el)
    const rect = el.getBoundingClientRect()
    const x = rect.left - paper.left
    const y = rect.top - paper.top
    const button = el.matches('button,a')
    if (sweet && el.matches('.menu-bill strong')) {
      ctx.strokeStyle = style.borderColor
      ctx.beginPath()
      ctx.roundRect(x, y, rect.width, rect.height, rect.height / 2)
      ctx.stroke()
    }
    if (button) {
      const red = el.matches('.menu-check[aria-pressed=false]')
      const gradient = ctx.createLinearGradient(0, y, 0, y + rect.height)
      gradient.addColorStop(0, red ? '#ff9b87' : '#fffaf0')
      gradient.addColorStop(1, red ? '#ef5149' : '#ffdda5')
      ctx.fillStyle = gradient
      ctx.strokeStyle = style.borderColor
      ctx.beginPath()
      ctx.roundRect(x, y, rect.width, rect.height, rect.height / 2)
      ctx.fill()
      ctx.stroke()
    }
    ctx.fillStyle = style.color
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    const icon = el.querySelector('b,svg')
    const shift = icon ? printIcon(ctx, icon, paper) : 0
    const text = (icon ? el.lastChild : el).textContent.trim()
    if (Intl.Segmenter && !button && el.childNodes.length === 1 && rect.height > parseFloat(style.lineHeight) * 1.5) {
      // 以瀏覽器的斷行為準，整行繪製以保留泰文和緬文的組合字形。
      const range = document.createRange()
      let top, middle, line = ''
      const flush = () => {
        if (line.trim()) ctx.fillText(line.trim(), x + rect.width / 2, middle, rect.width)
        line = ''
      }
      const segments = new Intl.Segmenter(document.documentElement.lang).segment(text)
      for (const { segment, index } of segments) {
        range.setStart(el.firstChild, index)
        range.setEnd(el.firstChild, index + segment.length)
        const glyph = range.getBoundingClientRect()
        if (top === undefined || Math.abs(glyph.top - top) > parseFloat(style.lineHeight) / 2) {
          flush()
          top = glyph.top
          middle = top - paper.top + glyph.height / 2
        }
        line += segment
      }
      flush()
    } else ctx.fillText(text, x + (rect.width + shift) / 2, y + rect.height / 2, rect.width - shift)
  }
  return canvas
}

export function createMenuCurl(deck, backwards, tilt, single) {
  const front = deck.querySelector(backwards ? '.current' : '.outgoing')
  const back = deck.querySelector(backwards ? '.outgoing' : '.current')
  const bounds = deck.getBoundingClientRect()
  const sweet = deck.closest('[data-menu]').dataset.menu === 'sweet'
  return renderSheet(deck, backwards, tilt, {
    single, right: front.lastElementChild, left: back.firstElementChild,
    w: bounds.width / (single ? 1 : 2), h: bounds.height,
    spine: single ? 0 : bounds.width / 2, top: 0,
    print: printMenu, liftScale: sweet ? 1.08 : .92,
    paper: getComputedStyle(deck).getPropertyValue('--sheet').trim(),
  })
}
