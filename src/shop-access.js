import { allStations } from './metro-lines.js'
import { shopPhotos } from './shop-photos.js'

// 每家選一條建議路線，不表示最近。需轉車的地點保留後段走法。
// 實拍在既有的資料來源時直接沿用，否則連到指定的分店圖文。
const access = {
  'xiaolongbao': { code: 'R03', walk: '4 號出口，沿購物中心指標走到 B1' },
  'huzhou-zongzi': { code: 'R08', walk: '2 號出口，往南門市場', photoSource: 'tcma.gov.taipei' },
  'beitou-black-tea': { code: 'R22', walk: '往北投市場、清江路巷內', photoUrl: 'https://ifoodie.tw/post/6a85d8d4eb74c467868d2f4f' },
  'maokong-tea': { code: 'BR01', walk: '轉貓空纜車到貓空站，再轉棕 15 或小 10' },
  'jiufen-taro-balls': { code: 'BL15', walk: '2 號出口轉 1062 到九份老街，再步行上豎崎路' },
  'tamsui-agei': { code: 'R28', walk: '往淡水老街中正路新址' },
  'wulai-bamboo-rice': { code: 'G01', walk: '轉 849 到烏來總站，再步行進老街', photoSource: 'zhujunmuqing.com' },
  'shifen-stuffed-wing': { code: 'BR01', walk: '轉 795 往十分寮，到十分老街下車', photoUrl: 'https://nanocakl.com/stuffed-with-rice/' },
  'yongle-rice-noodles': { code: 'O12', photoSource: '現場菜單與民樂街門市實訪' },
  'lin-he-fa-oil-rice': { code: 'G13', walk: '往迪化街永樂市場一樓' },
  'yong-kang-beef-noodles': { code: 'R07' },
  'smoothie-house-yongkang': { code: 'R07', walk: '5 號出口，往永康街' },
  'ay-chung-ximen': { code: 'BL11', walk: '6 號出口，往峨眉街' },
  'yuanhuan-oyster-omelette': { code: 'R12', walk: '沿民生西路往寧夏夜市', photoUrl: 'https://nash.tw/yuanhuanyuanhuan202610/' },
  'raohe-pepper-bun': { code: 'G19', walk: '往饒河夜市慈祐宮端' },
  'chung-chia-pan-fried-buns': { code: 'R15', walk: '往士林夜市小東街', photoUrl: 'https://girlsplan.com/zoushiba/' },
  'shan-nei-chicken-rice': { code: 'G11', walk: '步行距離較長，也可搭公車至南機場公寓站', photoUrl: 'https://twobunnytravel.tw/shanneichicken/' },
  'fu-hang-soy-milk': { code: 'BL13', walk: '5 號出口，往華山市場二樓' },
  'shin-yeh-zhongxiao': { code: 'BL15', photoSource: '門市交通與用餐參考' },
  'mr-brown-zhongshan': { code: 'R13', walk: '也可由中山國小站前往', photoUrl: 'https://duringmyjourney.com/post-556976164/' },
  'shuanglian-sweet-rice-balls': { code: 'R12', photoUrl: 'https://litwenblog.com/datong-sweetriceball/' },
  'lan-jia-gua-bao': { code: 'G07' },
  'taiyi-milk-ice': { code: 'G07', walk: '3 號出口，往新生南路', photoSource: '2026 年 12 月現場菜單與營業時段' },
  'ponlai-beitou': { code: 'R22A', photoSource: '2026 年 12 月現場菜單與交通' },
  'jin-feng': { code: 'R08', photoUrl: 'https://wanteatfood.com/57724' },
  'tian-tian-li': { code: 'BL11', walk: '6 號出口，往漢中街' },
  'dadaocheng-pork': { code: 'R10', walk: '往華陰街商圈，亦可從北門站前往', photoUrl: 'https://shotfunlady.com/da-dao-cheng-braised-porkon-rice/' },
  'moon-moon': { code: 'BL13', walk: '2 號出口，往青島東路', photoUrl: 'https://twobunnytravel.tw/moonmoon/' },
  'daqiaotou-rice': { code: 'O12', walk: '往延平北路三段' },
  'lin-dong-fang': { code: 'BR11' },
  'yuan-fang': { code: 'BL10', walk: '1 號出口，往華西街夜市' },
  'liu-yu-zai': { code: 'R12', walk: '往寧夏夜市 091 號攤', photoUrl: 'https://twobunnytravel.tw/liu-taro/' },
  'dihua-noodles': { code: 'R14' },
  'tianjin-pancake': { code: 'R07', walk: '5 號出口，往永康街' },
  'world-soy': { code: 'O04', photoUrl: 'https://wanteatfood.com/95402' },
  'zhulin-chicken': { code: 'O04' },
  'guan-papaya': { code: 'O04', walk: '往樂華夜市', photoUrl: 'https://dongandwilliam.tw/guan-ji/' },
  'jin-da': { code: 'O14', walk: '3 號出口，往大仁街' },
  'dian-xiao-er': { code: 'O14', photoUrl: 'https://www.mecocute.com/dianxiaoerr/' },
  'longmen-duck': { code: 'O50', walk: '往龍門路', photoUrl: 'https://lupanda.tw/fooduam/' },
  'longmen-pepper': { code: 'O50' },
  'wanli-ba-wan': { code: 'O50', walk: '往三和夜市', photoUrl: 'https://villa.com.tw/%E4%B8%89%E9%87%8D%E8%90%AC%E7%B2%92%E8%82%89%E5%9C%93/' },
  'luzhou-noodles': { code: 'O53', walk: '1 號出口，往湧蓮寺' },
  'gao-squid': { code: 'BL06', walk: '3 號出口，往黃石市場', photoUrl: 'https://nash.tw/kaosquid202611kk/' },
  'ukuko': { code: 'BL08', walk: '往文化路一段，亦可從板橋站前往', photoUrl: 'https://newtaipei.travel/zh-tw/shop/detail/402875' },
  'pan-bakery': { code: 'BL06', walk: '往中正路，非和平路門市' },
  'jia-jia-xiang': { code: 'O04', photoUrl: 'https://ifoodie.tw/post/6a6ac35ceb74c4120d9981d0' },
  'lao-cao': { code: 'BL06', walk: '3 號出口，往黃石市場' },
  'arui-kueh': { code: 'O17', walk: '2 號出口，往新莊廟街' },
  'yongbo': { code: 'G01', walk: '往光明街', photoSource: '愛食記' },
  'shenkeng-grill': { code: 'BR02', walk: '轉 795 到深坑老街' },
  'alan-kueh': { code: 'BL15', walk: '2 號出口轉 1062 到九份老街，再步行至基山街' },
  'jinzhi': { code: 'BL15', walk: '2 號出口轉 1062 到九份老街，再步行至基山街' },
  'axia': { code: 'R10', walk: '轉臺鐵至瑞芳車站，出站往民生街', photoSource: 'ha-blog.tw' },
  'ruifang-pepper': { code: 'R10', walk: '轉臺鐵至瑞芳車站，步行至瑞芳美食廣場', photoSource: 'whitneyblog.com' },
  'fu-mei': { code: 'LB06', walk: '往三峽老街、清水祖師廟旁市場' },
  'yingge-sushi': { code: 'LB08', walk: '亦可搭臺鐵至鶯歌，出站往建國路', photoSource: 'almablog.tw' },
  'jinbaoli-duck': { code: 'R10', walk: '東三門轉 1815 至金山區公所，再步行進老街' },
  'jinshan-taro': { code: 'R10', walk: '東三門轉 1815 至金山區公所，再步行進老街' },
  'yannick-wanli': { code: 'R10', walk: '東三門轉 1815 至萬里區公所，再沿瑪鋉路步行', photoUrl: 'https://ha-blog.tw/96-106297-20260522/' },
}

export function shopAccess(food) {
  const { code, walk, photoUrl, photoSource } = access[food.id]
  const stop = allStations.find(s => s.code === code)
  const photos = shopPhotos[food.id] || []
  const photoStory = photoSource
    ? food.extraSources.find(([name]) => name === photoSource)?.[1]
    : photoUrl || (!photos.length ? food.source : null)
  const stopLabel = stop.name.endsWith('站') ? stop.name : stop.name + '站'
  return { stop, stopLabel, walk, photos, photoStory, station: '捷運' + stopLabel + (walk ? '，' + walk : '') }
}
