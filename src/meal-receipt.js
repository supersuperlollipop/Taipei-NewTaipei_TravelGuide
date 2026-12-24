import { amount } from './meal-plan.js'

export function downloadReceipt(food, menu, people, bill) {
  const rows = [
    ...bill.chosen.map(item => [
      item.key + (item.custom ? '（自訂）' : ''),
      amount(item.unit) + ' × ' + item.count + ' ＝ ' + amount(item.line),
    ]),
    ['餐點小計', amount(bill.subtotal)],
  ]
  if (menu.service) rows.push(['服務費 ' + menu.service + '%', amount(bill.fees)])
  if (menu.tea) rows.push(['茶水費（' + people + ' 人）', amount(bill.water)])
  const notes = [menu.note, bill.warning, '僅供預算試算，非訂單或消費憑證。售價以現場為準。'].filter(Boolean)
  const paper = document.createElement('canvas')
  paper.width = 1000
  paper.height = 440 + rows.length * 68 + notes.length * 42
  const ctx = paper.getContext('2d')
  const ink = '#612d20', red = '#9d1e23'
  ctx.fillStyle = '#fff5dc'
  ctx.fillRect(0, 0, paper.width, paper.height)
  for (const inset of [12, 22]) {
    ctx.strokeStyle = inset === 12 ? red : '#e5aa46'
    ctx.lineWidth = inset === 12 ? 10 : 4
    ctx.strokeRect(inset, inset, paper.width - inset * 2, paper.height - inset * 2)
  }
  function print(text, x, y, size, align = 'center', color = ink, width = 875) {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = 'bold ' + size + 'px "Microsoft JhengHei", sans-serif'
    ctx.fillText(text, x, y, width)
  }
  print('✦  漫漫的點餐助手  ✦', 500, 90, 35, 'center', red)
  print(food.name, 500, 158, 48)
  print(new Date().toLocaleDateString('zh-TW') + '　・　' + people + ' 人　・　新臺幣', 500, 210, 27)
  let y = 268
  for (const [title, value] of rows) {
    ctx.fillStyle = '#edc388'
    ctx.fillRect(64, y - 39, 872, 2)
    print(title, 64, y + 6, 30, 'left', ink, 396)
    print(value, 936, y + 6, 29, 'right', ink, 466)
    y += 68
  }
  print('預估總額 ' + amount(bill.total) + '　每人約 ' + amount(bill.average), 500, y + 22, 42, 'center', red)
  notes.forEach((note, i) => print(note, 500, y + 88 + 42 * i, 26))
  const download = document.createElement('a')
  download.href = paper.toDataURL('image/png')
  download.download = food.name + '－' + people + '人預算收據.png'
  download.click()
}
