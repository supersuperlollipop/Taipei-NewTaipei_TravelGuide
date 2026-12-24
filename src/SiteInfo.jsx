import React from 'react'
import { Link } from 'react-router-dom'

function Privacy() {
  return <>
    <p>雙北漫遊提供臺北與新北的旅遊地圖、景點、美食與行程規劃。你可以用訪客身分探索，不需要提供姓名或電子信箱。</p>
    <h2>登入時會使用哪些資料？</h2>
    <p>選擇 Google 登入時，Google 會向本站使用的 Supabase 身分驗證服務提供帳號識別碼、電子信箱及基本個人資料，例如姓名和頭像網址。這些資料用於辨識會員、維持登入和顯示名稱。本站顯示手繪頭像，不會讀取 Gmail、通訊錄或雲端硬碟。</p>
    <p>選擇信箱註冊時，Supabase 會處理信箱、密碼驗證及重設密碼。帳戶資料、旅行暱稱及頭像選項由 Supabase 保存，直到帳戶刪除。登入狀態保存在瀏覽器中，使用共用裝置時請記得登出。</p>
    <h2>旅行紀錄會跟著帳號走嗎？</h2>
    <p>景點與美食收藏、行程、集章、打卡、點餐試算及場景選擇只儲存在目前瀏覽器。同一瀏覽器上切換帳戶仍能看見這些紀錄。登出不會清除紀錄，清除本站的網站資料則會移除它們。</p>
    <h2>外部服務與資料分享</h2>
    <p>本站使用 GitHub Pages 提供網頁，使用 Supabase 處理登入。服務提供者處理連線時可能記錄 IP 位址及請求資訊。自動天氣會向 Open-Meteo 查詢臺北與板橋的固定座標，不會取得你的即時位置。開啟 Google 地圖等外部連結後，請參考該網站的隱私權政策。</p>
    <p>本站不出售 Google 使用者資料，也不將資料用於廣告。網站透過 HTTPS 傳輸資料。請勿公開密碼、登入驗證碼或重設連結。</p>
    <h2>如何管理或刪除資料？</h2>
    <p>你可以從頭像選單的「帳戶設定」更改暱稱及頭像，或到 <a href="https://myaccount.google.com/connections" rel="noreferrer" target="_blank">Google 帳戶連結</a>撤銷授權。撤銷授權不會自動刪除本站會員資料。</p>
    <p>如要查詢或刪除會員資料，請使用 Google 授權畫面列出的支援信箱聯絡雙北漫遊團隊。也可以透過<a href="https://github.com/supersuperlollipop/Taipei-NewTaipei_TravelGuide/issues" target="_blank" rel="noreferrer">專案問題頁</a>詢問聯絡方式。該頁公開，請勿在上面填寫個人資料。</p>
  </>
}

function Terms() {
  return <>
    <h2>旅遊資訊</h2>
    <p>雙北漫遊提供臺北及新北旅遊資訊。插畫地圖呈現景點相對位置，實際路線請參考導航和現場指示。營業時間、票價、餐點售價和交通服務可能變動，出發前請向店家或營運單位確認。</p>
    <h2>行程與點餐</h2>
    <p>行程規劃、點餐助手和預算收據供個人旅行規劃使用。操作這些功能不會向店家下單、訂位或付款。紀念章與美食打卡是個人紀錄，沒有兌換價值。</p>
    <h2>會員與訪客</h2>
    <p>可選擇訪客模式或登入。請使用自己的帳戶，妥善保管密碼，並尊重其他使用者的資料與隱私。旅行紀錄存於本機，請在清除瀏覽器資料前下載需要的護照或收據。</p>
    <h2>照片和外部連結</h2>
    <p>景點及餐廳照片依各自的來源與授權條件使用。轉用前請查看各頁的影像來源及授權說明。外部地圖與連結由各服務提供者管理。</p>
  </>
}

export function SiteInfo({ privacy = false }) {
  return <article className="site-info paper">
    <h1>{privacy ? '隱私權政策' : '使用條款'}</h1>
    {privacy ? <Privacy /> : <Terms />}
    <div>
      <Link to="/">雙北漫遊首頁</Link>
      <Link to="/login">旅行護照登記處</Link>
      {privacy ? <Link to="/terms">使用條款</Link> : <Link to="/privacy">隱私權政策</Link>}
    </div>
  </article>
}
