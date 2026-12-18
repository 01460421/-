# 司辰布告欄

非官方的《重返未來：1999》台版資料站：把台版官網的公開公告整理成可以查詢的活動、卡池、角色、衣著、禮包與版本資料，全部以台北時間計算倒數。

## 結構

- `index.html`、`assets/app.js`、`assets/style.css`：靜態單頁網站，用 `#/` 開頭的網址切換頁面。
- `assets/data/*.js`：由 `tools/build.py` 產生的資料，不要手改。
- `api/news.js`：Vercel 函式，向官網取最新的公告清單（快取 30 分鐘），讓首頁標出還沒整理進資料的新公告。
- `tools/fetch.py`：抓官網的公告清單與每則公告的內文，存到 `tools/cache/posts.json`（不進版本控制）。
- `tools/build.py`：把公告拆成版本、活動、卡池、衣著、禮包與角色。
- `tools/smoke.cjs`：用 Playwright 在桌機與手機尺寸逛過每一頁。

## 更新資料

```sh
python3 tools/fetch.py     # 抓官網公告
python3 tools/build.py     # 產生 assets/data/*.js
node tools/smoke.cjs       # 起一個本機伺服器逛一遍
```

兩支 Python 只用標準函式庫。

## 摘錄原則

只保留事實性的條目（名稱、時間、條件、獎勵清單、角色、價格）與每段說明的第一句，每一筆都連回官網原公告。不收錄遊戲圖像或檔案。
