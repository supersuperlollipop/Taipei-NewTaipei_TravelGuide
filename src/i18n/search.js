import { allStations } from '../metro-lines.js'
import { tripsAt } from '../metro-trips.js'
import { districts, names } from './places.js'

// 搜尋別名，不取代店家菜單和車站的原文。捷運與景點的對應沿用捷運頁，包含需轉乘的行程。
const localFood = {
  芋圓: ['taro balls', '芋団子', 'タロイモ団子', '타로볼', 'บัวลอยเผือก', 'ပိန်းဥလုံး'],
  阿給: ['a-gei', 'アーゲイ', '아게이', 'อาเก่ย', 'အာကေး'],
  紅茶冰: ['iced black tea', 'アイスティー', '아이스 홍차', 'ชาดำเย็น', 'လက်ဖက်ရည်ကြမ်းအေး'],
  鐵觀音: ['Tieguanyin tea', '鉄観音茶', '철관음차', 'ชาเถี่ยกวนอิน', 'ထျဲကွမ်ယင်လက်ဖက်ရည်'],
  小籠包: ['xiao long bao', 'soup dumplings', 'しょうろんぽう', '샤오롱바오', 'เสี่ยวหลงเปา', 'ရှောင်လုံပေါင်း'],
  湖州粽: ['Huzhou rice dumpling', '湖州ちまき', '후저우 쭝쯔', 'บ๊ะจ่างหูโจว', 'ဟူကျိုး ကောက်ညှင်းထုပ်'],
  竹筒飯: ['bamboo rice', '竹筒ご飯', '대통밥', 'ข้าวกระบอกไม้ไผ่', 'ဝါးကျည်တောက်ထမင်း'],
  雞翅包飯: ['rice-stuffed chicken wings', 'ご飯入り手羽先', '닭날개 볶음밥', 'ปีกไก่ยัดไส้ข้าว', 'ထမင်းသွပ်ကြက်တောင်ပံ'],
}
const stationNames = {
  動物園: names['taipei-zoo'], 木柵: ['Muzha'], 劍南路: ['Jiannan Road'], 大湖公園: names['dahu-park'],
  象山: ['Xiangshan', '샹산', 'เซี่ยงซาน', 'ရှန်းရှန်း'], '台北101/世貿': [...names['taipei-101'], 'Taipei 101/World Trade Center'],
  大安森林公園: names['daan-park'], 東門: ['Dongmen'], 中正紀念堂: names['memorial-hall'],
  台大醫院: ['NTU Hospital'], 台北車站: ['Taipei Main Station'], 中山: districts.中山區, 雙連: ['Shuanglian'],
  圓山: ['Yuanshan'], 劍潭: ['Jiantan'], 士林: districts.士林區, 北投: districts.北投區, 紅樹林: ['Hongshulin'],
  淡水: districts.淡水區, 新店: districts.新店區, 小南門: ['Xiaonanmen'], 西門: ['Ximen'], 北門: ['Beimen'],
  松山: districts.松山區, 忠孝新生: ['Zhongxiao Xinsheng'], 大橋頭: ['Daqiaotou'], 三重: districts.三重區,
  蘆洲: ['Luzhou'], 永寧: ['Yongning'], 亞東醫院: ['Far Eastern Hospital'], 府中: ['Fuzhong'], 板橋: districts.板橋區,
  龍山寺: ['Longshan Temple', 'Lungshan Temple'], 善導寺: ['Shandao Temple'], 忠孝敦化: ['Zhongxiao Dunhua'],
  國父紀念館: ['Sun Yat-Sen Memorial Hall'], 市政府: ['Taipei City Hall'], 三峽: districts.三峽區,
  臺北大學: ['National Taipei University'], 鶯歌車站: ['Yingge Station'], 陶瓷老街: ['Ceramics Old Street'],
  新北投: ['Xinbeitou', '新北投', '신베이터우', 'ซินเป่ยโถว', 'ရှင်းပေ့ထို'],
}
const metro = new Map()
for (const station of allStations) {
  for (const { id } of tripsAt(station)) {
    if (!id) continue
    if (!metro.has(id)) metro.set(id, new Set())
    const aliases = metro.get(id)
    aliases.add(station.code)
    aliases.add('MRT ' + station.code)
    for (const title of stationNames[station.name] || []) {
      // 不擴大既有中文行政區搜尋的範圍。
      if (/\p{Script=Han}/u.test(title)) continue
      const name = title.replace(/\n/g, ' ')
      aliases.add(name)
      if (/^[A-Z]/.test(name)) aliases.add('MRT ' + name + ' Station')
      if (/\p{Script=Hangul}/u.test(name)) aliases.add(name + '역')
      if (/\p{Script=Thai}/u.test(name)) aliases.add('สถานี' + name)
      if (/\p{Script=Myanmar}/u.test(name)) aliases.add(name + ' ဘူတာ')
    }
  }
}

export function stationAliases(place) {
  return metro.get(place.id) ?? []
}

export function searchAliases(place, food, nearby) {
  const district = place.area.split('・')[1]
  const snacks = food ? [food.dish, ...(nearby?.snacks ?? [])].flatMap(item => localFood[item] ?? []) : []
  return [...(districts[district] ?? []), ...stationAliases(place), ...snacks]
}
