// Open-Meteo 按查詢順序回傳臺北市區與新北板橋兩個固定參考點，不使用訪客位置。
export const weatherUrl = 'https://api.open-meteo.com/v1/forecast?latitude=25.04,25.01&longitude=121.52,121.46' +
  '&current=precipitation,weather_code&daily=sunrise,sunset&timezone=Asia%2FTaipei&forecast_days=2&timeformat=unixtime'

const minute = 60_000
const rainCodes = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])
const localTime = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })

// 瀏覽器所在時區可能與臺灣不同。臺灣為 UTC+8，日出、日落及資料時間為 Unix 秒。
function dayStart(now) {
  const offset = 8 * 60 * minute
  return Math.floor((now + offset) / 86_400_000) * 86_400_000 - offset
}

function daylight(now, daily) {
  const start = dayStart(now)
  const index = daily?.time?.indexOf?.(start / 1000)
  const rise = daily?.sunrise?.[index] * 1000
  const set = daily?.sunset?.[index] * 1000
  const valid = rise > start && rise < set && set < start + 86_400_000
  const sunrise = valid ? rise : start + 6 * 60 * minute
  const sunset = valid ? set : start + 18 * 60 * minute
  if (now < sunrise || now >= sunset + 30 * minute) return 'night'
  if (now >= sunset - 60 * minute) return 'sunset'
  return 'sun'
}

function rainfall(current, now) {
  const age = now - current?.time * 1000
  if (!(age >= -2 * minute && age < 30 * minute)) return null
  const { precipitation, weather_code: code } = current
  if (rainCodes.has(code)) return true
  if (!Number.isFinite(precipitation) || precipitation < 0) return null
  return precipitation > 0
}

export function automaticScene(now, data, text) {
  const period = daylight(now, data?.[0]?.daily)
  const locations = text ? [text.taipei, text.banqiao] : ['臺北', '板橋']
  const amounts = locations.map((_, i) => rainfall(data?.[i]?.current, now))
  const raining = amounts.includes(true)
  const summary = locations.map((name, i) => {
    if (text) return name + ' ' + (amounts[i] === null ? text.noData : amounts[i] ? text.wet : text.dry)
    if (amounts[i] === null) return name + '暫無資料'
    return name + (amounts[i] ? '有雨' : '無雨')
  })
  const index = amounts.findIndex(value => value !== null)
  const weather = index === -1 ? null : localTime.format(data[index].current.time * 1000) + ' ' + summary.join(text ? ' · ' : '、')
  return { mode: raining ? 'rain' : period, wetNight: raining && period === 'night', weather }
}
