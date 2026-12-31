# LAW-SPEC — `tw-labor-audit` (`TW` 2026–2027)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `tw-labor-audit`
- **Primary Model / Region**: `A+C+D` (`M-TW-LABOR`) · `TW` (`timeZone`: `Asia/Taipei`)
- **Active Law Window**: `2026-01-01` to `2027-12-31` (`reviewDue`: `2027-12-31`)
- **R0 Status**: `R0-VERIFIED`（Checked At: `2027-01-01`）
- **Rule pin**:
  - `tw-labor-2026` (`2026-01-01` to `2026-12-31`, `toExclusive: 2027-01-01`): 民國 115 年最低工資（月薪 NT$29,500、時薪 NT$196，民國 114 年 10 月 21 日勞動條 2 字第 1140148807 號公告）＋勞基法第 16、24、32、38、39 條＋勞基法施行細則第 24、24-1 條＋勞退條例第 12 條。
  - `tw-labor-2027` (`2027-01-01` to `2027-12-31`, `toExclusive: 2028-01-01`): 民國 116 年最低工資（月薪 NT$30,900、時薪 NT$205，民國 115 年 10 月 16 日勞動條 2 字第 1150148692 號公告，2027-01-01 生效）＋同上母法與施行細則條文（未修法）。
  - 產品差異與離線快照指紋：僅釘選於本案 `LAW_META`、`tools/calculator-kit/descriptor.json` 與 `tools/calculator-kit/calculator-kit.lock.json`，不反寫共用庫；缺證、跨期（`< 2026-01-01` 或 `>= 2028-01-01`）時停止受影響計算並撤回衍生輸出。
- **Review**: 編製方（`codex-law-backfill`、`pilot-a-tw-labor-audit`）與獨立唯讀第二方 R0 覆核方（未讀取 `labor-engine.js`、`app.js` 或任何 descriptor／oracle 檔）已分別查核官方法源 HTTP 200 原文、行政函釋與 5 筆獨立手算算例；第二方覆核建議之 4 項法源函釋與 3 項口徑揭露均已全數補入 §2–§3，無未決爭議。

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | 勞動部《歷年最低工資／基本工資調整》（母法《最低工資法》第 13 條第 1 項）：114 年 10 月 21 日勞動條 2 字第 1140148807 號公告（NT$29,500／NT$196）與 115 年 10 月 16 日勞動條 2 字第 1150148692 號公告（NT$30,900／NT$205） | `2026-01-01` – `2026-12-31`（115年） / `2027-01-01` –（116年） | `in-force` | https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016/post |
| S2 | 全國法規資料庫《勞動基準法》（`pcode=N0030001`）第 16、24、32、38、39 條 | 現行有效 | `in-force` | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0030001 |
| S3 | 全國法規資料庫《勞工退休金條例》（`pcode=N0030020`）第 12 條 | 現行有效 | `in-force` | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0030020 |
| S4 | 勞動部官方試算系統（資遣費試算表／特別休假日數試算系統／加班費試算系統） | 現行有效 | `in-force` | https://calcr2.mol.gov.tw/ |
| S5 | 勞動部《基本（最低）工資的意義》說明頁 | 現行有效 | `in-force` | https://www.mol.gov.tw/1607/28162/28166/28180/99861/28188/29025/post |
| S6 | 全國法規資料庫《勞動基準法施行細則》（`pcode=N0030002`）第 24 條（週年制／曆年制）與第 24-1 條第 2 項第 1 款第 2 目（月薪制一日工資 `月薪 ÷ 30`） | 現行有效 | `in-force` | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0030002 |
| S7 | 勞動部 105 年 12 月 21 日勞動條 2 字第 1050030466 號書函（休息日第 9–12 小時另加給 `2又2/3` = `8/3` 倍） | 現行有效 | `in-force` | https://www.mol.gov.tw/1607/28162/28166/28180/81521/81707/post |
| S8 | 行政院勞工委員會 87 年 9 月 14 日台 87 勞動二字第 039675 號函（及內政部（75）台內勞字第 434652 號函）：國定假日 8 小時內加發 1 日工資，逾 8 小時依勞基法第 24 條第 1 項加給 | 現行有效 | `in-force` | https://www.mol.gov.tw/1607/28162/28166/28180/81521/81707/post |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds
- **最低工資（S1）**：
  - `tw-labor-2026`（`2026-01-01` – `2026-12-31`）：每月 **NT$29,500**、每小時 **NT$196**。
  - `tw-labor-2027`（`2027-01-01` – `2027-12-31`）：每月 **NT$30,900**、每小時 **NT$205**。
