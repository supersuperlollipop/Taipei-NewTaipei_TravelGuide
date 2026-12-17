# Taipei-NewTaipei_TravelGuide

「雙北漫遊」使用 React、Vite 與 React Router。首頁的手繪地圖包含臺北和新北各四個地標。插畫位置經過編排，實際交通請參考景點頁的官方連結。

## 本機開發

這個版本使用 Node.js 24 和 pnpm 11 測試。在專案根目錄安裝套件並啟動網站。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

執行 `pnpm build` 產生 `dist/`，再用 `pnpm preview` 預覽。部署時請將前端路徑導回 `index.html`，以便直接開啟景點頁。本版使用網站根目錄作為起點。

## 共同開發

- `src/main.jsx` 管理頁面和網址。收藏與行程只保存在目前瀏覽器。
- `src/ui.jsx` 提供導覽列、頁尾、圖片與收藏按鈕。
- `src/TravelMap.jsx` 管理地圖操作和預覽。透過 `/map?spot=jiufen` 可直接開啟指定景點。
- `src/Guide.jsx` 提供景點與美食的探索、篩選和詳細頁。網址為 `/attractions`、`/attractions/:id`、`/food` 和 `/food/:id`。
- `src/travel.js` 集中管理景點、主題、手帳與景點資料來源。地標位置依 1536 × 1024 底圖標記，依序為圖片底部中心的水平座標、垂直座標與圖寬。
- `src/food.js` 管理美食、所對應的景點與資料來源。AI 生成的手繪風美食插圖 `public/art/food-market.webp` 依陣列順序從左至右、從上到下排列。
- `public/art/` 放網站直接使用的 WebP 圖片，啟動網站不需要解壓縮原始美術包。

## 旅行護照

在首頁或完整地圖點選左下方的紅色護照即可查看進度。點選章面會開啟景點介紹。景點預覽和介紹頁都能手動蓋章，每個景點只計一次。手機直向畫面可切換臺北市與新北市。集滿八枚後，可在護照內領取並下載八景紀念明信片。

護照由 `src/Passport.jsx` 和 `src/passport.css` 管理，直接使用 `public/art/passport/` 的圖片。進度保存在目前瀏覽器的 `shuangbei.passport`，與行程及收藏分開。開啟系統的「減少動態效果」時會直接顯示集章結果。
