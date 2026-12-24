import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build, loadEnv } from 'vite'
import { places } from '../src/travel.js'
import { foods } from '../src/food.js'
import { nextStops } from '../src/nearby.js'
import { authConfig } from '../src/member-auth.js'

const base = '/Taipei-NewTaipei_TravelGuide/'
const outDir = 'dist-pages'
const env = loadEnv('production', process.cwd(), 'VITE_')
const config = authConfig(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
if (!config?.url.startsWith('https://')) throw Error('請先設定 Supabase 專案網址與前端公開金鑰。')
await build({ base, build: { outDir } })

// 每一個可分享的網址都產生入口，讓 Pages 直接回傳 200，包含帶有一次性驗證碼的回站頁。
const routes = new Set([
  'login', 'auth/callback', 'privacy', 'terms', 'passport', 'map', 'attractions', 'food', 'favorites', 'metro', 'planner',
  ...places.map(place => 'attractions/' + place.id),
  ...Object.keys(nextStops).map(id => 'attractions/' + id),
  ...foods.map(food => 'food/' + food.id),
])
const html = await readFile(join(outDir, 'index.html'), 'utf8')
await writeFile(join(outDir, '.nojekyll'), '')
await writeFile(join(outDir, '404.html'), html)
for (const route of routes) {
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)?$/i.test(route)) throw Error('無效路徑 ' + route)
  const dir = join(outDir, route)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'index.html'), html)
}
console.log('GitHub Pages 已建置首頁和 ' + routes.size + ' 個回站與內容頁面。')
