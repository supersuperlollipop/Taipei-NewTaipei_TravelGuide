# Taipei-NewTaipei_TravelGuide

「雙北漫遊」使用 React、Vite 與 React Router。首頁手繪地圖保留雙北八景，搜尋與探索景點涵蓋臺北、新北各 30 站。點景點頁的地址可在 Google 地圖查看位置，點「Google 地圖導航」可規劃路線。各站資料與入口選擇見[景點查核紀錄](docs/景點查核.md)。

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
- `src/travel.js` 管理八大地標、主題、手帳及搜尋，並匯入 `src/attractions.js` 的其他景點。地標位置依 1536 × 1024 底圖標記，依序為圖片底部中心的水平座標、垂直座標與圖寬。其他景點不使用插畫座標，從地圖搜尋選取後會直接開啟景點頁。
- `src/food.js` 整合店家、24 道來臺必吃和漫漫私房榜。店家分別收在 `src/food-shops.js` 和 `src/taipei-food.js`，搜尋與篩選在 `src/food-explore.js`。詳見[美食查核紀錄](docs/美食查核.md)。
- `public/art/` 放網站直接使用的 WebP 圖片，啟動網站不需要解壓縮原始美術包。

## 旅行護照

在首頁或完整地圖點選左下方的紅色護照即可查看進度。點選章面會開啟景點介紹。景點預覽和介紹頁都能手動蓋章，每個景點只計一次。手機直向畫面可切換臺北市與新北市。集滿八枚後，可在護照內領取並下載八景紀念明信片。

護照由 `src/Passport.jsx` 和 `src/passport.css` 管理，直接使用 `public/art/passport/` 的圖片。進度保存在目前瀏覽器的 `shuangbei.passport`，與行程及收藏分開。開啟系統的「減少動態效果」時會直接顯示集章結果。

## 隨機旅行、場景與捷運

- 在首頁或完整地圖點「隨機旅行」，漫漫會搖籤並揭曉一張景點票券。第一次從八景中抽選，「再抽一次」會排除剛才的結果。「前往景點」開啟介紹頁，關閉已揭曉的票券則在地圖顯示該景點。抽籤不會自動集章。
- 上方圖示可切換晴天、夕陽、夜晚和雨天。這是手動選擇的插畫場景，偏好記錄在目前瀏覽器的 `shuangbei.scene`，不會讀取位置或即時天氣。詳見 [美術來源與提示詞](docs/旅遊地圖與抽籤美術.md)。
- `/metro` 可用站名、站號或景點搜尋。選站後可查看附近去處和需轉乘的景點，網址如 `/metro?line=LB&station=LB09`。從景點頁可回到原站。手機版可左右滑動站名或使用快速選站。
- 路線在 `src/metro-lines.js`，各站走法在 `src/metro-trips.js`，資料來源與轉乘說明見[捷運查核紀錄](docs/捷運查核.md)。調整資料後可執行 `node --test` 檢查車站與景點對應。班次及管制請依出發日的實際營運資訊。
