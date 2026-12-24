import test from 'node:test'
import assert from 'node:assert/strict'
import { initialScene, sceneTransition } from '../src/scene-transition.js'

const select = (state, mode) => sceneTransition(state, { type: 'select', mode })
const load = (state, key = state.pending.key, reduced = false) =>
  sceneTransition(state, { type: 'loaded', key, reduced })
const fail = (state, key = state.pending.key) => sceneTransition(state, { type: 'failed', key })
const finish = (state, key) => sceneTransition(state, { type: 'settled', key })
const sunny = load(initialScene('sun'))

test('新圖載入前保留原圖，轉場結束後才清除底圖', () => {
  const pending = select(sunny, 'night')
  assert.strictEqual(pending.frames, sunny.frames)
  assert.strictEqual(select(pending, 'night'), pending)
  const showing = load(pending)
  assert.deepEqual(showing.frames.map(f => f.mode), ['sun', 'night'])
  assert.strictEqual(load(showing, 1), showing)
  assert.deepEqual(finish(showing, 1).frames, [pending.pending])
})

test('快速切回原場景時，已取消的圖片不再影響畫面或錯誤訊息', () => {
  const pending = select(sunny, 'sunset')
  const back = select(pending, 'sun')
  assert.equal(back.pending, null)
  assert.strictEqual(back.frames, sunny.frames)
  const retry = select(back, 'sunset')
  assert.strictEqual(load(retry, pending.pending.key), retry)
  assert.strictEqual(fail(retry, pending.pending.key), retry)
})

test('連點時只保留兩個可見場景和最後一個待切換的場景', () => {
  const night = load(select(sunny, 'night'))
  const rain = load(select(night, 'rain'))
  assert.strictEqual(rain.frames, night.frames)
  assert.equal(rain.pending.ready, true)
  const sunset = load(select(rain, 'sunset'))
  assert.strictEqual(finish(sunset, 2), sunset)
  const intermediate = finish(sunset, 1)
  assert.deepEqual(intermediate.frames.map(f => f.mode), ['night', 'sunset'])
  assert.equal(intermediate.pending, null)
  const done = finish(intermediate, 3)
  assert.strictEqual(finish(done, 1), done)
  assert.deepEqual(done.frames.map(f => f.mode), ['sunset'])
})

test('雨夜切回夜晚可以取消等候中的晴天，減少動態時直接呈現最後一景', () => {
  const night = load(select(load(initialScene('wetNight')), 'night'))
  const sun = load(select(night, 'sun'))
  const back = select(sun, 'night')
  assert.equal(back.pending, null)
  assert.deepEqual(finish(back, 1).frames, [night.frames[1]])
  const reduced = sceneTransition(sun, { type: 'settled', key: 1, reduced: true })
  assert.deepEqual(reduced.frames.map(f => f.mode), ['sun'])
})

test('減少動態效果時立即換圖，不需等待動畫結束', () => {
  const pending = select(load(select(sunny, 'night')), 'rain')
  assert.deepEqual(load(pending, pending.pending.key, true).frames, [pending.pending])
})

test('切換失敗時保留原圖，重新選擇後可以重試', () => {
  const error = fail(select(sunny, 'rain'))
  assert.equal(error.failed, true)
  assert.equal(error.pending, null)
  assert.strictEqual(error.frames, sunny.frames)
  const retry = load(select(error, 'rain'))
  assert.equal(retry.failed, false)
  assert.equal(retry.frames.at(-1).mode, 'rain')
})

test('記住的場景無法載入時只自動嘗試一次晴天', () => {
  const fallback = fail(initialScene('night'))
  assert.equal(fallback.pending.mode, 'sun')
  assert.equal(load(fallback).frames[0].mode, 'sun')
  assert.equal(fail(fallback).pending, null)
  assert.equal(fail(initialScene('sun')).pending, null)
})

test('換景中途新圖失敗，保留正在淡入的畫面，晚到的舊圖不覆蓋重試', () => {
  const sunset = load(select(sunny, 'sunset'))
  const rain = select(sunset, 'rain')
  const error = fail(rain)
  const settled = finish(error, 1)
  assert.equal(settled.failed, true)
  assert.deepEqual(settled.frames.map(f => f.mode), ['sunset'])
  const retry = select(settled, 'rain')
  assert.strictEqual(load(retry, rain.pending.key), retry)
  assert.equal(load(retry).frames.at(-1).mode, 'rain')
})

test('上一段先完成時，未解碼的新圖繼續等候，不會讓底圖消失', () => {
  const night = load(select(sunny, 'night'))
  const waiting = select(night, 'rain')
  const settled = finish(waiting, 1)
  assert.strictEqual(settled.pending, waiting.pending)
  assert.deepEqual(settled.frames, [night.frames[1]])
  const showing = load(settled)
  assert.deepEqual(showing.frames.map(f => f.mode), ['night', 'rain'])
  assert.strictEqual(finish(showing, 1), showing)
})
