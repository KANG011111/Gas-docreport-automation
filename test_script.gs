/**
 * 測試腳本
 * 用於驗證系統各項功能
 */

/**
 * 執行所有測試
 */
function runAllTests() {
  console.log('=== 開始執行系統測試 ===');

  const results = {
    settings: testSettings(),
    validation: testValidation(),
    timeUtils: testTimeUtils(),
    boundary: testBoundaryConditions(),
    integration: testIntegration()
  };

  console.log('=== 測試結果摘要 ===');
  Object.keys(results).forEach(testName => {
    const result = results[testName];
    console.log(`${testName}: ${result.success ? '✅ PASS' : '❌ FAIL'} - ${result.message}`);
  });

  return results;
}

/**
 * 測試設定讀取
 */
function testSettings() {
  try {
    console.log('測試設定讀取...');
    const settings = getSettings();

    // 檢查必要的設定項目
    const requiredSettings = ['venues', 'dutyRoster', 'dutyEvents', 'templates', 'folders', 'settings'];
    for (const setting of requiredSettings) {
      if (!settings[setting]) {
        return { success: false, message: `缺少設定項目: ${setting}` };
      }
    }

    // 檢查場地資料
    if (!Array.isArray(settings.venues) || settings.venues.length === 0) {
      return { success: false, message: 'VENUES 工作表沒有資料' };
    }

    // 檢查模板設定
    if (!Array.isArray(settings.templates) || settings.templates.length === 0) {
      return { success: false, message: 'TEMPLATES 工作表沒有資料' };
    }

    return { success: true, message: '設定讀取正常' };
  } catch (error) {
    return { success: false, message: '設定讀取失敗: ' + error.message };
  }
}

/**
 * 測試資料驗證
 */
function testValidation() {
  try {
    console.log('測試資料驗證...');

    // 測試有效資料
    const validPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-21',
      date_roc: '114/09/21',
      weekday: '星期日',
      programs: {
        am: { title: '', group: '' },
        noon: { title: '', group: '' },
        pm: { title: '測試節目', group: '測試單位' }
      },
      duties: [
        {
          dept: '燈光組',
          name: '李惟綱',
          shift: 'P2P',
          call: '13:00~21:00',
          rest: '午間: 12:00-13:00 / 晚間: 17:00-18:00'
        }
      ],
      duty_notes: [
        { start: '13:00', end: '17:00', event: '開系統／彩排', note: '' }
      ],
      incident: { team: '', venue: '' },
      admin_tasks: '',
      manager_sign: '',
      template_key: 'default'
    };

    DataValidator.validatePayload(validPayload);

    // 測試無效資料
    const invalidPayload = { ...validPayload };
    invalidPayload.venue = { value: '', label: '' };

    try {
      DataValidator.validatePayload(invalidPayload);
      return { success: false, message: '應該要捕捉到驗證錯誤但沒有' };
    } catch (error) {
      // 預期的錯誤
    }

    return { success: true, message: '資料驗證功能正常' };
  } catch (error) {
    return { success: false, message: '資料驗證測試失敗: ' + error.message };
  }
}

/**
 * 測試時間工具函數
 */
function testTimeUtils() {
  try {
    console.log('測試時間工具函數...');

    // 測試民國年轉換
    const rocDate = TimeUtils.toROCDate('2024-09-21');
    if (rocDate !== '113/09/21') {
      return { success: false, message: `民國年轉換錯誤: 期望 113/09/21，得到 ${rocDate}` };
    }

    // 測試星期取得
    const weekday = TimeUtils.getWeekday('2024-09-21');
    if (weekday !== '星期六') {
      return { success: false, message: `星期取得錯誤: 期望 星期六，得到 ${weekday}` };
    }

    // 測試時間驗證
    if (!TimeUtils.validateTime('14:30')) {
      return { success: false, message: '有效時間驗證失敗' };
    }

    if (TimeUtils.validateTime('25:00')) {
      return { success: false, message: '無效時間應該要失敗' };
    }

    // 測試跨日檢查
    if (!TimeUtils.isCrossDay('23:00', '01:00')) {
      return { success: false, message: '跨日檢查失敗' };
    }

    return { success: true, message: '時間工具函數正常' };
  } catch (error) {
    return { success: false, message: '時間工具函數測試失敗: ' + error.message };
  }
}

