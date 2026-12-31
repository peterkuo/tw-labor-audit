# tw-labor-audit 交接紀錄

## 目標與分類定位

- **產品**：勞基法加班特休資遣驗算（`tw-labor-audit`），目前版本 **`v001 · Beta`**（`version.js` 維持 `const RELEASE = 'v001';`）。
- **地區分類**：依 `webapp-kit/languages.md` 與 `publishing.md`，屬 **(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼 **`TW`**（公開清單 `webApps` 收錄時須標記 **`data-region="TW"`** 與低調 **`Beta`** 標籤）。
- **語系策略**：Beta 期依「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品 UI 提供 **`zh-TW`（台灣繁體中文）＋ `en`（英文）**，其餘語系安全回退至 `en`；`tools/directory-names.json` 已填齊 18 語系公開名稱並註明台灣。
- **適用對象與硬體**：一般全裝置工具（手機單手直覺操作優先，桌機鍵盤滑鼠完整支援），無需相機／麥克風／GPS。

## 法規依據與 2026 常數來源

- 《勞動基準法》第 16 條（預告期間 10/20/30 日）、第 24 條（平日 1.34/1.67 或 4/3·5/3、休息日 1.34/1.67/2.67 或 4/3·5/3·8/3）、第 32 條（單日 12 小時上限提示）、第 38 條（週年制 vs 曆年制特休及未休折現）、第 39 條（國定假日 8 小時內加發 1 日工資／時薪 2 倍）。
- 《勞工退休金條例》第 12 條（新制資遣費：每滿 1 年 0.5 個月，未滿 1 年按 `年+(月+日/30)/12` 比例計，上限 6 個月）。
- **2026 年（民國 115 年）勞動部最低工資**：月薪 `NT$29,500`、時薪 `NT$196`（2026-01-01 生效）。
- 免責聲明已同時置於主畫面結果頁底端與「？」說明彈窗：「僅供本機試算參考，非正式法律／稅務意見」。

## 檔案分工與技術限制

- `labor-engine.js`：純計算邏輯（無 DOM 依賴），支援瀏覽器與 Node 單元測試。
- `app.js`：介面狀態、即時驗算、本月加班明細、`<canvas>` 匯出 2× PNG 核對圖卡、文字摘要複製、4.5 秒 Undo Toast，以及 `localStorage`（`schemaVersion: 1`，僅使用 `getItem`/`setItem`/`removeItem` 搭配 `try/catch` 以相容 `history.mjs` 隔離檢查）。
- `site.js`：Service Worker 雙快取（`browser` / `manual`）、`canApplyUpdate()` 保護、線上模式動態附加「查看 TaiOne 的其他應用程式 ↗」連結（避免污染 `offline.html` 連結白名單）、GoatCounter 單次計數。
- `tools/verify.mjs`：含基礎規範驗收＋`LaborEngine` 單元測試＋無孤兒控件掃描。

## 本機驗證結果（2026-12-26，`v001 · Beta`）

- `node tools/prepare-preview.mjs`：`Preview v001`（`offline.html` 已同步建置）
- `node --test tools/verify.mjs`：**21 / 21 PASS**（0 fail / 0 skip）
- `node ../webapp-kit/tools/stability-lint.mjs tw-labor-audit --strict`：**PASS**（0 error, 0 warn）
- `node ../webapp-kit/tools/stability-smoke.mjs tw-labor-audit`：**PASS 5/5 gates**（clean-load、corrupt-storage、desktop/mobile-portrait/mobile-landscape overflow、offline-mode、rapid-clicks）
- 無頭 Edge 深度互動與幾何巡檢（`1280×800` 與 `390×844` 全 3 分頁、`elementFromPoint`、手機按鈕 ≥44×44px、`zh-TW`↔`en`、匯出圖卡 PNG、Reset/Undo、`file://offline.html`）：**0 errors**
- `node ../webapp-kit/tools/knowledge-check.mjs tw-labor-audit`：**PASS**（0 error, 0 warn）
- 本機測試清單（`webapp-kit/catalog.local`）：已登記 `tw-labor-audit`。

## GitHub 建倉受限與一鍵補推指令

- **當前狀態**：已完成乾淨本機 `main` commit，尚未建立遠端 `peterkuo/tw-labor-audit` 與推送。原因：`webapp-kit` 的 `gh-throttle.mjs`（`createRepository`）目前處於全工作區速率限制冷卻中（`cooldownUntil: 2026-12-26T04:30:53.566Z`，台北時間 `12:30:54`）。
- **預期正式網址**：`https://peterkuo.github.io/tw-labor-audit/`
- **冷卻結束後一鍵補推與入列指令**（於 PowerShell 執行）：

```powershell
Set-Location C:\projects\webApp\webapp-kit
node tools/gh-throttle.mjs acquire --wait 600 --wait-cooldown --owner tw-labor-audit-publish
if ($LASTEXITCODE -ne 0) { throw "gh-throttle 仍在冷卻中，請稍候再試" }
$job = node tools/lock.mjs acquire tw-labor-audit tw-labor-audit-publish "Push v001 Beta & queue webApps" 60 | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$job.token) { throw "無法取得 tw-labor-audit 鎖" }
try {
  Set-Location C:\projects\webApp\tw-labor-audit
  gh repo create peterkuo/tw-labor-audit --public --source=. --remote=origin --description "Taiwan Labor Law Pay & Severance Audit (overtime, annual leave, severance, notice period) — offline static Web App" --homepage "https://peterkuo.github.io/tw-labor-audit/" --push
  if ($LASTEXITCODE -ne 0) { throw "gh repo create / push 失敗" }
  gh api -X POST repos/peterkuo/tw-labor-audit/pages -f "source[branch]=main" -f "source[path]=/"
  Set-Location C:\projects\webApp\webapp-kit
  $env:WEBAPP_LOCK_TOKEN = $job.token
  node tools/publish-app.mjs tw-labor-audit --publish --queue
} finally {
  Remove-Item Env:WEBAPP_LOCK_TOKEN -ErrorAction SilentlyContinue
  Set-Location C:\projects\webApp\webapp-kit
  node tools/lock.mjs release $job.token "Pushed v001 Beta to peterkuo/tw-labor-audit & queued webApps (region=TW, Beta)"
}
```

## Wave 2 修繕紀錄（`v002`）
- 補全域 `[hidden] { display: none !important; }` 修復 `#otShortfallRow` `LIVE_HIDDEN_BUG`（R105）、`body` 單欄 Grid 補 `grid-template-columns: minmax(0, 1fr)`（R157）。
- 依 R053（個人財務試算不夾帶薪資）於「？」彈窗頂端補 `#share` 分享連結按鈕，並將 `#moreApps` 改為靜態嵌於「？」頁腳（移除 `site.js` 動態注入避免雙連結與離線漏失，同步更新 `tools/verify.mjs` 與 `tools/history.mjs` 白名單）。

## 待辦與轉正條件

1. 冷卻解除後執行上方一鍵補推指令，確認 `peterkuo/tw-labor-audit` Pages 上線，並通知 `webApps` 公關批次收錄時標註 `data-region="TW"` 與 `Beta`。
2. 未來由 `v001 · Beta` 轉正式版（移除 `Beta` 標記）前，須依 `languages.md` 評估補齊 18 語系 UI 並通過 5 角色黑盒假人驗貨（`PERSONA-QA.md`）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T08:50:00.468Z
- **GitHub 儲存庫**：https://github.com/peterkuo/tw-labor-audit（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/tw-labor-audit/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs tw-labor-audit --sync --queue` 投遞至 `webApps` 待合批收錄。

## v003 台灣試算入口與加班明細保護（`origin/main` `601a214`）
- 根頁保留自動選語。`?lang=zh-TW`、`?lang=en` 可直達。分享只帶工具網址與語言。不執行 JavaScript 的預覽會讀取繁中內容（含 `sitemap.xml`、`canonical`、`hreflang`、`og:*`）。
- 試算範圍對照勞動部 https://calcr2.mol.gov.tw/Index 及 https://calcr2.mol.gov.tw/SeverancePay ，資遣僅標示新制。
- TW-LABOR-AUDIT-P0-001 加班明細使用固定識別碼，鎖內重讀並比對版本。無法安全寫入、格式損壞或衝突時保留資料並提示。請先關閉舊分頁，已下載的舊檔不能自動升級。
- R009 排除 v001 (`cd907af`) 及 v002 (`a9cbeb3`)。兩版皆將整份舊狀態寫回相同儲存鍵，跨頁可覆蓋明細，不再提供歷史下載（`tools/blocked-versions.json: ["v001", "v002"]`）。

## v004 · Beta — 合併 `origin/main` v003 ＋ R274 R0-VERIFIED ＋ `calculator-kit v1.1.0` 同位取代（2027-01-01）

- **合併原則**：完整保留遠端 `v003` (`601a214`) 之 `sitemap.xml`、`tools/blocked-versions.json`、`canonical`／`hreflang`／`og:*`、`<h1>` 台灣在地標題與 `shareEntry()` 語言分享，並正常進版為 **`v004`**。
- **R0 雙核核定**：`docs/LAW-SPEC.md` 通過獨立第二方官方法源與 5 筆手算覆核（含 S1–S8 法源與函釋），`node tools/check-law-spec.mjs tw-labor-audit --require-r0-verified` **PASS**（`r0Status: R0-VERIFIED`, 8 source URLs, 5 spot checks, 0 errors）。
- **2026–2027 雙年度規則集**：新增 `tw-labor-2027`（民國 116 年最低工資月薪 **NT$30,900**、時薪 **NT$205**，勞動條 2 字第 1150148692 號公告，`2027-01-01` 生效），保留 `tw-labor-2026`（NT$29,500／NT$196）支援歷史對帳切換，`reviewDue: 2027-12-31`。
- **法定預設倍率修正（`implementation-bug`）**：預設 `multiplierMode` 由 `'decimal'` 修正為法定精確分數 **`'exact'`（`4/3 · 5/3 · 8/3`）**，同時保留 `'decimal'`（`1.34 / 1.67 / 2.67`）一鍵切換與舊紀錄相容。
- **同位取代與單庫自足（`calculator-kit v1.1.0`）**：
  - 產出 `calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/{descriptor.json,calculator-kit.lock.json,calc-kit.css,runtime/*.mjs}`、`tools/oracles/index.json`（14 筆獨立 Oracle）與 `tools/batch-{profile.json,probes.mjs}`（6 項 R230 探針）。
  - 核心工資/最低工資檢核、加班費（`BigInt` 共分母一次 `CEIL`）、週年制特休當年度/累計/未休折現、新制資遣費與預告工資全數由 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)` 驅動；含頭含尾年資換算與曆年制逐年折算表保留於 `labor-engine.js`（零功能閹割，並已投遞共用母版缺口提案 **`R287`**、`R288`）。
  - **保留 `tw-labor-audit.state.v1` 儲存鍵及 v003 `TW-LABOR-AUDIT-P0-001` 防覆寫鎖定機制**。
- **評審團 2.1 修繕紀錄（Round 1 `87` → Round 2 **`94 / 100`**，0 P0/P1/P2）**：
  - 修復特休「曆年制」最後一年未切齊 `effectiveEnd` 截止日之 `P1` 誤導問題（`labor-engine.js`、`app.js` 補 `.toFixed(2)` 與回歸測試）。
  - 優化手機 `390×844` 首屏結構（單行工具列＋`result-card` 置頂，即時金額完整落於首屏）與桌機 `1280×800` 雙欄平衡（右欄直疊結果＋累計明細、`1.34 / 1.67 / 2.67` 單行不折行、成對全半形括號、`#toastUndoBtn` 升為 `44px`）。
