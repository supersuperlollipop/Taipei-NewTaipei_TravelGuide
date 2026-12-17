import { taipeiFood } from './taipei-food.js'

// 既有地標配對依 food-market.webp 由左至右、由上至下排列。
const originalFoods = [
  {
    id: 'xiaolongbao', placeId: 'taipei-101', name: '信義小籠包', type: '鹹食小吃',
    location: '臺北 101 購物中心 B1・鼎泰豐 101 店',
    intro: '薄皮裡包著鮮肉與湯汁，一籠熱騰騰上桌。逛完信義商圈，可以在同一棟大樓坐下來吃一餐。',
    order: '招牌鮮肉小籠包，可搭薑絲與醋。',
    tip: '先放在湯匙上咬一小口散熱。用餐前可確認門市營業與候位資訊。',
    source: 'https://www.dintaifung.com.tw/store.php', sourceName: '鼎泰豐門市資訊',
  },
  {
    id: 'huzhou-zongzi', placeId: 'memorial-hall', name: '南門市場湖州粽', type: '鹹食小吃',
    location: '南門市場一樓熟食區・捷運中正紀念堂站旁',
    intro: '湖州粽常包成細長的形狀，剝開粽葉就能聞到糯米的香氣。南門市場有多家傳統熟食攤，可以順道認識不同口味。',
    order: '鮮肉粽適合想吃鹹味的人，想吃甜的可找豆沙粽。',
    tip: '先問店家能否即食，或是否需要帶回加熱。',
    source: 'https://www.travel.taipei/zh-tw/attraction/details/1595', sourceName: '臺北旅遊網・南門市場',
  },
  {
    id: 'beitou-black-tea', placeId: 'beitou', name: '北投紅茶冰', type: '茶飲',
    location: '北投市場周邊・高記茶莊',
    intro: '北投市場一帶的老茶攤賣紅茶冰，也是泡湯前後順路買飲料的地方。',
    order: '想喝到單純茶香，可以點紅茶冰。',
    tip: '若從新北投溫泉區出發，記得另外留步行時間。出發前先確認門市和營業時段。',
    source: 'https://www.tcma.gov.taipei/News_Content.aspx?n=09B0030E2D0B1834&s=AA1C5B786C23AA15&sms=828EAAF65F1CBAE6',
    sourceName: '臺北市市場處・高記茶莊',
  },
  {
    id: 'maokong-tea', placeId: 'maokong', name: '貓空鐵觀音與茶點', type: '茶飲',
    location: '纜車貓空站周邊茶坊',
    intro: '在山坡上的茶坊泡一壺木柵鐵觀音，配著小點心慢慢喝。選靠窗的位置，還能看到茶園或遠處的山景。',
    order: '一壺鐵觀音，配茶香饅頭或店家的茶點。',
    tip: '各茶坊的座位、低消和營業時間不同，選定店家後再確認。',
    source: 'https://maokong.travel.taipei/zh-tw/taste', sourceName: '走靜貓空・三貓必吃',
  },
  {
    id: 'jiufen-taro-balls', placeId: 'jiufen', name: '九份芋圓', type: '甜品',
    location: '九份老街・基山街與豎崎路一帶',
    intro: '走完山城石階，吃一碗有嚼勁的芋圓甜湯。常見搭配有地瓜圓，冷天可找熱甜湯，想清爽一點也可找冰品。',
    order: '芋圓、地瓜圓綜合甜湯。',
    tip: '老街巷道窄、人多時可先找座位再吃。',
    source: 'https://newtaipei.travel/zh-tw/tour/32', sourceName: '新北市觀光旅遊網・九份老街遊',
  },
  {
    id: 'tamsui-agei', placeId: 'tamsui', name: '淡水阿給', type: '鹹食小吃',
    location: '淡水老街與真理街一帶',
    intro: '把粉絲裝入油豆腐，再用魚漿封口，蒸好後淋上醬汁。適合在老街先吃，再往漁人碼頭走。',
    order: '一份阿給，喜歡湯品可搭魚丸湯。',
    tip: '阿給與魚漿有關，有大豆或魚類飲食限制時，請先向店家確認。',
    source: 'https://newtaipei.travel/zh-tw/shop/cuisines', sourceName: '新北市觀光旅遊網・特色美食',
  },
  {
    id: 'wulai-bamboo-rice', placeId: 'wulai', name: '烏來竹筒飯', type: '鹹食小吃',
    location: '烏來老街的原住民族風味餐館',
    intro: '糯米放在竹筒裡炊煮，打開時有淡淡的竹香。可以在老街用餐，再接著走向台車站和瀑布。',
    order: '竹筒飯配當天供應的山野菜。',
    tip: '有些款式會加肉或其他配料，選定前可詢問店家。',
    source: 'https://newtaipei.travel/zh-tw/shop/cuisines', sourceName: '新北市觀光旅遊網・烏來風味餐',
  },
  {
    id: 'shifen-stuffed-wing', placeId: 'shifen', name: '十分雞翅包飯', type: '鹹食小吃',
    location: '十分老街・十分街一帶',
    intro: '將炒飯填進雞翅再烤，邊緣帶著焦香，咬開就能吃到裡面的飯。逛老街時很適合買來分著吃。',
    order: '燒烤雞翅包飯，依店家供應選原味或辣味。',
    tip: '現烤內餡可能燙口。停在安全處品嚐，保持鐵道通行空間。',
    source: 'https://newtaipei.travel/zh-tw/diary/detail/4063', sourceName: '新北市觀光旅遊網・十分美食',
  },
].map((food, artIndex) => ({ ...food, artSheet: 'food-market', artIndex }))

export const foods = [...originalFoods, ...taipeiFood]

export const foodById = Object.fromEntries(foods.map(food => [food.id, food]))
export const foodByPlace = Object.fromEntries(originalFoods.map(food => [food.placeId, food]))
