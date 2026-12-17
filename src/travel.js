import { nearbyByPlace } from './nearby.js'

export const themes = [
  { name: '情侶約會', art: 'couple' },
  { name: '親子出遊', art: 'family' },
  { name: '自然踏青', art: 'golden-tree' },
  { name: '美食探索', art: 'pudding' },
  { name: '雨天備案', art: 'umbrella' },
  { name: '免費散步', art: 'camera' },
]

const newTaipei = 'https://newtaipei.travel/zh-tw/attractions/detail/'
export const reviewedOn = '2026-12-17'

// 座標依照 1536 × 1024 插畫，以透明圖的底邊中央為基準。
export const places = [
  {
    id: 'jiufen', name: '九份老街', area: '新北市・瑞芳區', position: [1290, 461, 252],
    view: 'jiufen-view', station: '臺鐵瑞芳站轉公車至九份老街', keywords: '紅燈籠 山城 茶樓 夕陽',
    themes: ['情侶約會', '美食探索', '免費散步'], type: '老街與商圈', duration: '2–3 小時',
    intro: '從基山街鑽進巷子，沿著豎崎路的石階慢慢往上走。找一間看得見海的茶樓，等紅燈籠一盞盞亮起來。',
    stops: ['基山街', '豎崎路', '山城茶樓'], source: newTaipei + '109990',
    address: '新北市瑞芳區基山街',
    hours: '老街可自由走訪，店家各自營業。',
    fee: '逛老街免費，茶樓與餐飲另計。',
    tip: '石階多且雨天易滑。想拍紅燈籠，可將豎崎路留到傍晚。',
  },
  {
    id: 'tamsui', name: '淡水漁人碼頭', area: '新北市・淡水區', position: [280, 370, 277],
    view: 'tamsui-view', station: '淡海輕軌淡水漁人碼頭站', keywords: '情人橋 夕陽 港口 河岸 淡水站 魚酥',
    themes: ['情侶約會', '親子出遊', '免費散步', '美食探索'], type: '自然景觀', duration: '1–2 小時',
    intro: '沿著木棧道吹海風，抬頭看看像白帆一樣的情人橋。傍晚走上橋，剛好可以把港口和夕陽一起收進相機。',
    stops: ['淡水老街', '漁人碼頭木棧道', '情人橋'], source: newTaipei + '109659',
    address: '新北市淡水區觀海路199號',
    hours: '港區全天開放，商家與遊船另有營業及班次時間。',
    fee: '港區散步免費，遊船、情人塔與餐飲另計。',
    tip: '想從淡水老街延伸到碼頭，可另外安排公車、輕軌或渡船銜接。',
  },
  {
    id: 'beitou', name: '北投溫泉', area: '臺北市・北投區', position: [673, 274, 211],
    view: 'beitou-view', station: '捷運新北投站', keywords: '溫泉博物館 地熱谷 泡湯 公園 圖書館',
    themes: ['親子出遊', '雨天備案', '自然踏青', '情侶約會', '免費散步'], type: '自然景觀', duration: '2–3 小時',
    intro: '從新北投站沿北投溪走進溫泉鄉，先在北投公園散步，再到木造圖書館和地熱谷，看看蒸氣如何從溫泉水面升起。',
    stops: ['北投公園', '北投圖書館', '地熱谷'],
    source: 'https://btdo.gov.taipei/News_Content.aspx?n=B154724D802DC488&s=83422AB5F005D50D',
    notice: '北投溫泉博物館自 2026/11/9 閉館整修，預計至 2027/10。這條路線可改走北投圖書館與地熱谷。',
    extraSource: ['北投溫泉博物館閉館公告', 'https://hotspringmuseum.taipei/content.aspx?id=605'],
    address: '臺北市北投區中山路一帶',
    hours: '地熱谷通常週二至週日開放。圖書館與泡湯設施各有時段。',
    fee: '北投公園與地熱谷免費，泡湯另計。',
    tip: '地熱谷是觀景區，請留在護欄外。',
  },
  {
    id: 'maokong', name: '貓空纜車', area: '臺北市・文山區', position: [918, 748, 238],
    view: 'maokong-view', station: '捷運動物園站轉乘貓空纜車', keywords: '茶園 鐵觀音 茶館 木柵 貓空站',
    themes: ['情侶約會', '自然踏青', '親子出遊', '美食探索'], type: '自然景觀', duration: '2–3 小時',
    intro: '坐進纜車，看城市慢慢退到山稜後面。從貓空站出發，走過茶園，再挑間茶館坐下來看山。',
    stops: ['纜車動物園站', '貓空站', '貓空茶園'],
    source: 'https://www.gondola.taipei/cp.aspx?n=BFE4B2ABA0D9FB61',
    extraSource: ['貓空纜車票價', 'https://www.gondola.taipei/cp.aspx?n=E6E0CD5467B035F9'],
    address: '臺北市文山區新光路二段・纜車動物園站',
    hours: '搭乘時段依平假日、維修及天候調整，出發前查看營運公告。',
    fee: '纜車依搭乘站數計費。',
    tip: '雷雨或強風可能暫停營運，返程也要留意末班車。',
  },
  {
    id: 'taipei-101', name: '臺北 101', area: '臺北市・信義區', position: [719, 512, 228],
    station: '捷運台北101／世貿站', keywords: '台北市 信義商圈 觀景台 四四南村 夜景',
    themes: ['情侶約會', '雨天備案', '親子出遊'], type: '城市地標', duration: '1–2 小時',
    intro: '先從四四南村的低矮屋頂間找出 101 的身影，再沿著信義商圈走到塔下。想換個角度，就上觀景台俯瞰臺北盆地。',
    stops: ['四四南村', '臺北 101', '信義商圈'],
    source: 'https://www.taipei-101.com.tw/tw/observatory',
    address: '臺北市信義區信義路五段7號',
    hours: '觀景台與購物中心分別營業，觀景台另設最後入場時間。',
    fee: '觀景台需購票，票種與活動以官網為準。',
    tip: '能見度會影響登高視野，買票前可先查看天氣。',
  },
  {
    id: 'memorial-hall', name: '中正紀念堂', area: '臺北市・中正區', position: [412, 654, 262],
    station: '捷運中正紀念堂站', keywords: '自由廣場 兩廳院 庭園 展覽',
    themes: ['親子出遊', '免費散步', '雨天備案'], type: '歷史與藝文', duration: '1–2 小時',
    intro: '從自由廣場的牌樓望向藍瓦白牆，沿著廊道散步。遇上雨天，可以把時間留給館內展覽。',
    stops: ['自由廣場', '兩廳院外廊', '中正紀念堂'],
    source: 'https://nchdb.boch.gov.tw/assets/overview/monument/20071109000001',
    address: '臺北市中正區中山南路21號',
    hours: '紀念堂通常 09:00–18:00 開放，例行保養及特定節日可能休館。',
    fee: '園區散步免費。展覽與演出如有收費，依主辦單位資訊。',
    tip: '可從自由廣場走到南門市場，將展覽、散步與午餐排在同一站。',
  },
  {
    id: 'wulai', name: '烏來瀑布', area: '新北市・烏來區', position: [583, 920, 244],
    station: '捷運新店站轉公車，至烏來老街後可搭台車', keywords: '臺車 台車 溫泉 山林 瀑布',
    themes: ['自然踏青', '親子出遊', '美食探索', '免費散步'], type: '自然景觀', duration: '2–3 小時',
    intro: '從烏來老街走向台車站，沿著南勢溪進入山谷。在瀑布旁停一會兒，聽水聲從對面山壁傳過來。',
    stops: ['烏來老街', '烏來台車', '觀瀑平台'], source: newTaipei + '402224',
    extraSource: ['烏來台車營運及票價', 'https://recreation.forest.gov.tw/Forestry/FR?typ_id=0200041'],
    address: '新北市烏來區瀑布路16號',
    hours: '瀑布為戶外景觀，台車與周邊設施另有營運時段。',
    fee: '觀瀑免費，烏來台車另購票。',
    tip: '山區雨勢可能影響設施與步行路線，出發前查看台車和景點公告。',
  },
  {
    id: 'shifen', name: '十分老街', area: '新北市・平溪區', position: [1174, 618, 219],
    station: '臺鐵平溪線十分站', keywords: '天燈 鐵道 火車 靜安吊橋',
    themes: ['情侶約會', '免費散步', '親子出遊', '美食探索'], type: '老街與商圈', duration: '1–2 小時',
    intro: '老街的店面緊挨著平溪線鐵道。從車站往靜安吊橋散步，在安全的觀景處等一班火車經過。',
    stops: ['十分車站', '十分老街', '靜安吊橋'], source: newTaipei + '110037',
    address: '新北市平溪區十分街',
    hours: '老街開放，店家各自營業。返程前先查臺鐵班次。',
    fee: '逛老街免費，天燈與交通另計。',
    tip: '鐵道仍在營運，請依現場標示留在安全區域。',
  },
]

export const stories = [
  { id: 'jiufen', title: '九份山城，等燈亮起', time: '午後到入夜' },
  { id: 'tamsui', title: '沿著淡水河追夕陽', time: '傍晚半日' },
  { id: 'beitou', title: '走進北投的溫泉霧裡', time: '悠閒半日' },
  { id: 'maokong', title: '搭纜車去貓空喝茶', time: '午後半日' },
]

export const byId = Object.fromEntries(places.map(place => [place.id, place]))

const normalize = text => text.toLowerCase().replaceAll('台', '臺').replace(/[\s／/・，、-]+/g, '')

export function matchesSearch(fields, query) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean)
  const index = fields.map(field => normalize(field || ''))
  return terms.every(term => index.some(value => value.includes(term)))
}

export function matches(place, query) {
  const nearby = nearbyByPlace[place.id]
  return matchesSearch([place.name, place.area, place.station, place.keywords, place.type,
    nearby?.area, ...(nearby?.options.map(food => food.name) ?? []), ...place.themes, ...place.stops], query)
}
