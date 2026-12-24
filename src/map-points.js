import { byId } from './travel.js'

// 1536 × 1024 手繪圖上的位置，依地區分散排列。只供插畫顯示，不用於導航。
// 各項依序為圖釘中心的 x、y 和開始顯示的倍率。
export const mapPoints = {
  // 北海岸、淡水河口
  'tamsui-old-street': [365, 340, 1.5],
  'fort-san-domingo': [302, 233, 2],
  'customs-wharf': [248, 337, 2.5],
  bali: [182, 421, 2],
  shihsanhang: [105, 321, 2.5],
  sanzhi: [425, 157, 2.5],
  fugui: [535, 96, 2],
  laomei: [735, 78, 2.5],
  juming: [886, 147, 2],
  yehliu: [1095, 182, 1.5],

  // 北投、士林、中山、內湖
  yangmingshan: [775, 170, 1.5],
  'thermal-valley': [598, 194, 2],
  'childrens-park': [467, 273, 2.5],
  'astronomy-museum': [563, 300, 2.5],
  'shilin-night-market': [650, 315, 1.5],
  'palace-museum': [808, 276, 2],
  tfam: [603, 380, 2.5],
  miramar: [891, 353, 2],
  'dahu-park': [1027, 332, 2.5],

  // 市中心和臺北東南側
  'dadaocheng-wharf': [411, 427, 2],
  'dihua-street': [495, 358, 2.5],
  'ningxia-night-market': [505, 458, 2.5],
  moca: [600, 476, 2.5],
  'red-house': [355, 517, 2.5],
  'longshan-temple': [234, 558, 1.5],
  bopiliao: [330, 626, 2.5],
  'taiwan-museum': [460, 556, 2],
  'botanical-garden': [440, 668, 2.5],
  huashan: [569, 557, 1.5],
  'yongkang-street': [570, 645, 2.5],
  'daan-park': [672, 617, 2],
  'songshan-cultural-park': [816, 435, 2.5],
  'raohe-night-market': [970, 436, 1.5],
  'four-four': [727, 527, 2.5],
  xiangshan: [869, 536, 2],
  'taipei-zoo': [820, 655, 1.5],

  // 瑞芳、平溪與東南山區
  'gold-museum': [1401, 351, 2],
  bitou: [1333, 218, 2.5],
  houtong: [1255, 472, 1.5],
  'shifen-falls': [1290, 570, 2],
  pingxi: [1120, 606, 2],
  shenkeng: [990, 551, 2.5],
  shiding: [1051, 704, 2.5],
  bitan: [711, 752, 1.5],
  'wulai-street': [615, 838, 2],

  // 三重、板橋、鶯歌、三峽
  'metropolitan-park': [285, 419, 2.5],
  'lin-garden': [227, 661, 2],
  'ntpc-library': [303, 740, 2.5],
  'yingge-street': [166, 748, 1.5],
  'ceramics-museum': [254, 833, 2],
  ntcart: [364, 850, 2.5],
  sanxia: [473, 780, 1.5],
}

export const WIDTH = 1536
export const HEIGHT = 1024
export const maxZoom = 3.5
const [towerX, towerY, towerWidth] = byId['taipei-101'].position
// 101 插圖高 1.54 倍，扣除底部留白並計入滑鼠移入時向上浮起的距離。
export const towerHeight = 1.62

export function mapPosition(place, scale, size) {
  const point = place.position || mapPoints[place.id]
  if (place.id !== 'four-four' || !size?.h || !scale) return point
  // 木牌和圖釘不隨地圖等比放大，只在兩者太近時把圖釘顯示在木牌下方。
  const signTop = towerY - towerWidth * .1
  const clearance = Math.max(44, size.w * .044) * HEIGHT / (size.h * scale)
  return [point[0], Math.max(point[1], signTop + clearance), point[2]]
}

// 小螢幕上優先保留選中的景點和較早出現的圖釘，放大到最大倍率時顯示全部。
export function visiblePoints(scale, size, selectedId) {
  if (scale < 1.5) return []
  const points = Object.entries(mapPoints).filter(([, p]) => p[2] <= scale)
    .map(([id]) => [id, mapPosition(byId[id], scale, size)])
  points.sort(([a, x], [b, y]) => Number(b === selectedId) - Number(a === selectedId) || x[2] - y[2])
  const shown = []
  for (const [id, [x, y]] of points) {
    // 窄螢幕上，圖釘中心和塔身至少相隔 30px。保留搜尋結果和最大倍率的完整清單。
    const besideTower = y >= towerY - towerHeight * towerWidth && y <= towerY
    if (besideTower && id !== selectedId && scale < maxZoom &&
        Math.abs(x - towerX) * size.w * scale / WIDTH < 30) continue
    const overlap = shown.some(({ x: ox, y: oy }) => {
      return Math.hypot((x - ox) * size.w / WIDTH, (y - oy) * size.h / HEIGHT) * scale < 53
    })
    if (!overlap || scale >= maxZoom) shown.push({ id, x, y })
  }
  return shown.map(p => p.id)
}
