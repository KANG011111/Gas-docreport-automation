# 專案設定指南

## 部署前必要設定

在使用此專案前，您需要替換以下檔案中的占位符為實際的 Google Drive 資源 ID：

### 1. Code.gs
將 `YOUR_TEMPLATE_DOCUMENT_ID` 替換為您的 Google Docs 模板 ID

### 2. test_script.gs
替換以下占位符：
- `YOUR_SETTINGS_SPREADSHEET_ID` - 設定試算表 ID
- `YOUR_TEMPLATE_DOCUMENT_ID` - 模板文件 ID
- `YOUR_ARCHIVE_FOLDER_ID` - 歸檔資料夾 ID

### 3. permission_test.html
替換測試頁面中的資源連結：
- `YOUR_SETTINGS_SPREADSHEET_ID` - 設定試算表 ID
- `YOUR_TEMPLATE_DOCUMENT_ID` - 模板文件 ID
- `YOUR_ARCHIVE_FOLDER_ID` - 歸檔資料夾 ID

### 4. settings_example.md
參考範例檔案建立您的實際設定試算表，並替換：
- `YOUR_TEMPLATE_DOCUMENT_ID` - 模板文件 ID
- `YOUR_ROOT_FOLDER_ID` - 根資料夾 ID
- `YOUR_MONTHLY_FOLDER_ID` - 月份資料夾 ID

## 安全提醒

⚠️ **重要**：請勿將包含真實 Google Drive ID 的檔案推送到公開的 Git 儲存庫。

建議的工作流程：
1. 複製此專案
2. 建立您的私人設定檔案（參考 .gitignore 中列出的模式）
3. 在私人設定檔案中設定真實的 ID
4. 使用環境變數或私人設定檔載入真實設定

## 取得 Google Drive 資源 ID

### Google Sheets ID
從試算表 URL 中取得：`https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}/edit`

### Google Docs ID
從文件 URL 中取得：`https://docs.google.com/document/d/{DOCUMENT_ID}/edit`

### Google Drive 資料夾 ID
從資料夾 URL 中取得：`https://drive.google.com/drive/folders/{FOLDER_ID}`