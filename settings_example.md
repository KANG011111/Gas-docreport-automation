# 設定試算表結構範例

建立名為「演出日誌_設定」的 Google 試算表，包含以下工作表：

## 1. VENUES 工作表（場地清單）

| value | label |
|-------|-------|
| THEATER | 戲劇院 |
| EXP   | 實驗劇場 |
| CONCERT | 音樂廳 |
| RECITAL | 演奏廳 |

## 2. DUTY_ROSTER 工作表（固定值勤人員名單）

| order | dept | name | default_shift |
|-------|------|------|---------------|
| 1 | 燈光組 | 李惟綱 | P2P |
| 2 | 音響組 | 王小明 | P1 |
| 3 | 舞台組 | 陳大華 | P2 |
| 4 | 技術組 | 林志明 | P1P |
| 5 | 後台組 | 張美麗 | P2 |
| 6 | 前台組 | 劉小芳 |  |
| 7 | 安全組 | 黃大偉 | P1 |
| 8 | 清潔組 | 吳小玉 |  |

## 3. DUTY_EVENTS 工作表（值勤說明事件）

| group | event_label | alias |
|-------|-------------|-------|
| 系統 | 開系統／彩排 | 開系統,彩排 |
| 系統 | 關系統 | 關機,系統關閉 |
| 流程 | Light Checking | LC,燈光檢查 |
| 流程 | Sound Check | SC,音響檢查 |
| 流程 | 觀眾進場 | 進場 |
| 流程 | 觀眾離場 | 離場,散場 |
| 流程 | 演出 | 正式演出,表演 |
| 流程 | 中場休息 | 休息,暫停 |
| 協調 | 廠商協調 | 廠商,外包 |
| 協調 | 團隊會議 | 會議,討論 |
| 協調 | 緊急處理 | 緊急,突發 |

## 4. TEMPLATES 工作表（模板索引）

| template_key | doc_id |
|--------------|--------|
| default | YOUR_TEMPLATE_DOCUMENT_ID |

> 注意：doc_id 需要替換為實際的 Google Docs 文件 ID

## 5. FOLDERS 工作表（歸檔資料夾）

| key | year | month | folder_id |
|-----|------|-------|-----------|
| root_folder_id |  |  | YOUR_ROOT_FOLDER_ID |
| 2024_01 | 2024 | 1 | YOUR_MONTHLY_FOLDER_ID |
| 2024_02 | 2024 | 2 | YOUR_MONTHLY_FOLDER_ID |

> 注意：folder_id 需要替換為實際的 Google Drive 資料夾 ID

## 6. SETTINGS 工作表（全域設定）

| key | value |
|-----|-------|
| time_granularity | 15 |
| empty_policy | render_empty_as_(無) |
| max_duty_rows | 8 |
| max_duty_notes | 50 |
| timezone | Asia/Taipei |
| default_template | default |

---

# 索引試算表結構

建立名為「演出日誌_索引」的 Google 試算表，包含以下欄位：

## 索引工作表

| 欄位名稱 | 說明 | 範例 |
|----------|------|------|
| date_iso | ISO 日期格式 | 2024-09-21 |
| date_roc | 民國日期格式 | 114/09/21 |
| weekday | 星期 | 星期日 |
| venue | 場地名稱 | 實驗劇場 |
| am_title | 早場節目名稱 | 晨光音樂會 |
| am_group | 早場演出單位 | 市立交響樂團 |
| noon_title | 午場節目名稱 | 親子劇場 |
| noon_group | 午場演出單位 | 兒童劇團 |
| pm_title | 晚場節目名稱 | 永動城市（未竟篇章） |
| pm_group | 晚場演出單位 | 外・滯留島舞蹈劇場 |
| duty_count | 值勤人員數量 | 5 |
| doc_url | 文件連結 | https://docs.google.com/document/d/... |
| created_by | 建立者 | user@example.com |
| created_at | 建立時間 | 2024-09-21 14:30:25 |

## 建立步驟

1. **建立設定試算表**：
   - 新增 Google 試算表，命名為「演出日誌_設定」
   - 建立上述 6 個工作表
   - 填入範例資料（記得更新實際的 doc_id 和 folder_id）

2. **建立索引試算表**：
   - 新增 Google 試算表，命名為「演出日誌_索引」
   - 設定標題列，系統會自動建立記錄

3. **建立 Google Docs 模板**：
   - 按照 template_example.md 的格式建立文件
   - 複製文件 ID 到 TEMPLATES 工作表

4. **設定 Google Drive 資料夾**：
   - 建立歸檔用的資料夾結構
   - 複製資料夾 ID 到 FOLDERS 工作表

5. **部署 Apps Script**：
   - 將所有 .gs 和 .html 檔案上傳到 Apps Script 專案
   - 設定執行權限
   - 部署為 Web App

## 權限設定

- **試算表權限**：設定為編輯者可存取
- **資料夾權限**：設定為編輯者可存取
- **Web App 權限**：設定為網域內使用者可執行
- **執行身分**：以擁有者身分執行