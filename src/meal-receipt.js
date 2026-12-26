// 先量每一行，再決定紙張長度。文字連同組合符號一起換行。
export function receiptLines(context, text, width, lang) {
  const segments = Intl.Segmenter
    ? [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].map(s => s.segment)
    : text.split(/(\s+)/)
  const lines = []
  let line = ''
  for (const part of segments) {
    if (line.trim() && context.measureText(line + part).width > width) {
      lines.push(line.trim())
      line = ''
    }
    line += part
  }
  return [...lines, line.trim()].filter(Boolean)
}

export async function downloadReceipt(food, menu, people, bill, locale) {
  const { t, lang, amount } = locale
  const rows = [
    ...bill.chosen.map(item => [
      item.name + ' · ' + item.size + (item.custom ? ' (' + t.自訂 + ')' : ''),
      amount(item.unit) + ' × ' + item.count + ' = ' + amount(item.line),
    ]),
    [t.餐點小計, amount(bill.subtotal)],
  ]
  if (menu.service) rows.push([t.服務費 + ' ' + menu.service + '%', amount(bill.fees)])
  if (menu.tea) rows.push([t.茶水費 + ' × ' + people, amount(bill.water)])
  const notes = [menu.note, bill.warning, t.mealTerms].filter(Boolean)
  const paper = document.createElement('canvas')
  paper.width = 1000
  const ctx = paper.getContext('2d')
  const family = getComputedStyle(document.documentElement).getPropertyValue('--serif').trim() || 'sans-serif'
  const font = size => '700 ' + size + 'px ' + family
  const ink = '#612d20', red = '#9d1e23'
  await document.fonts.ready
  let y = 55
  const lines = []
  function add(text, size, color = ink) {
    ctx.font = font(size)
    for (const line of receiptLines(ctx, text, 868, lang)) {
      lines.push({ text: line, size, color, y: y + size })
      y += Math.ceil(size * 1.78)
    }
  }
  add('✦  ' + t.漫漫的點餐助手 + '  ✦', 35, red)
  add(food.name, 44)
  add(new Date().toLocaleDateString(lang) + '  ·  ' + t.用餐人數 + ' ' + people + '  ·  TWD', 27)
  for (const [title, value] of rows) {
    lines.push({ rule: true, y })
    y += 9
    ctx.font = font(29)
    const right = Math.min(ctx.measureText(value).width + 30, 530)
    const left = receiptLines(ctx, title, 872 - right, lang)
    lines.push({ text: value, size: 29, y: y + 30, align: 'right', x: 936, width: right - 12 })
    for (const line of left) {
      lines.push({ text: line, size: 29, y: y + 30, align: 'left', x: 64, width: 872 - right })
      y += 52
    }
    y += 8
  }
  add(t.預估總額 + ' ' + amount(bill.total), 40, red)
  add(t.每人約 + ' ' + amount(bill.average), 34, red)
  notes.forEach(note => add(note, 26))
  paper.height = y + 50
  ctx.fillStyle = '#fff5dc'
  ctx.fillRect(0, 0, paper.width, paper.height)
  for (const inset of [12, 22]) {
    ctx.strokeStyle = inset === 12 ? red : '#e5aa46'
    ctx.lineWidth = inset === 12 ? 10 : 4
    ctx.strokeRect(inset, inset, paper.width - inset * 2, paper.height - inset * 2)
  }
  for (const line of lines) {
    if (line.rule) {
      ctx.fillStyle = '#edc388'
      ctx.fillRect(64, line.y, 872, 2)
    } else {
      ctx.fillStyle = line.color || ink
      ctx.textAlign = line.align || 'center'
      ctx.font = font(line.size)
      ctx.fillText(line.text, line.x || 500, line.y, line.width || 872)
    }
  }
  const download = document.createElement('a')
  download.href = paper.toDataURL('image/png')
  download.download = food.name + '－' + t.我的試算清單 + '-' + people + '.png'
  download.click()
}
