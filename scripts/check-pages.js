import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join, sep } from 'node:path'

const root = 'dist-pages'
const base = '/Taipei-NewTaipei_TravelGuide/'
const files = new Set()
for (const name of await readdir(root, { recursive: true })) {
  const path = join(root, name)
  const info = await stat(path)
  if (!info.isFile()) continue
  const file = name.split(sep).join('/')
  assert.ok(file === '.nojekyll' || (/\.(html|js|css|webp|woff2?)$/.test(file) && info.size > 0), file)
  files.add(file)
}
for (const file of ['.nojekyll', 'index.html', '404.html', 'login/index.html', 'auth/callback/index.html',
  'privacy/index.html', 'terms/index.html', 'attractions/jiufen/index.html', 'food/xiaolongbao/index.html']) {
  assert.ok(files.has(file), file)
}
for (const file of files) {
  if (!/\.(html|css|js)$/.test(file)) continue
  const source = await readFile(join(root, file), 'utf8')
  // Supabase SDK 本身也會檢查金鑰前綴，只有前綴後帶值才視為密鑰。
  assert.ok(!/(?:GOCSPX-|sb_secret_)[\w-]+|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(source), file)
  if (file.endsWith('.js')) continue
  for (const [, url] of source.matchAll(/(?:src=|href=|url\()["']?(\/[^"') ]+)/g)) {
    assert.ok(url.startsWith(base) && files.has(decodeURIComponent(url.slice(base.length))), file + ' → ' + url)
  }
}
console.log('已核對 ' + files.size + ' 個發布檔案、頁面入口及靜態資源路徑。')
