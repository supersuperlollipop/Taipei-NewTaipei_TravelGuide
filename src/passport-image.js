import { chapters, cities, rewards, stampArt, totals } from './passport-data.js'
import { drawStamp } from './draw-stamp.js'

// 在本機排版，與螢幕大小、護照目前的分頁或篩選無關。
async function picture(name) {
  const image = new Image()
  image.src = import.meta.env.BASE_URL + 'art/' + name + '.webp'
  await image.decode()
  return image
}

function label(ctx, text, x, y, size, color = '#552914', width = 230) {
  ctx.font = '800 ' + size + 'px "Noto Serif TC", serif'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(text, x, y, width)
}

function drawEntry(ctx, { place, image, earned, date }, check, x, y) {
  ctx.save()
  drawStamp(ctx, image, earned ? check : null, x - 93, y - 93, 186)
  const text = place.name
  const split = Math.ceil(text.length / 2)
  const lines = text.length > 9 ? [text.slice(0, split), text.slice(split)] : [text]
  lines.forEach((line, i) => label(ctx, line, x, y + 125 + 29 * i, 25))
  label(ctx, earned ? date || '已收集' : '尚未收集', x, y + 189, 21, earned ? '#a43e27' : '#946f55')
  ctx.restore()
}

export async function downloadPassport(ids, dates, midnight, captain) {
  const list = chapters.flat()
  const texts = list.map(p => p.name).join('') + '雙北漫遊旅行護照已收集尚未收集臺北市新北市0123456789'
  const [sky, bear, check, stamps] = await Promise.all([
    picture('passport/skyline'), picture(captain ? 'passport/captain' : 'passport/guide'), picture('passport/check'),
    Promise.all(list.map(async place => {
      const earned = ids.includes(place.id)
      return { place, earned, date: dates[place.id], image: await picture(stampArt(place, earned)) }
    })),
    document.fonts.load('800 25px "Noto Serif TC"', texts),
  ])
  const canvas = document.createElement('canvas')
  const widths = 6
  const heights = chapters.map(group => Math.ceil(group.length / widths) * 316 + 105)
  canvas.width = 1536
  canvas.height = 355 + heights[0] + heights[1] + 105
  const ctx = canvas.getContext('2d')
  const accent = midnight ? '#2e416d' : '#be4939'
  ctx.fillStyle = '#fff5e4'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(sky, 0, 0, 1536, 355)
  ctx.fillStyle = '#fff7e8f5'
  ctx.beginPath()
  ctx.roundRect(412, 88, 712, 179, 90)
  ctx.fill()
  ctx.strokeStyle = '#d49961'
  ctx.lineWidth = 4
  ctx.stroke()
  label(ctx, '雙北漫遊・旅行護照', 768, 168, 58, accent, 630)
  label(ctx, '已收集 ' + ids.length + ' / ' + totals, 768, 231, 38, '#6c3924', 400)
  ctx.drawImage(bear, 1034, 117, 190, 190)
  let top = 355
  let offset = 0
  chapters.forEach((group, i) => {
    const earned = group.filter(place => ids.includes(place.id)).length
    ctx.fillStyle = i ? '#ffdfc5' : '#d9ebf6'
    ctx.beginPath()
    ctx.roundRect(512, top, 512, 75, 38)
    ctx.fill()
    label(ctx, cities[i] + '　' + earned + ' / ' + group.length, 768, top + 52, 38, '#552914', 440)
    group.forEach((_, j) => {
      drawEntry(ctx, stamps[offset + j], check, 168 + j % widths * 240, top + 190 + Math.floor(j / widths) * 316)
    })
    top += heights[i]
    offset += group.length
  })
  const level = rewards.findLast(r => ids.length >= r.count)
  label(ctx, level ? '漫漫的旅行紀念・' + level.title : '跟著漫漫出發，收集第一枚紀念章！', 768, top + 42, 35, accent, 1240)
  ctx.strokeStyle = accent
  ctx.lineWidth = 12
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('無法建立護照圖片')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '雙北漫遊-旅行護照-' + ids.length + '枚.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