/**
 * 測試邊界條件
 */
function testBoundaryConditions() {
  try {
    console.log('測試邊界條件...');

    const boundaryResults = BoundaryTests.runAllTests();

    if (boundaryResults.passed === boundaryResults.total) {
      return { success: true, message: `所有邊界測試通過 (${boundaryResults.passed}/${boundaryResults.total})` };
    } else {
      return {
        success: false,
        message: `邊界測試失敗 (${boundaryResults.passed}/${boundaryResults.total})`,
        details: boundaryResults.results
      };
    }
  } catch (error) {
    return { success: false, message: '邊界條件測試失敗: ' + error.message };
  }
}

/**
 * 測試整合功能
 */
function testIntegration() {
  try {
    console.log('測試整合功能...');

    // 測試預覽功能
    const testPayload = createTestPayload();
    const previewResult = generatePreviewHtml(testPayload);

    if (!previewResult.success) {
      return { success: false, message: '預覽功能測試失敗: ' + previewResult.error };
    }

    if (!previewResult.html || previewResult.html.length === 0) {
      return { success: false, message: '預覽 HTML 內容為空' };
    }

    // 檢查 HTML 內容是否包含預期的元素
    const html = previewResult.html;
    if (!html.includes('演出部技術組演出工作日誌')) {
      return { success: false, message: '預覽 HTML 缺少標題' };
    }

    if (!html.includes(testPayload.venue.label)) {
      return { success: false, message: '預覽 HTML 缺少場地資訊' };
    }

    return { success: true, message: '整合功能測試通過' };
  } catch (error) {
    return { success: false, message: '整合功能測試失敗: ' + error.message };
  }
}

/**
 * 建立測試用的 payload
 */
function createTestPayload() {
  return {
    venue: { value: 'EXP', label: '實驗劇場' },
    date_iso: '2024-09-21',
    date_roc: '113/09/21',
    weekday: '星期六',
    programs: {
      am: { title: '', group: '' },
      noon: { title: '測試午場節目', group: '測試午場單位' },
      pm: { title: '測試晚場節目', group: '測試晚場單位' }
    },
    duties: [
      {
        dept: '燈光組',
        name: '李惟綱',
        shift: 'P2P',
        call: '13:00~21:00',
        rest: '午間: 12:00-13:00 / 晚間: 17:00-18:00'
      }
    ],
    duty_notes: [
      { start: '13:00', end: '17:00', event: '開系統／彩排', note: '測試備註' },
      { start: '18:00', end: '19:00', event: 'Light Checking', note: '' },
      { start: '19:30', end: '21:00', event: '演出', note: '' }
    ],
    incident: {
      team: '測試團隊異常狀況',
      venue: '測試場館異常狀況'
    },
    admin_tasks: '測試行政業務處理',
    manager_sign: '測試主管簽注',
    template_key: 'default',
    created_by: 'test@example.com',
    locale: 'zh-TW'
  };
}

/**
 * 測試檔名產生
 */
function testFileNameGeneration() {
  try {
    console.log('測試檔名產生...');

    const fileName = DocUtils.generateFileName('實驗劇場', '2024-09-21');
    const expectedFileName = '演出工作日誌_實驗劇場_20240921';

    if (fileName !== expectedFileName) {
      return { success: false, message: `檔名產生錯誤: 期望 ${expectedFileName}，得到 ${fileName}` };
    }

    const versionFileName = DocUtils.generateFileName('實驗劇場', '2024-09-21', '2');
    const expectedVersionFileName = '演出工作日誌_實驗劇場_20240921_v2';

    if (versionFileName !== expectedVersionFileName) {
      return { success: false, message: `版本檔名產生錯誤: 期望 ${expectedVersionFileName}，得到 ${versionFileName}` };
    }

    return { success: true, message: '檔名產生功能正常' };
  } catch (error) {
    return { success: false, message: '檔名產生測試失敗: ' + error.message };
  }
}

/**
 * 測試錯誤處理
 */