- **工資換算基準（S2/S4/S6）**：月薪制平日每小時工資額 = `月薪 ÷ 240`；一日工資 = `月薪 ÷ 30`；時薪制一日工資 = `時薪 × 8`。
- **加班費法定倍率（勞基法第 24、39 條，S2/S7/S8）**：
  - **平日延長工時（`weekday`）**：前 2 小時 `× 4/3`（1 又 1/3）；第 3–4 小時及逾 4 小時提示段 `× 5/3`（1 又 2/3）。逾 4 小時觸發第 32 條單日總工時 12 小時上限警示（每月 46h／54h 上限非本單日試算範圍）。
  - **休息日（`restday`）**：月薪制本薪已含於月薪，第 1–2 小時另加給 `× 4/3`；第 3–8 小時另加給 `× 5/3`；第 9–12 小時及逾 12 小時提示段依 S7 函釋另加給 `× 8/3`（2 又 2/3）。時薪制依同一 `4/3 · 5/3 · 8/3` 級距倍率計算加給口徑；逾 12 小時觸發警示。
  - **國定假日（`holiday`，第 39 條＋S8 函釋）**：月薪制 8 小時內一律加發 1 日工資（`8 × hourly`）；時薪制 8 小時內按實際時數加倍發給（`2 × hours × hourly`）；第 9–10 小時 `× 4/3`；第 11–12 小時及逾 12 小時提示段 `× 5/3`。逾 12 小時觸發警示。
- **特別休假法定日數（勞基法第 38 條，S2）**：
  - 滿 6 個月以上未滿 1 年：3 日；滿 1 年未滿 2 年：7 日；滿 2 年未滿 3 年：10 日；滿 3 年未滿 5 年：每年 14 日；滿 5 年未滿 10 年：每年 15 日；滿 10 年以上：每一年加給 1 日，加至 30 日為止（`min(30, 15 + Y - 9)`）。
- **法定預告期間（勞基法第 16 條，S2）**：
  - 未滿 3 個月：0 日（依第 16 條條文反面解釋，未強制規定預告）；3 個月以上未滿 1 年：10 日；1 年以上未滿 3 年：20 日；3 年以上：30 日。預告期間每週有薪謀職假上限 2 日。
- **新制資遣費（勞工退休金條例第 12 條，S3/S4）**：
  - 每滿 1 年發給 `0.5` 個月平均工資，未滿 1 年按比例計給（`年 + (月 + 日 ÷ 30) ÷ 12`），最高以 `6` 個月平均工資為限。契約終止後 30 日內發給。

### 3.2 Formula, Calculation Order & Statutory Rounding
- **法定預設倍率與實務近似選項區隔**：
  - **法定標準（預設 `multiplierMode = 'exact'`）**：精確分數 `4/3 · 5/3 · 8/3`，單一公分母（月薪 `240 × 300 × 100 = 7,200,000`；時薪 `1 × 300 × 100 = 30,000`）以 `BigInt` 精確加總後一次 `CEIL` 無條件進位至整數新台幣（避免浮點誤差且不低於法定最低標準）。
  - **實務近似選項（非強制，保留供對帳比對 `multiplierMode = 'decimal'`）**：`1.34 / 1.67 / 2.67`（高於法定分數底線，屬台灣人資常見進位近似慣例，非條文原文；明確標示區別並保留選擇權）。
- **特休未休折現（S6）**：`unusedDays = max(0, anniversaryTotalDays - usedDays)`，`cashOut = CEIL(unusedDays × dailyWage)`（單位：整數新台幣；累計總天數依 `anniversaryTotalDays` 供核對）。
- **新制資遣費與未足預告工資**：
  - `molDays30 = Y × 360 + M × 30 + D`；`effMolDays30 = min(molDays30, 4320)`（`4320 = 6 × 720` = 12 年上限）。
  - `severancePay = CEIL(avgMonthlyWage × effMolDays30 ÷ 720)`。
  - `shortNoticeDays = max(0, statutoryNoticeDays - actualNoticeDays)`；`noticePay = CEIL(avgMonthlyWage × shortNoticeDays ÷ 30)`。
- **在職期間年資計算（台灣實務與勞動部標準，S4）**：到職日至最後工作日採**含頭含尾**（`effectiveEnd = endDate + 1 天`），故 `2024-01-01` 至 `2024-12-31` 正好滿 `1 年 0 月 0 日`。
- **曆年制逐年折算（S6 施行細則第 24 條，非官方替代最低權利）**：僅作對照參考，契約終止時總給假不得低於週年制法定總天數。
- **已定案實務口徑與替代見解差異揭露（非未決爭議）**：
  1. **尾數進位方向（`CEIL` vs `HALF_UP`）**：法條僅規定「以上」，本工具一律採 `CEIL` 無條件進位至整數新台幣以確保絕不低於法定底線；部分實務採四捨五入至元（如 Case 3 `2,533.33` → `NT$2,533` vs 本工具 `NT$2,534`）。
  2. **資遣費畸零年資折算（`30/12` vs `總天數/365`）**：本工具採與勞動部官方範例一致之 `年 + (月 + 日 ÷ 30) ÷ 12`（即 `molDays30 ÷ 720`）；部分工具改用實際日數 `÷ 365`，非整月案件會有數十元差異（如 `3y6m` 以 `184/365` 計算約差 `NT$86`）。
  3. **行政函釋與逾 12h 警示段性質**：休息日第 9–12h `8/3`（S7）及國定假日逾 8h `4/3 · 5/3`（S8）均出自現行有效行政函釋而非母法單條字面；逾 12h 提示段僅供非法超時之警示試算（天災事變第 32 條第 4 項加倍已於 §3.3 排除）。

