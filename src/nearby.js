import { foodByPlace } from './food.js'

// 依地標的實際遊程選點。手繪地圖上的座標不用來估算距離。
const routes = {
  jiufen: {
    area: '九份老街・基山街與豎崎路一帶',
    searchArea: '九份老街',
    snacks: ['草仔粿', '紅糟肉圓', '福州魚丸', '芋粿', '豆干包', '花生捲冰淇淋', '臭豆腐', '蜂巢糕'],
    sources: [
      ['新北市觀光旅遊網・九份小吃', 'https://newtaipei.travel/zh-tw/tour/692'],
      ['新北市觀光旅遊網・九份老街遊', 'https://newtaipei.travel/zh-tw/tour/32'],
      ['九份老街小吃', 'https://jiufenoldstreet.com/zh/food'],
      ['九份老街名產', 'https://jiufenoldstreet.com/zh/souvenirs'],
    ],
    next: {
      id: 'shengping-theater', name: '昇平戲院', address: '新北市瑞芳區輕便路137號',
      directions: '從基山街沿豎崎路走，往輕便路口的老戲院。',
      intro: '沿著紅燈籠走到老戲院，看看復古售票口、電影海報和舊式放映機。',
      source: 'https://newtaipei.travel/zh-tw/attractions/detail/110024',
    },
  },
  tamsui: {
    area: '淡水老街・中正路與真理街一帶',
    searchArea: '淡水老街',
    note: '小吃集中在淡水老街。從漁人碼頭可搭公車到老街，再沿中正路散步。',
    snacks: ['魚丸湯', '魚酥', '鐵蛋', '古早味蛋糕', '炸蝦捲', '鮮肉包', '酸梅湯', '米粉湯'],
    sources: [
      ['新北市觀光旅遊網・淡水老街', 'https://newtaipei.travel/zh-tw/regional/sightseeing/18'],
      ['淡水老街特色美食', 'https://newtaipei.travel/ja/attractions/detail/111631'],
      ['淡水小吃與酸梅湯', 'https://newtaipei.travel/zh-tw/promotion/detail/1936'],
      ['新北市觀光旅遊局・淡水商圈店家', 'https://newtaipei.travel/file/3935/#page=5'],
    ],
    next: {
      id: 'fort-san-domingo', name: '淡水紅毛城', address: '新北市淡水區中正路28巷1號',
      directions: '從淡水老街朝真理街方向走，沿指標前往紅毛城園區。',
      intro: '逛完老街後，看一看紅磚古蹟，走到廣場還能遠眺淡水河和觀音山。',
      source: 'https://newtaipei.travel/zh-tw/Attractions/Detail/109672',
    },
  },
  beitou: {
    area: '北投中繼市場・磺港路一帶',
    searchArea: '北投中繼市場',
    note: '從新北投溫泉區到市場要另留步行時間。市場目前在磺港路33號。',
    snacks: ['滷肉飯', '肉羹', '鼎邊銼', '雞卷', '水餃', '米粉湯', '米糕', '紅燒蹄膀'],
    sources: [
      ['北投區公所・市場小吃', 'https://btdo.gov.taipei/News_Content.aspx?n=019CB684FF7F4C60&s=3BFC49C5985D665A&sms=A3A10DC0D85ABDBB'],
      ['臺北市政府・北投市場特色', 'https://www.gov.taipei/News_Content.aspx?n=9F394A83D9DF4A19&s=E13FA8E78699FC90'],
      ['臺北市市場處・矮仔財滷肉飯', 'https://www.tcma.gov.taipei/News_Content.aspx?n=09B0030E2D0B1834&s=8FB94A51253CD545&sms=828EAAF65F1CBAE6'],
      ['臺北市市場處・中繼市場位置', 'https://www.tcma.gov.taipei/News_Content.aspx?n=1A4C7120ABFD0F9F&s=0D2E39A27F365146&sms=26C5BF03E7963F4E'],
    ],
    next: {
      id: 'beitou-library', name: '北投圖書館', address: '臺北市北投區光明路251號',
      directions: '從市場往新北投站，再沿北投公園步道走到圖書館。',
      intro: '走進北投公園，在木造圖書館旁看池塘。館內開放時也可以進去翻翻書。',
      source: 'https://www.travel.taipei/zh-tw/fun/tour/details/940',
    },
  },
  maokong: {
    area: '纜車貓空站・山上茶坊與指南路一帶',
    searchArea: '貓空',
    note: '以纜車終點的貓空站為起點，部分茶坊與茶餐廳分布在指南路沿線。',
    snacks: ['茶葉蛋', '鐵觀音冰淇淋', '鐵觀音小饅頭', '茶油麵線', '茶香肉桂捲', '草仔粿', '茶香菜飯', '茶燻雞'],
    sources: [
      ['走靜貓空・三貓必吃', 'https://maokong.travel.taipei/zh-tw/taste'],
      ['走靜貓空・茶點與茶料理', 'https://maokong.travel.taipei/zh-tw/tour'],
    ],
    next: {
      id: 'zhangshu-trail', name: '貓空樟樹步道', address: '臺北市文山區指南路三段38巷',
      directions: '從纜車貓空站沿指南路步行，依樟樹步道入口指標前進。',
      intro: '沿著平緩的小徑散步，看看茶山風景、明鏡池和留下來的農村設施。',
      source: 'https://maokong.travel.taipei/zh-tw/visit',
    },
  },
  'taipei-101': {
    area: '臨江街觀光夜市・通化街至基隆路',
    searchArea: '臨江街觀光夜市',
    note: '小籠包在臺北 101 樓下，其餘小吃往臨江街夜市找，攤位多在傍晚後出攤。',
    snacks: ['刈包', '米粉湯', '生煎包', '麻辣臭豆腐', '冰火湯圓', '地瓜球', '烤香腸', '豬血糕'],
    sources: [
      ['臺北市政府・臨江街夜市', 'https://www.gov.taipei/News_Content.aspx?n=F0DDAF49B89E9413&s=9E12D7FAAC289462&sms=72544237BBE4C5F6'],
      ['臺北市市場處・臨江街小吃', 'https://www.tcma.gov.taipei/News_Content.aspx?n=EA47AA0952F73A19&s=7A7011DD9429A788&sms=9FF2682827ECF284'],
      ['臺北市政府・夜市小吃導覽', 'https://www-ws.gov.taipei/001/Upload/public/Attachment/010111633256.pdf#page=6'],
      ['續修臺北市志・通化街夜市', 'https://www-ws.gov.taipei/001/Upload/430/relfile/41653/7561488/2b3aef22-8f70-4781-92d1-7e29e1afde93.pdf#page=84'],
    ],
    next: {
      id: 'four-four-south-village', name: '四四南村', address: '臺北市信義區松勤街50號',
      directions: '往松勤街和莊敬路交會處走，信義國小旁就是眷村園區。',
      intro: '從信義商圈走進低矮的眷村老屋，逛逛中央廣場，也能從園區看見臺北 101。',
      source: 'https://travel.taipei/zh-tw/attraction/details/45',
    },
  },
  'memorial-hall': {
    area: '南門市場・羅斯福路一段8號',
    searchArea: '南門市場',
    note: '熟食多在一樓，想坐下吃麵可上二樓美食街。',
    snacks: ['港式蒸餃', '東坡肉', '上海鬆糕', '手工芝麻湯圓', '甜酒釀', '番茄牛肉刀削麵', '手工蛋餃', '千層饅頭'],
    sources: [
      ['臺北市市場處・南門市場美食', 'https://www.tcma.gov.taipei/News_Content.aspx?n=AC4FE820872E03E6&s=9DA4E3C407D01DC9&sms=72544237BBE4C5F6'],
      ['臺北市市場處・南門市場特色攤位', 'https://www.tcma.gov.taipei/News_Content.aspx?n=2C62B1A893F3E530&s=EA6F36A6D2EFDC6F&sms=F2408AF2AB129F44'],
      ['臺北市市場處・合興糕糰店', 'https://www.tcma.gov.taipei/News_Content.aspx?n=2C62B1A893F3E530&s=893D7185D96470E9&sms=F2408AF2AB129F44'],
    ],
    next: {
      id: 'rongjin-park', name: '榕錦時光生活園區', address: '臺北市大安區金華街167號',
      directions: '離開南門市場後，往金華街的日式老屋園區走。',
      intro: '看看舊官舍留下來的木造建築，在金華街的老屋和庭院之間散步。',
      source: 'https://www.rongjinchoice.com/pages/traffic',
    },
  },
  wulai: {
    area: '烏來老街・烏來街一帶',
    searchArea: '烏來老街',
    note: '小吃集中在老街。從瀑布回老街，可搭台車回烏來站，再沿指標下去。',
    snacks: ['月桃飯', '炭烤山豬肉', '山豬肉香腸', '溫泉蛋', '小米烤麻糬', '馬告滷豆腐', '馬告排骨湯', '炒山蘇'],
    sources: [
      ['新北市觀光旅遊網・烏來老街小吃', 'https://newtaipei.travel/zh-tw/tour/800'],
      ['新北市觀光旅遊網・泰雅風味餐', 'https://newtaipei.travel/zh-tw/shop/cuisines'],
    ],
    next: {
      id: 'wulai-atayal-museum', name: '烏來泰雅民族博物館', address: '新北市烏來區烏來街12號',
      directions: '博物館在烏來老街入口一帶，吃完沿烏來街走即可到達。',
      intro: '逛完老街，進館看看泰雅族的織布、生活器具和地方歷史展覽。',
      source: 'https://newtaipei.travel/zh-tw/attractions/detail/109669',
    },
  },
  shifen: {
    area: '十分老街・十分街與車站周邊',
    searchArea: '十分老街',
    snacks: ['花生捲冰淇淋', '炭烤黑豬肉香腸', '烤玉米', '芋圓', '古早味豆花', '雞蛋糕', '黑糖珍珠奶茶', '古早味便當'],
    sources: [
      ['新北市觀光旅遊網・十分雞翅包飯', 'https://newtaipei.travel/zh-tw/diary/detail/4063'],
      ['十分老街美食實訪', 'https://villa.com.tw/2026十分老街攻略/'],
      ['十分老街小吃實訪影片', 'https://www.youtube.com/watch?v=lWybOiAuzFY'],
      ['十分車站周邊小吃', 'https://food.timetables.tw/railway/7332/'],
    ],
    next: {
      id: 'shifen-waterfall', name: '十分瀑布公園', address: '新北市平溪區乾坑10號',
      directions: '離開十分老街後，依十分遊客中心和瀑布公園的步行指標前進。',
      intro: '從鐵道商店街走到基隆河谷，沿觀景步道從不同角度看瀑布。出發前留意最後入園時間。',
      source: 'https://newtaipei.travel/zh-tw/attractions/detail/109612',
    },
  },
}

export const nearbyByPlace = Object.fromEntries(Object.entries(routes).map(([placeId, route]) => {
  const primary = foodByPlace[placeId]
  const options = [
    { id: primary.id, name: primary.name },
    ...route.snacks.map(name => ({ name })),
  ]
  return [placeId, { ...route, options }]
}))

export const nextStops = Object.fromEntries(Object.entries(routes).map(([placeId, { next }]) => (
  [next.id, { ...next, placeId }]
)))