function testErrorHandling() {
  try {
    console.log('測試錯誤處理...');

    // 測試 AppError 類別
    const error = new AppError(ERROR_CODES.VALIDATION_ERROR, '測試錯誤訊息', { test: 'data' });
    const errorJSON = error.toJSON();

    if (!errorJSON.success || errorJSON.success !== false) {
      return { success: false, message: 'AppError.toJSON() success 欄位錯誤' };
    }

    if (!errorJSON.code || errorJSON.code !== ERROR_CODES.VALIDATION_ERROR) {
      return { success: false, message: 'AppError.toJSON() code 欄位錯誤' };
    }

    if (!errorJSON.trace_id) {
      return { success: false, message: 'AppError.toJSON() 缺少 trace_id' };
    }

    return { success: true, message: '錯誤處理功能正常' };
  } catch (error) {
    return { success: false, message: '錯誤處理測試失敗: ' + error.message };
  }
}

/**
 * 效能測試
 */
function testPerformance() {
  try {
    console.log('測試效能...');

    const startTime = new Date().getTime();

    // 執行多次預覽操作
    const testPayload = createTestPayload();
    for (let i = 0; i < 5; i++) {
      generatePreviewHtml(testPayload);
    }

    const endTime = new Date().getTime();
    const duration = endTime - startTime;

    console.log(`5次預覽操作耗時: ${duration}ms`);

    if (duration > 10000) { // 10秒
      return { success: false, message: `效能測試失敗: 耗時 ${duration}ms 超過 10 秒限制` };
    }

    return { success: true, message: `效能測試通過: 耗時 ${duration}ms` };
  } catch (error) {
    return { success: false, message: '效能測試失敗: ' + error.message };
  }
}

/**
 * 權限測試
 */
function testPermissions() {
  console.log('=== 權限測試 ===');

  const testResources = {
    settingsSheet: 'YOUR_SETTINGS_SPREADSHEET_ID',
    templateDoc: 'YOUR_TEMPLATE_DOCUMENT_ID',
    archiveFolder: 'YOUR_ARCHIVE_FOLDER_ID'
  };

  const results = {};

  // 測試試算表權限
  try {
    const sheet = SpreadsheetApp.openById(testResources.settingsSheet);
    const sheetName = sheet.getName();
    console.log(`✅ 試算表讀取成功: ${sheetName}`);
    results.settingsSheet = { success: true, message: `可存取試算表: ${sheetName}` };
  } catch (error) {
    console.log(`❌ 試算表權限失敗: ${error.message}`);
    results.settingsSheet = { success: false, message: `試算表權限錯誤: ${error.message}` };
  }

  // 測試文件權限
  try {
    const doc = DocumentApp.openById(testResources.templateDoc);
    const docName = doc.getName();
    console.log(`✅ 文件讀取成功: ${docName}`);
    results.templateDoc = { success: true, message: `可存取文件: ${docName}` };
  } catch (error) {
    console.log(`❌ 文件權限失敗: ${error.message}`);
    results.templateDoc = { success: false, message: `文件權限錯誤: ${error.message}` };
  }

  // 測試資料夾權限
  try {
    const folder = DriveApp.getFolderById(testResources.archiveFolder);
    const folderName = folder.getName();
    console.log(`✅ 資料夾讀取成功: ${folderName}`);
    results.archiveFolder = { success: true, message: `可存取資料夾: ${folderName}` };
  } catch (error) {
    console.log(`❌ 資料夾權限失敗: ${error.message}`);
    results.archiveFolder = { success: false, message: `資料夾權限錯誤: ${error.message}` };
  }

  // 測試用戶資訊
  try {
    const userEmail = Session.getActiveUser().getEmail();
    console.log(`✅ 當前用戶: ${userEmail}`);
    results.userInfo = { success: true, message: `當前用戶: ${userEmail}` };
  } catch (error) {
    console.log(`❌ 用戶資訊取得失敗: ${error.message}`);
    results.userInfo = { success: false, message: `用戶資訊錯誤: ${error.message}` };
  }

  // 統計結果
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r.success).length;

  console.log(`=== 權限測試結果: ${passedTests}/${totalTests} 通過 ===`);

  return {
    success: passedTests === totalTests,
    message: `權限測試 ${passedTests}/${totalTests} 通過`,
    details: results,
    passed: passedTests,
    total: totalTests
  };
}

