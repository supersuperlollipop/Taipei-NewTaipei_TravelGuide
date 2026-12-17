import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { places } from '../src/travel.js'
import { placePhotos } from '../src/place-photos.js'

test('每個景點各有一張獨立實景照片和對應的風景插畫', () => {
  const ids = places.map(place => place.id).sort()
  const directory = new URL('../public/photos/', import.meta.url)
  assert.deepEqual(Object.keys(placePhotos).sort(), ids)
  assert.deepEqual(readdirSync(directory).sort(), ids.map(id => id + '.webp').sort())
  const hashes = new Set()
  for (const { id, view } of places) {
    const data = readFileSync(new URL(id + '.webp', directory))
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', id)
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', id)
    assert.equal(data.readUInt32LE(4) + 8, data.length, id)
    hashes.add(createHash('sha256').update(data).digest('hex'))
    const art = id === 'jiufen' ? 'story/jiufen' : view || 'journey/' + id
    assert.ok(existsSync(new URL('../public/art/' + art + '.webp', import.meta.url)), id)
  }
  assert.equal(hashes.size, places.length)
})

test('來源、署名、授權和實景說明與景點照片查核表一致', () => {
  const rows = readFileSync(new URL('../docs/景點照片查核.md', import.meta.url), 'utf8').split('\n')
  const sources = new Set()
  for (const { id, name } of places) {
    const { alt, author, title, source, license, licenseUrl, year } = placePhotos[id]
    assert.ok(alt && author && title && license && (year === null || Number.isInteger(year)), id)
    assert.equal(new URL(source).origin, 'https://commons.wikimedia.org', id)
    assert.equal(new URL(licenseUrl).origin, 'https://creativecommons.org', id)
    sources.add(source)
    const row = rows.find(line => line.startsWith('| [' + name + ']'))
    for (const value of [alt, author, year || '未註明', '[' + license + '](' + licenseUrl + ')']) {
      assert.ok(row?.includes(value), id + ' ' + value)
    }
    assert.ok(decodeURIComponent(row).includes('<' + decodeURIComponent(source) + '>'), id)
  }
  assert.equal(sources.size, places.length)
})
