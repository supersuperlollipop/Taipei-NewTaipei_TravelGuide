import { allStations, stationChinese } from '../metro-lines.js'
import { catalogs } from './catalog.js'
import { tripsAt } from '../metro-trips.js'
import { stationNames } from './stations.js'
import { bites } from './nearby-text.js'
import { streets } from './streets.js'
import { messages } from './messages.js'
import { exploreMessages } from './explore-messages.js'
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
const otherNames = {
  大安森林公園: names['daan-park'], '台北101/世貿': names['taipei-101'],
  龍山寺: ['Lungshan Temple'], 鶯歌車站: districts.鶯歌區, 動物園: names['taipei-zoo'],
}
const metro = new Map()
for (const station of allStations) {
  for (const { id } of tripsAt(station)) {
    if (!id) continue
    if (!metro.has(id)) metro.set(id, new Set())
    const aliases = metro.get(id)
    aliases.add(station.code)
    aliases.add('MRT ' + station.code)
    aliases.add(stationChinese(station.name))
    const labels = stationNames[station.name]
    if (labels) aliases.add(labels[1].endsWith('駅') ? labels[1] : labels[1] + '駅')
    for (const title of [...(labels ?? []), ...(otherNames[station.name] ?? [])]) {
      // 不擴大既有中文行政區搜尋的範圍。
      if (/\p{Script=Han}/u.test(title)) continue
      const name = title.replace(/\n/g, ' ')
      aliases.add(name)
      if (/^[A-Z]/.test(name)) aliases.add('MRT ' + name + (name.endsWith(' Station') ? '' : ' Station'))
      if (/\p{Script=Hangul}/u.test(name) && !name.endsWith('역')) aliases.add(name + '역')
      if (/\p{Script=Thai}/u.test(name)) aliases.add('สถานี' + name)
      if (/\p{Script=Myanmar}/u.test(name) && !name.endsWith('ဘူတာ')) aliases.add(name + ' ဘူတာ')
    }
  }
}

export function stationAliases(place) {
  return metro.get(place.id) ?? []
}

export function searchAliases(place, food, nearby) {
  const areas = Object.values(catalogs).map(locale => locale.area(place))
  const snacks = food ? [food.dish, ...(nearby?.snacks ?? [])].flatMap(item => localFood[item] ?? []) : []
  const options = nearby?.options.flatMap(item => bites[item.name] || []) || []
  const themes = place.themes.flatMap(theme => messages[theme]?.slice(1) ?? [])
  return [...areas, ...stationAliases(place), ...snacks, ...options,
    streets[place.id], ...themes, ...(exploreMessages[place.type]?.slice(1) ?? [])]
}