/**
 * 測試資源創建權限
 */
function testCreatePermissions() {
  console.log('=== 測試資源創建權限 ===');

  const results = {};
  const archiveFolderId = 'YOUR_ARCHIVE_FOLDER_ID';

  // 測試在歸檔資料夾建立文件
  try {
    const folder = DriveApp.getFolderById(archiveFolderId);

    // 建立測試文件
    const testDoc = DocumentApp.create('權限測試_暫時文件_' + new Date().getTime());
    const testFile = DriveApp.getFileById(testDoc.getId());

    // 移動到歸檔資料夾
    folder.addFile(testFile);
    DriveApp.getRootFolder().removeFile(testFile);

    console.log(`✅ 文件創建成功: ${testDoc.getName()}`);

    // 清理測試文件
    DriveApp.getFileById(testDoc.getId()).setTrashed(true);

    results.createDocument = { success: true, message: '可在歸檔資料夾建立文件' };

  } catch (error) {
    console.log(`❌ 文件創建權限失敗: ${error.message}`);
    results.createDocument = { success: false, message: `文件創建權限錯誤: ${error.message}` };
  }

  // 測試複製模板
  try {
    const templateId = 'YOUR_TEMPLATE_DOCUMENT_ID';

    // 先檢查文件是否存在
    let template;
    try {
      template = DriveApp.getFileById(templateId);
      console.log(`✅ 模板文件存在: ${template.getName()}`);
      console.log(`📁 文件大小: ${template.getSize()} bytes`);
      console.log(`📅 最後修改: ${template.getLastUpdated()}`);
      console.log(`👤 擁有者: ${template.getOwner().getEmail()}`);
    } catch (accessError) {
      console.log(`❌ 模板存取失敗: ${accessError.message}`);

      // 嘗試提供更詳細的診斷信息
      try {
        const fileUrl = `https://docs.google.com/document/d/${templateId}`;
        console.log(`🔗 文件URL: ${fileUrl}`);
        console.log(`🔍 建議檢查: 文件是否存在、是否有權限、是否已刪除`);
      } catch (e) {
        // 忽略診斷錯誤
      }

      throw new Error(`無法存取模板文件 ${templateId}: ${accessError.message}`);
    }

    const folder = DriveApp.getFolderById(archiveFolderId);

    // 複製模板
    const testCopy = template.makeCopy('權限測試_模板複製_' + new Date().getTime(), folder);

    console.log(`✅ 模板複製成功: ${testCopy.getName()}`);

    // 清理測試文件
    testCopy.setTrashed(true);

    results.copyTemplate = { success: true, message: '可複製模板文件' };

  } catch (error) {
    console.log(`❌ 模板複製權限失敗: ${error.message}`);
    results.copyTemplate = { success: false, message: `模板複製權限錯誤: ${error.message}` };
  }

  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r.success).length;

  console.log(`=== 創建權限測試結果: ${passedTests}/${totalTests} 通過 ===`);

  return {
    success: passedTests === totalTests,
    message: `創建權限測試 ${passedTests}/${totalTests} 通過`,
    details: results,
    passed: passedTests,
    total: totalTests
  };
}

/**
 * 完整權限檢查
 */
function fullPermissionCheck() {
  console.log('=== 完整權限檢查 ===');

  const readPermissions = testPermissions();
  const createPermissions = testCreatePermissions();

  const allPassed = readPermissions.success && createPermissions.success;
  const totalPassed = readPermissions.passed + createPermissions.passed;
  const totalTests = readPermissions.total + createPermissions.total;

  console.log('=== 完整權限檢查摘要 ===');
  console.log(`讀取權限: ${readPermissions.passed}/${readPermissions.total} 通過`);
  console.log(`創建權限: ${createPermissions.passed}/${createPermissions.total} 通過`);
  console.log(`總計: ${totalPassed}/${totalTests} 通過`);

  return {
    success: allPassed,
    message: `完整權限檢查 ${totalPassed}/${totalTests} 通過`,
    readPermissions,
    createPermissions,
    summary: {
      totalPassed,
      totalTests,
      allPassed
    }
  };
}