### 3.3 Eligibility, Exceptions & Exclusions
- 本工具**僅適用**中華民國《勞動基準法》一般工時與勞退新制；**不涵蓋**變形工時（2/4/8 週）、責任制（第 84-1 條）、每月加班總時數上限（46h／54h／3 個月 138h）、天災事變（第 32 條第 4 項／第 40 條加倍並補休）、勞退舊制（勞基法第 17 條／第 55 條）及薪資代扣稅保費。
- 離職日／結算日早於到職日、負數工資或非法日期均阻斷計算並撤回衍生結果。
- 2026-01-01 以前或 2028-01-01 以後之最低工資不在釘選規則集範圍內，依 R274 拒算並撤回輸出，不自動套用相鄰年度。

---

## 4. Independent Ground-Truth Spot Checks（5 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text & administrative rulings BEFORE coding:

1. **Case 1 (2026 vs 2027 最低工資切換邊界)**: `monthlyWage=29500` 在 `evaluationDate=2026-12-31` → `minMonthlyWage=29500`、`belowMinimum=false`（合規）；同一月薪 `29500` 在 `evaluationDate=2027-01-01` → `minMonthlyWage=30900`、`belowMinimum=true`（低於 116 年法定最低月薪）；`monthlyWage=30900` 在 `2027-01-01` → `belowMinimum=false` = **2026 合規 / 2027 不合規**（S1）。
2. **Case 2 (NT$48,000 月薪平日延長 3 小時，精確分數倍率)**: `hourly = 48000 / 240 = 200`；前 2h `200 × (4/3) × 2 = 1600/3`；第 3h `200 × (5/3) × 1 = 1000/3`；合計 `2600/3 = 866.6666...` → `CEIL` = **`NT$867`**（對照 `decimal` 近似為 `536 + 334 = NT$870`）（S2 第 24 條）。
3. **Case 3 (NT$48,000 月薪休息日 8 小時，精確分數倍率)**: `hourly = 200`；前 2h `200 × (4/3) × 2 = 1600/3`；第 3–8h `200 × (5/3) × 6 = 6000/3`；合計 `7600/3 = 2533.3333...` → `CEIL` = **`NT$2,534`**（對照 `decimal` 近似為 `536 + 2004 = NT$2,540`）（S2 第 24 條）。
4. **Case 4 (特休年資滿 5 年與滿 15 年，含累計與折現)**: 滿 `5 年` 當年度法定 **`15` 天**（累計 `3 + 7 + 10 + 14 + 14 + 15 = 63` 天）；滿 `15 年` 當年度法定 `min(30, 15 + 15 - 9) =` **`21` 天**（累計 `123 + (16+17+18+19+20+21) = 234` 天）；滿 `24 年` 累計 `468` 天、滿 `25 年` 累計 `498` 天。以月薪 `NT$36,000`（日薪 `1,200`）計，滿 `1 年`（本工具累計期次 `3 + 7 = 10` 天）已休 `3` 天 → 未休 `7 × 1200 =` **`NT$8,400`**（S2 第 38 條、S6 施行細則第 24-1 條）。
5. **Case 5 (新制資遣費 14 年上限與 3 年 6 個月比例計算＋預告工資)**: 月薪 `NT$48,000`、年資 `14 年 0 月 0 日` → `14 × 0.5 = 7.0 > 6.0` → 封頂 `6.0000` 個月 × `48000` = **`NT$288,000`**（預告 `30` 天）；月薪 `NT$42,000`、年資 `3 年 6 月 0 日`（`2023-07-01` 至 `2026-12-31` 含頭含尾）→ `3.5 × 0.5 = 1.7500` 個月 × `42000` = **`NT$73,500`**，未預告 `30` 天工資 = **`NT$42,000`**（S2 第 16 條、S3 第 12 條、S4）。

---

## 5. Uncertainties & Open Questions
- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| 2026-12-31 | Initial R0 baseline (2026 min wage NT$29,500/NT$196, Art. 24/38/16, LPA Art. 12) | `verified-enacted-in-force` | S1, S2, S3, S4 | Codex backfill drafted 2026 spec and 5 independent spot checks. |
| 2026-12-31 | Legacy default `multiplierMode` was `'decimal'` (`1.34/1.67/2.67`) instead of exact statutory fractions (`4/3, 5/3, 8/3`) | `implementation-bug` | S2 (Art. 24) | Confirmed implementation bug diverging on Cases 2–3 (NT$870 vs NT$867, NT$2,540 vs NT$2,534); fixed default to `'exact'` while keeping `'decimal'` option for parity. |
| 2027-01-01 | 116年（2027）最低工資調整（2026-10-16 勞動條2字第1150148692號公告，2027-01-01 生效：月薪 NT$30,900、時薪 NT$205）＋補入 S6/S7/S8 函釋與施行細則 | `verified-enacted-in-force` | S1–S8 | Dual-verified independently (no engine/app read by verifier); marked `R0-VERIFIED` and cleared for Stage 2 migration. |
