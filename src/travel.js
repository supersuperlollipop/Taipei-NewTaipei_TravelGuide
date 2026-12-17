export const themes = [
  { name: '情侶約會', art: 'couple' },
  { name: '親子出遊', art: 'family' },
  { name: '自然踏青', art: 'golden-tree' },
  { name: '美食探索', art: 'pudding' },
  { name: '雨天備案', art: 'umbrella' },
  { name: '免費散步', art: 'camera' },
]

const taipei = 'https://www.travel.taipei/zh-tw/attraction/details/'
const newTaipei = 'https://newtaipei.travel/zh-tw/attractions/detail/'

// 座標依照 1536 × 1024 插畫，以透明圖的底邊中央為基準。
export const places = [
  {
    id: 'jiufen', name: '九份老街', area: '新北市・瑞芳區', position: [1290, 461, 252],
    view: 'jiufen-view', station: '臺鐵瑞芳站', keywords: '芋圓 紅燈籠 山城 茶樓 夕陽',
    themes: ['情侶約會', '美食探索', '免費散步'],
    intro: '從基山街鑽進巷子，沿著豎崎路的石階慢慢往上走。找一間看得見海的茶樓，等紅燈籠一盞盞亮起來。',
    stops: ['基山街', '豎崎路', '山城茶樓'], source: newTaipei + '109990',
    food: { name: '九份芋圓', note: '爬完石階，來一碗混著芋圓和地瓜圓的甜湯。喜歡鹹食的話，沿街也找得到草仔粿。' },
  },
  {
    id: 'tamsui', name: '淡水漁人碼頭', area: '新北市・淡水區', position: [280, 370, 277],
    view: 'tamsui-view', station: '捷運淡水站、輕軌淡水漁人碼頭站', keywords: '情人橋 夕陽 港口 河岸 阿給 魚酥',
    themes: ['情侶約會', '親子出遊', '免費散步', '美食探索'],
    intro: '沿著木棧道吹海風，抬頭看看像白帆一樣的情人橋。傍晚走上橋，剛好可以把港口和夕陽一起收進相機。',
    stops: ['淡水老街', '漁人碼頭木棧道', '情人橋'], source: newTaipei + '109659',
    food: { name: '淡水阿給', note: '在淡水老街先吃一份淋上甜辣醬的阿給，再帶一包酥脆的魚酥到河邊。', source: 'https://newtaipei.travel/zh-tw/diary/detail/3727' },
  },
  {
    id: 'beitou', name: '北投溫泉', area: '臺北市・北投區', position: [673, 274, 211],
    view: 'beitou-view', station: '捷運新北投站', keywords: '溫泉博物館 地熱谷 泡湯 公園 圖書館',
    themes: ['親子出遊', '雨天備案', '自然踏青', '情侶約會'],
    intro: '沿北投溪走進溫泉鄉，在木造圖書館和溫泉博物館之間散步。天氣晴朗時，再沿著溪谷去看地熱谷的霧氣。',
    stops: ['北投公園', '北投溫泉博物館', '地熱谷'], source: taipei + '836',
  },
  {
    id: 'maokong', name: '貓空纜車', area: '臺北市・文山區', position: [918, 748, 238],
    view: 'maokong-view', station: '捷運動物園站、貓空站', keywords: '茶園 鐵觀音 茶館 木柵',
    themes: ['情侶約會', '自然踏青', '親子出遊', '美食探索'],
    intro: '坐進纜車，看城市慢慢退到山稜後面。從貓空站出發，走過茶園，再挑間茶館坐下來看山。',
    stops: ['纜車動物園站', '貓空站', '貓空茶園'], source: taipei + '984',
    food: { name: '貓空茶點', note: '在山腰茶館選壺茶，配一小盤茶點。想慢慢看山景，留一個下午給茶席。' },
  },
  {
    id: 'taipei-101', name: '臺北 101', area: '臺北市・信義區', position: [719, 512, 228],
    station: '捷運台北101／世貿站', keywords: '台北市 信義商圈 觀景台 四四南村 夜景',
    themes: ['情侶約會', '雨天備案', '親子出遊'],
    intro: '先從四四南村的低矮屋頂間找出 101 的身影，再沿著信義商圈走到塔下。想換個角度，就上觀景台俯瞰臺北盆地。',
    stops: ['四四南村', '臺北 101', '信義商圈'], source: taipei + '217',
  },
  {
    id: 'memorial-hall', name: '中正紀念堂', area: '臺北市・中正區', position: [412, 654, 262],
    station: '捷運中正紀念堂站', keywords: '自由廣場 兩廳院 庭園 展覽',
    themes: ['親子出遊', '免費散步', '雨天備案'],
    intro: '從自由廣場的牌樓望向藍瓦白牆，沿著廊道散步。遇上雨天，可以把時間留給館內展覽。',
    stops: ['自由廣場', '兩廳院外廊', '中正紀念堂'], source: taipei + '741',
  },
  {
    id: 'wulai', name: '烏來瀑布', area: '新北市・烏來區', position: [583, 920, 244],
    station: '捷運新店站、烏來台車瀑布站', keywords: '台車 溫泉 山林 竹筒飯',
    themes: ['自然踏青', '親子出遊', '美食探索'],
    intro: '從烏來老街走向台車站，沿著南勢溪進入山谷。在瀑布旁停一會兒，聽水聲從對面山壁傳過來。',
    stops: ['烏來老街', '烏來台車', '觀瀑平台'], source: newTaipei + '402224',
    food: { name: '烏來竹筒飯', note: '在老街找找帶著竹香的糯米飯，搭配一盤山野菜，替山林散步補充體力。', source: 'https://newtaipei.travel/zh-tw/shop/detail/206301' },
  },
  {
    id: 'shifen', name: '十分老街', area: '新北市・平溪區', position: [1174, 618, 219],
    station: '臺鐵十分站', keywords: '天燈 鐵道 火車 靜安吊橋',
    themes: ['情侶約會', '免費散步', '親子出遊'],
    intro: '老街的店面緊挨著平溪線鐵道。從車站往靜安吊橋散步，在安全的觀景處等一班火車經過。',
    stops: ['十分車站', '十分老街', '靜安吊橋'], source: newTaipei + '110037',
  },
]

export const stories = [
  { id: 'jiufen', title: '九份山城，等燈亮起', time: '午後到入夜' },
  { id: 'tamsui', title: '沿著淡水河追夕陽', time: '傍晚半日' },
  { id: 'beitou', title: '走進北投的溫泉霧裡', time: '悠閒半日' },
  { id: 'maokong', title: '搭纜車去貓空喝茶', time: '午後半日' },
]

export const byId = Object.fromEntries(places.map(place => [place.id, place]))

export function matches(place, query) {
  const normalize = text => text.toLowerCase().replaceAll('台', '臺').replace(/\s+/g, '')
  const fields = [place.name, place.area, place.station, place.keywords, place.food?.name, ...place.themes, ...place.stops]
  return normalize(fields.join(' ')).includes(normalize(query))
}