/**
 * 測試占位符替換功能
 */
function testPlaceholderReplacement() {
  console.log('=== 測試占位符替換功能 ===');

  try {
    // 建立測試文件
    const testDoc = DocumentApp.create('占位符測試_' + new Date().getTime());
    const body = testDoc.getBody();

    // 添加測試占位符
    const testContent = `
演出部技術組演出工作日誌

演出場地：<<VENUE>>
日期：<<DATE_ROC>><<WEEKDAY>>

早場：節目名稱：<<AM_TITLE>>
     演出單位：<<AM_GROUP>>

午場：節目名稱：<<NOON_TITLE>>
     演出單位：<<NOON_GROUP>>

晚場：節目名稱：<<PM_TITLE>>
     演出單位：<<PM_GROUP>>

值勤人員：
組別：<<DUTY_1_DEPT>>
姓名：<<DUTY_1_NAME>>
班別：<<DUTY_1_SHIFT>>
Call班起訖：<<DUTY_1_CALL>>
休息時間：<<DUTY_i_REST>>

值勤說明：
<<DUTY_NOTES>>

團隊執行：<<INCIDENT_TEAM>>
場館異常：<<INCIDENT_VENUE>>
行政業務：<<ADMIN_TASKS>>
主管簽注：<<MANAGER_SIGN>>
    `;

    body.setText(testContent);

    // 建立測試資料
    const testPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-21',
      date_roc: '113/09/21',
      weekday: '星期六',
      programs: {
        am: { title: '測試早場節目', group: '測試早場單位' },
        noon: { title: '測試午場節目', group: '測試午場單位' },
        pm: { title: '測試晚場節目', group: '測試晚場單位' }
      },
      duties: [{
        dept: '燈光組',
        name: '李惟綱',
        shift: 'P2P',
        call: '13:00~21:00',
        rest: '午間: 12:00-13:00 / 晚間: 17:00-18:00'
      }],
      duty_notes: [{
        start: '13:00',
        end: '17:00',
        event: '開系統／彩排',
        note: '測試備註'
      }],
      incident: {
        team: '測試團隊異常',
        venue: '測試場館異常'
      },
      admin_tasks: '測試行政業務',
      manager_sign: '測試主管簽注'
    };

    // 執行占位符替換
    console.log('執行占位符替換...');
    replacePlaceholders(testDoc, testPayload);

    // 儲存並檢查結果
    testDoc.saveAndClose();

    // 重新開啟檢查內容
    const reopenedDoc = DocumentApp.openById(testDoc.getId());
    const finalContent = reopenedDoc.getBody().getText();

    console.log('檢查替換結果...');

    // 檢查是否還有未替換的占位符
    const remainingPlaceholders = finalContent.match(/<<[^>]+>>/g);

    if (remainingPlaceholders) {
      console.log(`發現未替換的占位符: ${remainingPlaceholders.join(', ')}`);
    }

    // 檢查關鍵內容是否正確替換
    const checks = [
      { check: finalContent.includes('實驗劇場'), name: '場地資訊' },
      { check: finalContent.includes('113/09/21'), name: '日期資訊' },
      { check: finalContent.includes('星期六'), name: '星期資訊' },
      { check: finalContent.includes('測試早場節目'), name: '早場節目' },
      { check: finalContent.includes('燈光組'), name: '值勤部門' },
      { check: finalContent.includes('李惟綱'), name: '值勤人員' },
      { check: finalContent.includes('13:00~21:00'), name: 'Call班時間' }
    ];

    const passedChecks = checks.filter(c => c.check).length;
    const totalChecks = checks.length;

    console.log(`內容檢查結果: ${passedChecks}/${totalChecks} 通過`);

    // 清理測試文件
    DriveApp.getFileById(testDoc.getId()).setTrashed(true);

    return {
      success: passedChecks === totalChecks && !remainingPlaceholders,
      message: `占位符替換測試 ${passedChecks}/${totalChecks} 通過`,
      details: {
        remainingPlaceholders: remainingPlaceholders || [],
        passedChecks,
        totalChecks,
        checks: checks.map(c => ({ name: c.name, passed: c.check }))
      }
    };

  } catch (error) {
    console.log(`占位符測試失敗: ${error.message}`);
    return {
      success: false,
      message: `占位符測試失敗: ${error.message}`,
      error: error.toString()
    };
  }
}

