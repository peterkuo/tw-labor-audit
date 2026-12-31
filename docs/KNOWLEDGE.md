# tw-labor-audit 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `tw-labor-audit` 專案專屬知識（純標準 Markdown、隨專案 Git 保存；≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓台灣勞工與人資在手機或電腦 10 秒內完成加班費、週年／曆年制特休折現與新制資遣費預告期驗算，並匯出乾淨的核對圖卡，全程本機運算零上傳。

### 🏛️ 不可動憲法原則
- 屬 **(A) 類硬地區限定 App（`TW`）**，所有公式、法條與最低工資（2026 年 115 年：月薪 `NT$29,500`、時薪 `NT$196`；2027 年 116 年：月薪 `NT$30,900`、時薪 `NT$205`，詳見 `docs/LAW-SPEC.md` `R0-VERIFIED`）均須明註來源並附「僅供本機試算參考，非正式法律／稅務意見」免責聲明。
- Beta 期 UI 只提供 `zh-TW` ＋ `en`（其餘語系回退 `en`），但 `tools/directory-names.json` 須維持 18 語系並註明台灣。
- 嚴守無印極簡品味（`TASTE.md`）：零廉價 emoji 按鈕、等寬數字 `tabular-nums` 防抖動、零外部 CDN、單檔離線 `offline.html` 完整可用。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Audits Taiwan overtime pay (weekday 1.34/1.67, rest day 1.34/1.67/2.67, holiday), anniversary vs calendar annual leave cash-out, and new-system severance + notice period with an exportable check card.」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜`offline.html` 與歷史版本隔離限制｜`tools/history.mjs` 的 `fixedHTML()` 會檢查封存單檔內不能出現任何 `href=`、`src=`（僅放行 `#feedback`），且 `localStorage` 只允許 `getItem`/`setItem`/`removeItem` 字面呼叫｜因此動態建立下載連結必須用 `setAttribute('href', ...)`、線上目錄連結由 `site.js` 動態附加，不可在 `app.js` 寫 `.href =` 或 `localStorage.clear()`。
- `2026-12-26`｜加班費進位與倍率模式｜實務有 `1.34/1.67/2.67` 與勞動部精確分數 `4/3·5/3·8/3` 兩種口徑，且勞檢要求不得無條件捨去｜內建雙模式一鍵切換並採無條件進位至整數（減 `1e-9` 避開浮點誤差）。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策（為何這樣做）
- `2026-12-26`｜三頁籤共用工資基準＋共享匯出列｜避免首屏垂直堆疊過長，讓手機 `390×844` 首屏即見輸入與即時結果，且全頁只有一顆主強調色 CTA（匯出核對圖卡 PNG）。

### 踩坑與解法（防重踩）
- `2026-12-26`｜在職期間「最後工作日」採含頭含尾（`effectiveEnd = endDate + 1d`）｜`2024-01-01` 至 `2024-12-31` 正好滿 1 年 0 月 0 日，符合台灣勞資實務與勞動部特休／資遣年資認定。
- `2027-01-01`｜曆年制特休折算最後一年必須切齊 `effectiveEnd`｜若整合至當年 `12-31`，會把未來尚未發生的天數計入，與只算到 `effectiveEnd` 的週年制比較會出現假 `0 天` 補差；已於 `labor-engine.js` 夾擠 `yEndExcl = y === endYear ? effectiveEnd : ...` 並統一顯示 2 位小數。
- `2027-01-01`｜`calculator-kit` 邊界與 `R287`/`R288`｜母版 `date.tenure` 尚無 `includeEnd: true` 與 `date.addDays`，且無 L2 曆年制變長年份重疊折算模組；本案採純 L1 `descriptor.json`（`BigInt` 共分母精確分數＋閉式特休累計）驅動全部核心金額，含頭含尾年資與曆年制明細表留於 `labor-engine.js` 零功能閹割。
- `2027-01-01`｜法定預設倍率修正｜依《勞基法》第 24 條及 `docs/LAW-SPEC.md` `R0-VERIFIED`，預設 `multiplierMode` 由 `'decimal'`（實務近似）改為 `'exact'`（法定精確分數 `4/3 · 5/3 · 8/3`），並完整保留 `'decimal'` 切換鈕與舊紀錄相容。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不將薪資或日期寫入網址參數與 GoatCounter｜保護使用者隱私，避免薪資個資殘留於瀏覽歷史或統計。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
