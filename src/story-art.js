// walk.webp 每列五幅，依序由左至右。其餘圖示沿用首頁插畫。
export const storyIcons = [
  'tea-bear', 'lanterns', 'lantern', 'tea', 'taro',
  'boat', 'bridge', 'mountain', 'cherry', 'falls',
  'house', 'market', 'museum', 'painting', 'book',
  'train', 'wheel', 'panda', 'cat', 'pavilion',
  'scope', 'compass', 'lighthouse', 'pond', 'trail',
]

// 每站依景點資料中的 stops 順序配圖，保留原有路線與名稱。
export const walkIcons = {
  jiufen: ['taro', 'lantern', 'tea'],
  tamsui: ['trail', 'tamsui', 'boat'],
  beitou: ['cherry', 'book', 'beitou'],
  maokong: ['maokong', 'mountain', 'tea'],
  'taipei-101': ['house', 'taipei-101', 'market'],
  'memorial-hall': ['cherry', 'painting', 'memorial-hall'],
  wulai: ['market', 'train', 'falls'],
  shifen: ['train', 'sky-lantern', 'bridge'],
  xiangshan: ['cherry', 'mountain', 'binoculars'],
  'four-four': ['camera', 'house', 'book'],
  'palace-museum': ['museum', 'painting', 'backpack'],
  'shilin-night-market': ['market', 'street/chicken', 'lanterns'],
  'taipei-zoo': ['map', 'trail', 'panda'],
  huashan: ['house', 'painting', 'cherry'],
  'songshan-cultural-park': ['pond', 'house', 'cherry'],
  'red-house': ['camera', 'house', 'painting'],
  'longshan-temple': ['pavilion', 'lanterns', 'camera'],
  'dadaocheng-wharf': ['boat', 'market', 'trail'],
  'dihua-street': ['market', 'house', 'backpack'],
  'raohe-night-market': ['lanterns', 'street/pepper', 'market'],
  'ningxia-night-market': ['lanterns', 'market', 'pudding'],
  yangmingshan: ['map', 'book', 'mountain'],
  'daan-park': ['metro', 'trail', 'pond'],
  miramar: ['backpack', 'wheel', 'camera'],
  'thermal-valley': ['map', 'trail', 'beitou'],
  'yongkang-street': ['map', 'market', 'house'],
  tfam: ['cherry', 'painting', 'camera'],
  'childrens-park': ['map', 'family', 'wheel'],
  'taiwan-museum': ['camera', 'museum', 'book'],
  'botanical-garden': ['map', 'trail', 'pond'],
  bopiliao: ['compass', 'house', 'painting'],
  'dahu-park': ['trail', 'bridge', 'pavilion'],
  'tamsui-old-street': ['market', 'house', 'boat'],
  'fort-san-domingo': ['compass', 'house', 'camera'],
  yehliu: ['map', 'trail', 'camera'],
  'gold-museum': ['mountain', 'house', 'museum'],
  houtong: ['train', 'cat', 'trail'],
  'shifen-falls': ['map', 'trail', 'falls'],
  pingxi: ['train', 'sky-lantern', 'bridge'],
  shenkeng: ['golden-tree', 'house', 'market'],
  sanxia: ['map', 'house', 'market'],
  'yingge-street': ['house', 'market', 'tea'],
  'lin-garden': ['cherry', 'pavilion', 'camera'],
  'metropolitan-park': ['trail', 'family', 'golden-tree'],
  bitan: ['trail', 'bridge', 'boat'],
  shiding: ['market', 'lantern', 'house'],
  laomei: ['house', 'trail', 'camera'],
  bitou: ['map', 'mountain', 'binoculars'],
  bali: ['trail', 'boat', 'golden-tree'],
  fugui: ['cherry', 'trail', 'lighthouse'],
  'wulai-street': ['house', 'market', 'bridge'],
  juming: ['map', 'camera', 'painting'],
  shihsanhang: ['compass', 'book', 'camera'],
  'ceramics-museum': ['museum', 'tea', 'painting'],
  'customs-wharf': ['boat', 'house', 'binoculars'],
  sanzhi: ['map', 'book', 'cherry'],
  'astronomy-museum': ['book', 'passport/stars', 'scope'],
  moca: ['house', 'camera', 'painting'],
  ntcart: ['cherry', 'camera', 'painting'],
  'ntpc-library': ['camera', 'map', 'book'],
}

const titleIcons = {
  老街與商圈: 'lanterns', 自然景觀: 'mountain', 城市地標: 'compass',
  親子遊樂: 'wheel', 歷史與藝文: 'painting',
  'taipei-zoo': 'panda', houtong: 'cat', 'astronomy-museum': 'scope',
  miramar: 'wheel', 'metropolitan-park': 'cherry', 'ntpc-library': 'book',
  fugui: 'lighthouse', tamsui: 'boat', bali: 'boat', 'customs-wharf': 'boat',
  'dadaocheng-wharf': 'boat', 'tamsui-old-street': 'boat', bitan: 'bridge',
  'dahu-park': 'pond', 'daan-park': 'cherry', 'botanical-garden': 'pond',
  'lin-garden': 'pavilion', 'longshan-temple': 'lanterns', 'red-house': 'house',
  'gold-museum': 'museum', 'palace-museum': 'museum', 'taiwan-museum': 'museum',
  maokong: 'tea', 'yingge-street': 'tea', 'ceramics-museum': 'tea',
  'shifen-falls': 'falls', wulai: 'falls', beitou: 'beitou', 'thermal-valley': 'beitou',
  shifen: 'train', pingxi: 'train', 'shilin-night-market': 'market',
}

export function storyArt(place) {
  const stops = walkIcons[place.id] || ['map', 'camera', 'compass']
  const title = titleIcons[place.id] || titleIcons[place.type] || 'cherry'
  const bear = ['jiufen', 'maokong', 'yingge-street'].includes(place.id) ? 'tea-bear'
    : stops.includes('boat') ? 'passport/captain'
    : place.type === '親子遊樂' ? 'passport/cheer'
    : place.type === '自然景觀' ? 'journey/man-sun' : 'journey/man-sunset'
  return { stops, title, bear }
}