/**
 * 快速健康檢查
 */
function healthCheck() {
  console.log('=== 系統健康檢查 ===');

  try {
    // 檢查設定檔
    getSettings();
    console.log('✅ 設定檔讀取正常');

    // 檢查時間工具
    TimeUtils.toROCDate('2024-09-21');
    console.log('✅ 時間工具正常');

    // 檢查預覽功能
    const testPayload = createTestPayload();
    generatePreviewHtml(testPayload);
    console.log('✅ 預覽功能正常');

    console.log('✅ 系統健康檢查通過');
    return { success: true, message: '系統運作正常' };

  } catch (error) {
    console.log('❌ 系統健康檢查失敗: ' + error.message);
    return { success: false, message: '系統檢查失敗: ' + error.message };
  }
}

/**
 * 測試模板權限
 */
function testTemplateAccess() {
  try {
    const templateId = 'YOUR_TEMPLATE_DOCUMENT_ID';

    console.log('測試模板文件存取...');
    console.log('模板ID:', templateId);

    // 嘗試取得檔案資訊
    const file = DriveApp.getFileById(templateId);
    console.log('檔案名稱:', file.getName());
    console.log('檔案URL:', file.getUrl());

    // 嘗試開啟文件
    const doc = DocumentApp.openById(templateId);
    console.log('文件標題:', doc.getName());

    return { success: true, message: '模板文件存取正常' };
  } catch (error) {
    console.log('模板存取失敗:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 建立可存取的模板副本
 */
function createAccessibleTemplate() {
  try {
    console.log('=== 建立可存取的模板副本 ===');

    // 建立新的文件作為模板
    const newDoc = DocumentApp.create('演出日誌模板_副本_' + new Date().getTime());
    const body = newDoc.getBody();

    // 清空並添加模板內容
    body.clear();
    body.appendParagraph('國家兩廳院演出工作日誌').setHeading(DocumentApp.ParagraphHeading.TITLE);
    body.appendParagraph('');
    body.appendParagraph('場地：<<VENUE_LABEL>>');
    body.appendParagraph('日期：<<DATE_ROC>> (<<WEEKDAY>>)');
    body.appendParagraph('');
    body.appendParagraph('演出節目：');
    body.appendParagraph('早場：<<PROGRAM_AM_TITLE>> (<<PROGRAM_AM_GROUP>>)');
    body.appendParagraph('午場：<<PROGRAM_NOON_TITLE>> (<<PROGRAM_NOON_GROUP>>)');
    body.appendParagraph('晚場：<<PROGRAM_PM_TITLE>> (<<PROGRAM_PM_GROUP>>)');
    body.appendParagraph('');
    body.appendParagraph('值勤人員：');
    body.appendParagraph('<<DUTY_TABLE>>');
    body.appendParagraph('');
    body.appendParagraph('值勤說明：');
    body.appendParagraph('<<DUTY_NOTES>>');
    body.appendParagraph('');
    body.appendParagraph('異常狀況：');
    body.appendParagraph('團隊：<<INCIDENT_TEAM>>');
    body.appendParagraph('場館：<<INCIDENT_VENUE>>');
    body.appendParagraph('');
    body.appendParagraph('行政業務：<<ADMIN_TASKS>>');
    body.appendParagraph('主管簽注：<<MANAGER_SIGN>>');

    newDoc.saveAndClose();

    console.log('✅ 模板副本建立成功');
    console.log('新模板ID:', newDoc.getId());
    console.log('新模板URL:', DriveApp.getFileById(newDoc.getId()).getUrl());

    return {
      success: true,
      templateId: newDoc.getId(),
      templateUrl: DriveApp.getFileById(newDoc.getId()).getUrl(),
      message: '模板副本建立成功'
    };

  } catch (error) {
    console.log('❌ 模板副本建立失敗:', error.message);
    return { success: false, error: error.message };
  }
}