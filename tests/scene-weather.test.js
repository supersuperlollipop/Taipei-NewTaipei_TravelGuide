import assert from 'node:assert/strict'
import test from 'node:test'
import { automaticScene } from '../src/scene-weather.js'

const at = (time, day = 18) => Date.parse('2026-12-' + day + 'T' + time + ':00+08:00')
const daily = {
  time: [at('00:00') / 1000, at('00:00', 19) / 1000],
  sunrise: [at('06:33') / 1000, at('06:34', 19) / 1000],
  sunset: [at('17:08') / 1000, at('17:09', 19) / 1000],
}
const point = (time, precipitation, code) => ({
  daily, current: { time: time / 1000, precipitation, weather_code: code },
})

test('臺灣時間跟著當日日出與日落切換，跨日後採用隔天的時間', () => {
  const data = [{ daily }]
  for (const [time, expected] of [
    ['06:32', 'night'], ['06:33', 'sun'], ['16:07', 'sun'],
    ['16:08', 'sunset'], ['17:37', 'sunset'], ['17:38', 'night'],
  ]) assert.equal(automaticScene(at(time), data).mode, expected, time)
  assert.equal(automaticScene(at('16:08', 19), data).mode, 'sun')
  assert.equal(automaticScene(at('16:09', 19), data).mode, 'sunset')
})

test('臺北或板橋任一處出現降雨、毛毛雨或雷雨時，雨景優先於夕陽', () => {
  const now = at('16:30')
  const dry = point(now, 0, 3)
  assert.equal(automaticScene(now, [dry, dry]).mode, 'sunset')
  for (const wet of [point(now, 0.1, 3), point(now, 0, 51), point(now, 0, 95)]) {
    const scene = automaticScene(now, [dry, wet])
    assert.equal(scene.mode, 'rain')
    assert.equal(scene.wetNight, false)
    assert.equal(scene.weather, '16:30 臺北無雨、板橋有雨')
    assert.equal(automaticScene(now, [wet, dry]).mode, 'rain')
  }
})

test('夜間下雨保留夜景，雨停後恢復一般夜景', () => {
  const night = at('22:40')
  const wet = automaticScene(night, [point(night, 1.4, 61)])
  assert.equal(wet.mode, 'rain')
  assert.equal(wet.wetNight, true)
  assert.match(wet.weather, /板橋暫無資料/)
  const dry = automaticScene(night, [point(night, 0, 0)])
  assert.equal(dry.mode, 'night')
  assert.equal(dry.wetNight, false)
})

test('過期、時間異常和無效雨量不會讓地圖一直下雨，也不冒充無雨', () => {
  const now = at('12:30')
  for (const bad of [
    point(at('12:00'), 1, 61), point(at('13:00'), 1, 61),
    point(now, null, null), point(now, -1, 0), {}, null,
  ]) {
    const scene = automaticScene(now, [bad])
    assert.equal(scene.mode, 'sun')
    assert.equal(scene.weather, null)
  }
  assert.equal(automaticScene(now, [point(at('12:01'), 1, 61)]).mode, 'rain')
})

test('離線時沿用當天有效天文時間，沒有資料時仍按臺灣時段切換', () => {
  const expired = [point(at('11:00'), 2, 63)]
  assert.equal(automaticScene(at('16:30'), expired).mode, 'sunset')
  assert.equal(automaticScene(at('16:30'), null).mode, 'sun')
  assert.equal(automaticScene(at('05:59')).mode, 'night')
  assert.equal(automaticScene(at('06:00')).mode, 'sun')
  assert.equal(automaticScene(at('17:00')).mode, 'sunset')
  assert.equal(automaticScene(at('18:30')).mode, 'night')
})
