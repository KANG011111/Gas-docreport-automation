# 部署指南

本指南將引導你完成演出工作日誌系統的完整部署流程。

## 📋 部署檢查清單

- [ ] Google Apps Script 專案建立
- [ ] 程式碼檔案上傳
- [ ] 設定試算表建立
- [ ] 索引試算表建立
- [ ] Google Docs 模板建立
- [ ] 資料夾結構建立
- [ ] 權限設定
- [ ] Web App 部署
- [ ] 功能測試

## 🚀 逐步部署流程

### 步驟 1: 建立 Apps Script 專案

1. 前往 [Google Apps Script](https://script.google.com)
2. 點擊「新專案」
3. 將專案重新命名為「演出工作日誌系統」
4. 設定專案設定：
   - 時區：`Asia/Taipei`
   - 資訊清單檔案：確保 `appsscript.json` 正確設定

### 步驟 2: 上傳程式碼檔案

按順序建立以下檔案並複製對應內容：

1. **appsscript.json** - 專案設定檔
2. **Code.gs** - 主程式邏輯
3. **Config.gs** - 設定與工具函式
4. **DocumentProcessor.gs** - 文件處理功能
5. **IndexManager.gs** - 索引管理功能
6. **ErrorHandler.gs** - 錯誤處理與驗證
7. **test_script.gs** - 測試腳本
8. **index.html** - 主頁面 HTML
9. **styles.html** - CSS 樣式檔案
10. **scripts.html** - JavaScript 腳本

### 步驟 3: 建立設定試算表

1. 建立新的 Google 試算表，命名為「演出日誌_設定」
2. 建立以下工作表並填入資料：

#### VENUES 工作表
```
value   | label
--------|------
THEATER | 戲劇院
EXP     | 實驗劇場
CONCERT | 音樂廳
RECITAL | 演奏廳
```

#### DUTY_ROSTER 工作表
```
order | dept   | name   | default_shift
------|--------|--------|---------------
1     | 燈光組 | 李惟綱 | P2P
2     | 音響組 | 王小明 | P1
3     | 舞台組 | 陳大華 | P2
```

#### DUTY_EVENTS 工作表
```
group | event_label    | alias
------|----------------|------------
系統  | 開系統／彩排   | 開系統,彩排
系統  | 關系統         | 關機
流程  | Light Checking | LC,燈光檢查
流程  | 觀眾進場       | 進場
流程  | 演出           | 正式演出
```

#### TEMPLATES 工作表
```
template_key | doc_id
-------------|-------
default      | [待填入]
```

#### FOLDERS 工作表
```
key            | year | month | folder_id
---------------|------|-------|----------
root_folder_id |      |       | [待填入]
```

#### SETTINGS 工作表
```
key              | value
-----------------|-------
time_granularity | 15
max_duty_rows    | 8
timezone         | Asia/Taipei
```

### 步驟 4: 建立 Google Docs 模板

1. 建立新的 Google 文件
2. 按照以下格式設定內容（包含占位符）：

```
演出部技術組演出工作日誌

演出場地: <<VENUE>>                    日期: <<DATE_ROC>> <<WEEKDAY>>

節目資訊:
早場: 節目名稱: <<AM_TITLE>>    演出單位: <<AM_GROUP>>
午場: 節目名稱: <<NOON_TITLE>>  演出單位: <<NOON_GROUP>>
晚場: 節目名稱: <<PM_TITLE>>    演出單位: <<PM_GROUP>>

值勤人員 Call班時間:
[建立表格，包含以下占位符]
組別: <<DUTY_1_DEPT>> 到 <<DUTY_8_DEPT>>
姓名: <<DUTY_1_NAME>> 到 <<DUTY_8_NAME>>
班別: <<DUTY_1_SHIFT>> 到 <<DUTY_8_SHIFT>>
Call班起訖: <<DUTY_1_CALL>> 到 <<DUTY_8_CALL>>
午間休息: <<DUTY_1_LUNCH>> 到 <<DUTY_8_LUNCH>>
晚間休息: <<DUTY_1_DINNER>> 到 <<DUTY_8_DINNER>>

值勤說明:
<<DUTY_NOTES>>

異常狀況說明:
團隊執行: <<INCIDENT_TEAM>>
場館執行: <<INCIDENT_VENUE>>

本日處理行政業務:
<<ADMIN_TASKS>>

單位主管簽注意見:
<<MANAGER_SIGN>>
```

3. 複製文件 ID（從網址取得）
4. 將 ID 填入 TEMPLATES 工作表的 doc_id 欄位

### 步驟 5: 建立資料夾結構

1. 在 Google Drive 建立歸檔用資料夾
2. 複製資料夾 ID
3. 將 ID 填入 FOLDERS 工作表的 folder_id 欄位

### 步驟 6: 設定權限

#### 試算表權限
- 設定為「組織內的任何人都可編輯」或指定編輯者名單

#### 模板文件權限
- 設定為「組織內的任何人都可檢視」
- Apps Script 執行帳號需要編輯權限

#### 資料夾權限
- 設定為「組織內的任何人都可檢視」
- Apps Script 執行帳號需要編輯權限

### 步驟 7: 部署 Web App

1. 在 Apps Script 專案中點擊「部署」
2. 選擇「新增部署作業」
3. 設定部署參數：
   - **類型**: 網頁應用程式
   - **執行身分**: 我
   - **具有存取權的使用者**: [你的組織網域]
4. 點擊「部署」
5. 複製 Web App URL

### 步驟 8: 執行測試

在 Apps Script 編輯器中執行以下測試：

```javascript
// 健康檢查
healthCheck()

// 完整測試
runAllTests()
```

檢查執行日誌，確保所有測試通過。

## 🔧 常見問題排除

### 1. 權限錯誤

**問題**: 無法存取試算表或文件
**解決**: 檢查檔案權限設定，確保 Apps Script 執行帳號有適當權限

### 2. 模板占位符錯誤

**問題**: PLACEHOLDER_MISSING 錯誤
**解決**: 檢查 Google Docs 模板中的占位符是否完整，格式為 `<<PLACEHOLDER>>`

### 3. 資料夾不存在

**問題**: FOLDER_MISSING 錯誤
**解決**: 檢查 FOLDERS 工作表中的 folder_id 是否正確

### 4. 設定檔讀取失敗

**問題**: 找不到設定檔
**解決**: 確認試算表名稱為「演出日誌_設定」且包含所有必要工作表

## 📊 驗證部署成功

### 功能檢查清單

- [ ] Web App 頁面正常載入
- [ ] 場地下拉選單有資料
- [ ] 值勤人員表格正常顯示
- [ ] 值勤說明可新增項目
- [ ] 預覽功能正常運作
- [ ] 正式出檔功能正常（建議用測試資料）
- [ ] 索引記錄正確寫入

### 效能檢查

- [ ] 頁面載入時間 < 5 秒
- [ ] 預覽產生時間 < 3 秒
- [ ] 文件產生時間 < 10 秒

## 🚀 上線準備

### 1. 生產環境設定

- 更新 VENUES 為實際場地清單
- 更新 DUTY_ROSTER 為實際值勤人員名單
- 設定真實的歸檔資料夾結構

### 2. 用戶培訓

- 提供 Web App URL 給使用者
- 進行功能說明與操作示範
- 建立使用手冊或操作影片

### 3. 監控與維護

- 定期檢查 Apps Script 執行日誌
- 監控 API 配額使用狀況
- 備份重要設定檔案

## 📈 後續擴展

### V2 功能規劃

- 個人常用事件清單
- 批次出檔功能
- 自動 PDF 轉換
- Email/Slack 通知整合
- 多模板支援
- 角色權限管理

### 整合建議

- 與現有 HR 系統整合值勤人員資料
- 與行事曆系統整合演出排程
- 與設備管理系統整合技術需求

---

## 📞 技術支援

如遇部署問題，請檢查：

1. **Apps Script 控制台日誌**：查看詳細錯誤訊息
2. **權限設定**：確保所有檔案具備適當權限
3. **網域安全性**：檢查組織的 Google Workspace 安全性設定
4. **API 配額**：確認未超出 Google API 使用限制

完成部署後，系統即可投入使用。建議先以測試資料進行幾次完整的操作流程驗證，確保所有功能正常運作。