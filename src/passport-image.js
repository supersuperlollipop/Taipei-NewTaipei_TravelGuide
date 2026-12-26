import { chapters, cities, rewards, stampArt, totals } from './passport-data.js'
import { receiptLines as wrapLines } from './meal-receipt.js'
import { drawStamp } from './draw-stamp.js'

// 在本機排版，與螢幕大小、護照目前的分頁或篩選無關。
async function picture(name) {
  const image = new Image()
  image.src = import.meta.env.BASE_URL + 'art/' + name + '.webp'
  await image.decode()
  return image
}

// 先等字型到齊。每一行依實際字寬換行，並量字面高度，給上下附標留空間。
async function startPrint(ctx, { lang, original }, family, texts) {
  const font = size => (original ? '800 ' : '700 ') + size + 'px ' + family
  await document.fonts.load(font(25), texts.join(' '))
  ctx.textAlign = 'center'
  return function label(text, x, y, size, width, height, color = '#552914', sign) {
    while (size >= 10) {
      ctx.font = font(size)
      let lines = [text]
      if (sign && ctx.measureText(text).width > width) {
        // 優先沿用木牌的語意斷行，讓人名和地名保留在同一行。
        const preferred = sign.split('\n')
        lines = preferred.length > 1 && preferred.every(part => ctx.measureText(part).width <= width)
          ? preferred : wrapLines(ctx, text, width, lang)
      }
      const boxes = lines.map(line => ctx.measureText(line))
      const heights = boxes.map(box => box.actualBoundingBoxAscent + box.actualBoundingBoxDescent)
      const gap = Math.ceil(size * .23)
      const total = heights.reduce((a, b) => a + b, 0) + gap * (lines.length - 1)
      if (total <= height && boxes.every(box => box.width <= width)) {
        let top = y - total / 2
        ctx.fillStyle = color
        lines.forEach((line, i) => {
          ctx.fillText(line, x, top + boxes[i].actualBoundingBoxAscent)
          top += heights[i] + gap
        })
        return
      }
      size--
    }
    throw new Error('護照文字超出可用範圍')
  }
}

// 八景明信片的原圖有兩處中文題字，預覽和下載共用同一張加上當前語言標籤的明信片。
export async function makePostcard(locale, family) {
  const image = await picture('passport/postcard')
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  ctx.scale(canvas.width / 790, canvas.height / 527)
  const title = locale.t.brand
  const caption = locale.m('八景紀念')
  const label = await startPrint(ctx, locale, family, [title, caption])
  function ribbon(text, y, w, h, size) {
    ctx.beginPath()
    ctx.roundRect(395 - w / 2, y - h / 2, w, h, h / 3)
    ctx.fillStyle = '#fff1cf'
    ctx.fill()
    ctx.strokeStyle = '#b86b30'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 3])
    ctx.stroke()
    label(text, 395, y, size, w - 24, h - 12, '#773714')
  }
  ribbon(title, 71, 414, 96, 40)
  ribbon(caption, 493, 240, 40, 23)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .97))
  if (!blob) throw new Error('無法建立八景明信片')
  return blob
}

export async function downloadPassport(ids, dates, midnight, captain, locale, family) {
  const { t, name, sign, cityName, m, day, stamps: stampCount, original } = locale
  const separator = original ? '・' : ' · '
  const title = t.brand + separator + t.passport
  const progress = m('已收集') + ' ' + ids.length + ' / ' + totals
  const level = rewards.findLast(r => ids.length >= r.count)
  const footer = level ? m('漫漫的旅行紀念') + separator + m(level.title) : m('跟著漫漫出發，收集第一枚紀念章！')
  const list = chapters.flat()
  const [sky, bear, check, stamps] = await Promise.all([
    picture('passport/skyline'), picture(captain ? 'passport/captain' : 'passport/guide'), picture('passport/check'),
    Promise.all(list.map(async place => {
      const earned = ids.includes(place.id)
      const status = earned ? day(dates[place.id]) || m('已收集') : m('未收集')
      return { text: name(place), sign: sign(place), earned, status, image: await picture(stampArt(place, earned)) }
    })),
  ])
  const canvas = document.createElement('canvas')
  const widths = 6
  const heights = chapters.map(group => Math.ceil(group.length / widths) * 316 + 105)
  canvas.width = 1536
  canvas.height = 355 + heights[0] + heights[1] + 105
  const ctx = canvas.getContext('2d')
  const label = await startPrint(ctx, locale, family, [
    title, progress, footer, ...cities.map(cityName), '0123456789', ...stamps.flatMap(s => [s.text, s.status]),
  ])
  const accent = midnight ? '#2e416d' : '#be4939'
  ctx.fillStyle = '#fff5e4'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(sky, 0, 0, 1536, 355)
  ctx.fillStyle = '#fff7e8f5'
  ctx.beginPath()
  ctx.roundRect(291, 72, 954, 210, 90)
  ctx.fill()
  ctx.strokeStyle = '#d49961'
  ctx.lineWidth = 4
  ctx.stroke()
  label(title, 768, 143, 58, 805, 95, accent)
  label(progress, 768, 224, 38, 680, 59, '#6c3924')
  ctx.drawImage(bear, 1169, 117, 190, 190)
  let top = 355
  let offset = 0
  chapters.forEach((group, i) => {
    const earned = group.filter(place => ids.includes(place.id)).length
    ctx.fillStyle = i ? '#ffdfc5' : '#d9ebf6'
    ctx.beginPath()
    ctx.roundRect(448, top, 640, 75, 38)
    ctx.fill()
    label(cityName(cities[i]) + '  ' + earned + ' / ' + group.length, 768, top + 37, 38, 560, 61)
    group.forEach((_, j) => {
      const { text, sign, image, status, earned } = stamps[offset + j]
      const x = 168 + j % widths * 240
      const y = top + 190 + Math.floor(j / widths) * 316
      drawStamp(ctx, image, earned ? check : null, x - 93, y - 93, 186)
      label(text, x, y + 138, 25, 222, 76, '#552914', sign)
      label(status, x, y + 198, 21, 222, 34, earned ? '#a43e27' : '#946f55')
    })
    top += heights[i]
    offset += group.length
  })
  label(footer, 768, top + 42, 35, 1320, 78, accent)
  ctx.strokeStyle = accent
  ctx.lineWidth = 12
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('無法建立護照圖片')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = t.brand + '-' + t.passport + '-' + (original ? ids.length + '枚' : stampCount(ids.length)) + '.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
