import { shopAccess } from './shop-access.js'
import { taipeiFood } from './taipei-food.js'
import { landmarkFood, moreFood } from './food-shops.js'

// 一道料理可對應多個門市。必吃清單順序與排行榜分開維護。
export const mustDishes = [
  '小籠包', '滷肉飯', '牛肉麵', '芋圓', '豆漿燒餅', '阿給',
  '蚵仔煎', '雞肉飯', '胡椒餅', '刈包', '麵線', '臭豆腐',
  '草仔粿', '芒果冰', '肉圓', '筒仔米糕', '切仔麵', '生炒鴨肉羹',
  '蔥抓餅', '金牛角', '竹筒飯', '雞翅包飯', '燒麻糬', '鳳凰酥',
]

const editorsPicks = [
  ['xiaolongbao', '第一次到信義區，從地標樓下的一籠小籠包開始，薄皮、湯汁和薑醋一次嚐齊。'],
  ['jiufen-taro-balls', '走完九份石階，在山城捧一碗芋圓，冷熱都能吃到地瓜和芋頭的不同口感。'],
  ['jin-da', '從早上就能吃到三重的滷肉飯，小碗搭滷豆腐，還留得下胃口繼續逛。'],
  ['yong-kang-beef-noodles', '永康街的午餐首選，紅燒湯頭配大塊牛肉，吃完還能順路找芒果冰。'],
  ['tamsui-agei', '油豆腐裡藏著冬粉和魚漿，這個組合值得在淡水河邊散步時特地停一站。'],
  ['fu-hang-soy-milk', '早起逛華山市場，厚餅的酥邊和鹹豆漿的柔嫩正好能搭成一份早餐。'],
  ['gao-squid', '板橋市場裡的鹹甜小吃，滑溜的魷魚羹配焦脆蘿蔔糕，兩種口感一起試。'],
  ['yuanhuan-oyster-omelette', '夜遊寧夏從蚵仔煎開始，一盤就能嚐到鮮蚵、蛋香和甜辣醬。'],
  ['jinbaoli-duck', '在金山廟口分一盤鴨肉，特別適合結伴逛老街、想一起點菜的人。'],
  ['shin-yeh-zhongxiao', '想坐下來慢慢吃一桌臺菜，從菜脯蛋到煎豬肝，可以跟旅伴分著嚐。'],
]
const rankings = new Map(editorsPicks.map(([id, reason], i) => [id, { rank: i + 1, reason }]))

export const foods = [...landmarkFood, ...taipeiFood, ...moreFood].map(food => ({
  ...food, ...shopAccess(food), ...rankings.get(food.id),
}))
export const foodById = Object.fromEntries(foods.map(food => [food.id, food]))
export const foodByPlace = Object.fromEntries(landmarkFood.map(food => [food.placeId, foodById[food.id]]))
