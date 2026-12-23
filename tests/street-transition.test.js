import test from 'node:test'
import assert from 'node:assert/strict'
import { initialStreet, streetTransition } from '../src/street-transition.js'

const select = (state, mode) => streetTransition(state, { type: 'select', mode })
const load = (state, key = state.pending.key, reduced = false) =>
  streetTransition(state, { type: 'loaded', key, reduced })
const fail = (state, key = state.pending.key) => streetTransition(state, { type: 'failed', key })
const finish = (state, key) => streetTransition(state, { type: 'settled', key })
const sunny = load(initialStreet('sun'))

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

test('連續轉場時，舊動畫先結束或晚結束都保留最後選擇', () => {
  const night = load(select(sunny, 'night'))
  const rain = load(select(night, 'rain'))
  const intermediate = finish(rain, 1)
  assert.deepEqual(intermediate.frames.map(f => f.mode), ['night', 'rain'])
  const done = finish(rain, 2)
  assert.deepEqual(done, finish(intermediate, 2))
  assert.strictEqual(finish(done, 1), done)
  assert.deepEqual(done.frames.map(f => f.mode), ['rain'])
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
  const fallback = fail(initialStreet('night'))
  assert.equal(fallback.pending.mode, 'sun')
  assert.equal(load(fallback).frames[0].mode, 'sun')
  assert.equal(fail(fallback).pending, null)
  assert.equal(fail(initialStreet('sun')).pending, null)
})
