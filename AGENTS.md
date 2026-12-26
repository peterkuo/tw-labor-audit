# tw-labor-audit 專案規則

此為獨立的 GitHub Pages 純靜態 Web App「勞基法加班特休資遣驗算（Taiwan Labor Law Pay & Severance Audit）」。先讀共用庫 `../webapp-kit/AGENTS.md` 及其共用章節，或本專案快照 `docs/WEBAPP-RULES.md`。本專案的具體例外與地區定位優先。用繁體中文（台灣）溝通。

## 地區分類與介面語系豁免

- **類別與地區代碼**：依 `../webapp-kit/languages.md` 與 `publishing.md`，本專案屬 **(A) 類硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`TW`**，於 `webApps` 公開清單須標記 `data-region="TW"`。
- **Beta 期語系範圍**：依 `languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，目前 Beta（`v001 · Beta`）產品內文 UI **只做目標國母語（`zh-TW`）＋英文（`en`）**，其餘瀏覽器首選語系安全回退至 `en`；公開清單 `tools/directory-names.json` 則維持完整 18 語系簡短名稱並註明適用台灣，供 `webApps` 批次收錄。
- **法規與年度常數基準**：預設依據中華民國《勞動基準法》（第 16、24、32、38、39 條）、《勞工退休金條例》（第 12 條）及勞動部公告 **2026 年（民國 115 年）最低工資（月薪 NT$29,500、時薪 NT$196）**，並於主畫面與「？」說明明確標示「僅供本機試算參考，非正式法律／稅務意見」。

## 施工與發布守則

- 每次施工先依共用開工流程檢查規範更新，取鎖後再寫入檔案；依固定順序讀取 `AGENTS.md` → `docs/HANDOFF.md` → `docs/KNOWLEDGE.md`。
- 本機修改後執行 `node tools/prepare-preview.mjs` 準備版號與 `offline.html`，並通過 `node --test tools/verify.mjs`、共用庫 `node ../webapp-kit/tools/stability-lint.mjs tw-labor-audit` 與 `node ../webapp-kit/tools/stability-smoke.mjs tw-labor-audit`。
- 本專案預設 `v001` 首發階段顯示低調的 `v001 · Beta by TaiOne`（`version.js` 維持 `const RELEASE = 'v001';`）；日後拍板移除 `Beta` 轉正前須補齊完整 18 語系 UI 並通過 5 角色黑盒假人驗貨（`PERSONA-QA.md`）。
- 嚴格保持零外部執行期 CDN、零上傳隱私（`localStorage` 僅用 `getItem`/`setItem`/`removeItem` 搭配 `try/catch` 與 `schemaVersion`），且不將薪資數值寫入網址參數或 GoatCounter 統計。