- **本機驗證結果（全綠）**：
  - `node tools/prepare-preview.mjs`：`Preview v004`（`offline.html` 已重建）
  - `node --test tools/verify.mjs`：**23 / 23 PASS**
  - `node tools/verify-calc-app.mjs tw-labor-audit --require-law-spec --smoke`：**PASS**（14 Oracle、6 R230 probes、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）
  - 獨立 2,000 組三方對拍（舊引擎 × `CalculatorKit` × 獨立 `BigInt` Oracle）：**0 差異**、跨期（`2025-12-31` / `2028-01-01`）正確阻斷、突變注入 100% 攔截
  - 無頭 Chrome CDP E2E：`TW-LABOR-AUDIT-P0-001` 雙頁交換順序（NT$402 + NT$653 = **NT$1,055**）、`state.v1` 無損遷移與回退相容（`legacy-0` 保留＋新增 `NT$867`）、2026/2027 切換、Case 3 `NT$2,534`、`file://offline.html` `NT$400`、手機頂列 `<= 56px` 零溢位
  - 獨立評審團 2.1 雙端 6 張截圖實評：**`94 / 100`**（0 P0 / 0 P1 / 0 P2；R105/R110/R053/R099/R203 全綠）
  - 尚未驗實機（iOS/Android Safari/Chrome 真機 PWA 與讀屏器）。
- **共用規範提案**：`R287`（`date.tenure` 支援 `includeEnd` 與 `date.addDays`）、`R288`（L2 週年制／曆年制區間重疊折算模組）。
