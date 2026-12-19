import test from 'node:test'
import assert from 'node:assert/strict'
import { paperCurve, shouldTurn } from '../src/paper-curve.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b)

test('攤開的正反兩面平貼書本，中途可同時看到紙張正反面', () => {
  const first = paperCurve(0, 100)
  const last = paperCurve(1, 100)
  for (let i = 0; i <= 100; i++) {
    near(first[i].x, i / 100)
    near(last[i].x, -i / 100)
    near(first[i].z, 0)
    near(last[i].z, 0)
  }
  const half = paperCurve(.5, 100)
  assert.ok(half[50].x > 0 && half[50].x > half[100].x)
  assert.ok(half[100].z > .6)
})

test('單頁與雙頁翻動時固定書脊，捲曲時紙張維持原長', () => {
  for (const single of [false, true]) {
    for (let i = 0; i <= 100; i++) {
      const line = paperCurve(i / 100, 80, single)
      near(line[0].x, 0)
      near(line[0].z, 0)
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1]
        const b = line[j]
        near(Math.hypot(b.x - a.x, b.z - a.z), 1 / 80)
        assert.ok(b.z >= a.z)
      }
    }
  }
})

test('微小位移不換頁，快速輕掃可換頁，往回甩能取消', () => {
  assert.equal(shouldTurn(.03, 1.2), false)
  assert.equal(shouldTurn(.1, .02), false)
  assert.equal(shouldTurn(.1, .8), true)
  assert.equal(shouldTurn(.5, 0), true)
  assert.equal(shouldTurn(.5, -.7), false)
})
