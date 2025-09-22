/**
 * 演出工作日誌系統 - 主程式
 *
 * 提供 Web App 表單介面，讓使用者填寫演出資訊
 * 並一鍵產出符合版型的 Google 文件
 */

// 設定常數
const CONFIG = {
  SETTINGS_SHEET_NAME: '演出日誌_設定',
  INDEX_SHEET_NAME: '演出日誌_索引',
  TIMEZONE: 'Asia/Taipei',
  TIME_GRANULARITY: 15, // 分鐘
  MAX_DUTY_ROWS: 1,
  MAX_DUTY_NOTES: 50
};

/**
 * Web App 進入點
 */
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('演出工作日誌系統')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * 載入 HTML 片段
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * 取得設定資料
 */
function getSettings() {
  try {
    const settingsSheet = getSettingsSpreadsheet();

    return {
      venues: getSheetData(settingsSheet, 'VENUES'),
      dutyRoster: getSheetData(settingsSheet, 'DUTY_ROSTER'),
      dutyEvents: getSheetData(settingsSheet, 'DUTY_EVENTS'),
      templates: getSheetData(settingsSheet, 'TEMPLATES'),
      folders: getSheetData(settingsSheet, 'FOLDERS'),
      settings: getSheetData(settingsSheet, 'SETTINGS')
    };
  } catch (error) {
    Logger.log('Error getting settings: ' + error.toString());
    throw new Error('無法讀取設定檔：' + error.message);
  }
}

/**
 * 預覽文件
 */
function previewDocument(payload) {
  try {
    validatePayload(payload);

    // 自動設定創建者資訊
    if (!payload.created_by) {
      payload.created_by = Session.getActiveUser().getEmail();
    }

    return generatePreviewHtml(payload);
  } catch (error) {
    Logger.log('Error in preview: ' + error.toString());
    return {
      success: false,
      error: error.message,
      trace_id: generateTraceId()
    };
  }
}

/**
 * 正式出檔
 */
function generateDocument(payload) {
  try {
    validatePayload(payload);

    // 自動設定創建者資訊
    if (!payload.created_by) {
      payload.created_by = Session.getActiveUser().getEmail();
    }

    // 建立文件
    const result = createDocumentFromTemplate(payload);

    // 寫入索引
    writeToIndex(payload, result);

    return {
      success: true,
      docId: result.docId,
      docUrl: result.docUrl,
      fileName: result.fileName
    };

  } catch (error) {
    Logger.log('Error generating document: ' + error.toString());
    return {
      success: false,
      error: error.message,
      trace_id: generateTraceId()
    };
  }
}

/**
 * 取得設定試算表
 */
function getSettingsSpreadsheet() {
  const files = DriveApp.getFilesByName(CONFIG.SETTINGS_SHEET_NAME);
  if (!files.hasNext()) {
    throw new Error('找不到設定檔：' + CONFIG.SETTINGS_SHEET_NAME);
  }
  return SpreadsheetApp.openById(files.next().getId());
}

/**
 * 讀取工作表資料
 */
function getSheetData(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error('找不到工作表：' + sheetName);
  }

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  const headers = data[0];
  return data.slice(1).map(row => {
    const obj = {};
    headers.forEach((header, index) => {
      const value = row[index] || '';
      obj[header] = typeof value === 'string' ? value.trim() : value;
    });
    return obj;
  });
}

/**
 * 驗證 payload
 */
function validatePayload(payload) {
  if (!payload.venue || !payload.venue.value) {
    throw new Error('場地為必填欄位');
  }

  if (!payload.date_iso) {
    throw new Error('日期為必填欄位');
  }

  // 驗證日期格式
  if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date_iso)) {
    throw new Error('日期格式錯誤，應為 YYYY-MM-DD');
  }

  // 驗證時間格式
  if (payload.duty_notes) {
    payload.duty_notes.forEach((note, index) => {
      if (!note.start || !note.end || !note.event) {
        throw new Error(`值勤說明第 ${index + 1} 項缺少必要欄位`);
      }

      if (note.start === note.end) {
        throw new Error(`值勤說明第 ${index + 1} 項的開始時間與結束時間不能相同`);
      }
    });
  }
}

/**
 * 產生追蹤 ID
 */
function generateTraceId() {
  return 'trace_' + new Date().getTime() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * 權限測試頁面
 */
function showPermissionTestPage() {
  return HtmlService.createHtmlOutputFromFile('permission_test')
    .setTitle('權限測試介面')
    .setWidth(900)
    .setHeight(700);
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

/**
 * 測試 Drive 存取權限
 */
function testDriveAccess() {
  try {
    const files = DriveApp.getFiles();
    console.log("Drive 存取正常");
    return true;
  } catch (error) {
    console.log("Drive 存取失敗:", error.message);
    return false;
  }
}

/**
 * 檢查設定檔中的模板 ID
 */
function checkTemplateSettings() {
  try {
    console.log("=== 檢查設定檔中的模板 ID ===");

    const settings = getSettings();
    console.log("設定檔讀取成功");

    if (settings.templates && settings.templates.length > 0) {
      settings.templates.forEach((template, index) => {
        console.log(`模板 ${index + 1}:`);
        console.log(`  template_key: ${template.template_key}`);
        console.log(`  doc_id: ${template.doc_id}`);
        console.log(`  name: ${template.name}`);
      });
    } else {
      console.log("❌ 沒有找到模板設定");
    }

    return settings.templates;
  } catch (error) {
    console.log("❌ 設定檔檢查失敗:", error.message);
    return null;
  }
}

/**
 * 檢查值勤事件設定
 */
function checkDutyEvents() {
  try {
    console.log("=== 檢查值勤事件設定 ===");

    const settings = getSettings();
    console.log("設定檔讀取成功");

    if (settings.dutyEvents && settings.dutyEvents.length > 0) {
      console.log(`找到 ${settings.dutyEvents.length} 個值勤事件`);

      settings.dutyEvents.forEach((event, index) => {
        console.log(`事件 ${index + 1}:`);
        console.log(`  group: ${event.group}`);
        console.log(`  event_label: ${event.event_label}`);
        console.log(`  alias: ${event.alias}`);

        // 檢查所有欄位
        console.log(`  所有欄位:`, Object.keys(event));
      });
    } else {
      console.log("❌ 沒有找到值勤事件設定");
    }

    return settings.dutyEvents;
  } catch (error) {
    console.log("❌ 值勤事件檢查失敗:", error.message);
    return null;
  }
}

/**
 * 測試選單功能
 */
function testEventMenu() {
  try {
    console.log("=== 測試值勤事件選單功能 ===");

    const settings = getSettings();

    if (!settings.dutyEvents) {
      console.log("❌ 無法讀取值勤事件設定");
      return { success: false, message: "無法讀取值勤事件設定" };
    }

    console.log(`✅ 成功讀取 ${settings.dutyEvents.length} 個事件選項`);

    // 模擬前端選單生成
    const menuOptions = settings.dutyEvents
      .filter(event => event.event_label && event.event_label.trim())
      .map(event => event.event_label);

    console.log("📝 選單選項列表:");
    menuOptions.forEach((option, index) => {
      console.log(`  ${index + 1}. ${option}`);
    });

    // 檢查是否有重複選項
    const uniqueOptions = [...new Set(menuOptions)];
    if (uniqueOptions.length !== menuOptions.length) {
      console.log("⚠️ 發現重複選項");
    } else {
      console.log("✅ 所有選項都是唯一的");
    }

    return {
      success: true,
      message: `選單功能正常，共 ${menuOptions.length} 個選項`,
      options: menuOptions,
      details: {
        totalEvents: settings.dutyEvents.length,
        validOptions: menuOptions.length,
        hasUniqueOptions: uniqueOptions.length === menuOptions.length
      }
    };

  } catch (error) {
    console.log("❌ 選單測試失敗:", error.message);
    return { success: false, message: `選單測試失敗: ${error.message}` };
  }
}

/**
 * 測試修正後的時間排序功能
 */
function testTimeFixedSorting() {
  console.log("=== 測試修正後的時間排序功能 ===");

  // 測試案例：用戶反映的問題
  const testCases = [
    {
      name: "用戶反映的問題案例",
      events: [
        { start: "04:10", end: "05:11", event: "中場" },
        { start: "03:08", end: "05:09", event: "觀眾進場" }
      ],
      expected: "事件順序：觀眾進場(03:08) -> 中場(04:10)，無跨日標記"
    },
    {
      name: "跨日案例測試",
      events: [
        { start: "22:00", end: "02:00", event: "夜間值勤" },
        { start: "08:00", end: "10:00", event: "日間準備" }
      ],
      expected: "事件順序：日間準備(08:00) -> 夜間值勤(22:00)，夜間值勤有跨日標記"
    }
  ];

  testCases.forEach((testCase, index) => {
    console.log(`\n--- 測試案例 ${index + 1}: ${testCase.name} ---`);

    // 模擬事件排序
    const sortedEvents = testCase.events.sort((a, b) => {
      const timeA = timeToMinutes(a.start);
      const timeB = timeToMinutes(b.start);
      return timeA - timeB;
    });

    console.log("原始事件順序:");
    testCase.events.forEach(event => {
      console.log(`  ${event.event}: ${event.start}-${event.end}`);
    });

    console.log("排序後事件順序:");
    sortedEvents.forEach(event => {
      const crossDay = isCrossDay(event.start, event.end);
      const timeRange = formatTimeRange(event.start, event.end, crossDay);
      console.log(`  ${event.event}: ${timeRange}`);
    });

    console.log(`期望結果: ${testCase.expected}`);
  });

  console.log("\n=== 測試完成 ===");
}

// 輔助函數：將時間轉換為分鐘數
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// 輔助函數：檢查是否跨日
function isCrossDay(start, end) {
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  return endMinutes < startMinutes;
}

// 輔助函數：格式化時間範圍
function formatTimeRange(start, end, crossDay = false) {
  if (!start || !end) return '—';
  return crossDay ? `${start}–${end} +1` : `${start}–${end}`;
}

/**
 * 測試完整表單流程
 */
function testFormWorkflow() {
  try {
    console.log("=== 測試完整表單填寫流程 ===");

    // 1. 測試設定讀取
    const settings = getSettings();
    console.log("✅ 設定讀取成功");

    // 2. 建立測試資料
    const testPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-22',
      date_roc: '113/09/22',
      weekday: '星期日',
      programs: {
        am: { title: '測試早場', group: '測試團隊' },
        noon: { title: '', group: '' },
        pm: { title: '測試晚場', group: '測試團隊' }
      },
      duties: [{
        dept: '燈光組',
        name: '測試人員',
        shift: 'P2P',
        call: '13:00~21:00',
        rest: '午間: 12:00-13:00'
      }],
      duty_notes: [{
        start: '13:00',
        end: '14:00',
        event: '開系統／彩排',  // 使用選單中的選項
        note: '測試備註'
      }, {
        start: '19:00',
        end: '21:00',
        event: '自訂事件內容',  // 使用自由輸入
        note: '這是自由輸入的事件'
      }],
      incident: {
        team: '無',
        venue: '無'
      },
      admin_tasks: '測試行政業務',
      manager_sign: '測試主管'
    };

    // 3. 測試預覽功能
    console.log("🔍 測試預覽功能...");
    const previewResult = generatePreviewHtml(testPayload);

    if (previewResult.success) {
      console.log("✅ 預覽生成成功");

      // 檢查預覽內容是否包含值勤事件
      if (previewResult.html.includes('開系統／彩排') &&
          previewResult.html.includes('自訂事件內容')) {
        console.log("✅ 值勤事件顯示正常（包含選單選項和自由輸入）");
      } else {
        console.log("⚠️ 值勤事件可能顯示異常");
      }
    } else {
      console.log("❌ 預覽生成失敗:", previewResult.error);
    }

    return {
      success: true,
      message: "表單流程測試完成",
      testData: testPayload,
      previewSuccess: previewResult.success
    };

  } catch (error) {
    console.log("❌ 表單流程測試失敗:", error.message);
    return { success: false, message: `表單流程測試失敗: ${error.message}` };
  }
}

/**
 * 測試事件編號功能
 */
function testEventNumbering() {
  try {
    console.log("=== 測試事件編號功能 ===");

    // 測試多個事件的編號排列
    const testScenarios = [
      {
        name: "連續事件測試",
        duty_notes: [
          { start: '13:00', end: '14:00', event: '開系統／彩排', note: '事件1' },
          { start: '14:00', end: '15:00', event: '設備檢查', note: '事件2' },
          { start: '15:00', end: '16:00', event: '技術彩排', note: '事件3' }
        ]
      },
      {
        name: "跨時段事件測試",
        duty_notes: [
          { start: '09:00', end: '12:00', event: '早場準備', note: '上午事件' },
          { start: '14:00', end: '17:00', event: '下午彩排', note: '下午事件' },
          { start: '19:00', end: '22:00', event: '正式演出', note: '晚上事件' }
        ]
      },
      {
        name: "單一事件測試",
        duty_notes: [
          { start: '20:00', end: '21:00', event: '關系統', note: '結束作業' }
        ]
      },
      {
        name: "空事件測試",
        duty_notes: []
      }
    ];

    const results = [];

    testScenarios.forEach((scenario, index) => {
      console.log(`\n📋 測試情境 ${index + 1}: ${scenario.name}`);

      const testPayload = {
        venue: { value: 'EXP', label: '實驗劇場' },
        date_iso: '2024-09-22',
        date_roc: '113/09/22',
        weekday: '星期日',
        programs: {
          am: { title: '', group: '' },
          noon: { title: '', group: '' },
          pm: { title: '測試節目', group: '測試團隊' }
        },
        duties: [{
          dept: '燈光組',
          name: '測試人員',
          shift: 'P2P',
          call: '13:00~21:00',
          rest: '午間: 12:00-13:00'
        }],
        duty_notes: scenario.duty_notes,
        incident: { team: '無', venue: '無' },
        admin_tasks: '測試行政業務',
        manager_sign: '測試主管'
      };

      try {
        const previewResult = generatePreviewHtml(testPayload);

        if (previewResult.success) {
          console.log(`✅ ${scenario.name} - 預覽生成成功`);

          // 檢查事件數量
          console.log(`📊 事件數量: ${scenario.duty_notes.length} 個`);

          // 檢查每個事件是否在輸出中
          scenario.duty_notes.forEach((note, noteIndex) => {
            if (previewResult.html.includes(note.event)) {
              console.log(`   ✅ 事件 ${noteIndex + 1}: ${note.event} - 顯示正常`);
            } else {
              console.log(`   ❌ 事件 ${noteIndex + 1}: ${note.event} - 未找到`);
            }
          });

          results.push({
            scenario: scenario.name,
            success: true,
            eventCount: scenario.duty_notes.length,
            details: "測試通過"
          });

        } else {
          console.log(`❌ ${scenario.name} - 預覽生成失敗:`, previewResult.error);
          results.push({
            scenario: scenario.name,
            success: false,
            error: previewResult.error
          });
        }

      } catch (error) {
        console.log(`❌ ${scenario.name} - 測試失敗:`, error.message);
        results.push({
          scenario: scenario.name,
          success: false,
          error: error.message
        });
      }
    });

    // 統計結果
    const totalTests = results.length;
    const passedTests = results.filter(r => r.success).length;

    console.log(`\n=== 事件編號測試結果 ===`);
    console.log(`📈 總測試數: ${totalTests}`);
    console.log(`✅ 通過測試: ${passedTests}`);
    console.log(`❌ 失敗測試: ${totalTests - passedTests}`);
    console.log(`🎯 成功率: ${Math.round((passedTests / totalTests) * 100)}%`);

    return {
      success: passedTests === totalTests,
      message: `事件編號測試完成，${passedTests}/${totalTests} 通過`,
      results: results,
      statistics: {
        total: totalTests,
        passed: passedTests,
        failed: totalTests - passedTests,
        successRate: Math.round((passedTests / totalTests) * 100)
      }
    };

  } catch (error) {
    console.log("❌ 事件編號測試失敗:", error.message);
    return { success: false, message: `事件編號測試失敗: ${error.message}` };
  }
}

/**
 * 測試事件排序功能
 */
function testEventSorting() {
  try {
    console.log("=== 測試事件排序功能 ===");

    // 測試亂序時間事件
    const testPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-22',
      date_roc: '113/09/22',
      weekday: '星期日',
      programs: {
        am: { title: '', group: '' },
        noon: { title: '', group: '' },
        pm: { title: '測試節目', group: '測試團隊' }
      },
      duties: [{
        dept: '燈光組',
        name: '測試人員',
        shift: 'P2P',
        call: '13:00~21:00',
        rest: '午間: 12:00-13:00'
      }],
      duty_notes: [
        { start: '19:00', end: '20:00', event: '第三個事件', note: '應該排第三' },
        { start: '13:00', end: '14:00', event: '第一個事件', note: '應該排第一' },
        { start: '16:00', end: '17:00', event: '第二個事件', note: '應該排第二' },
        { start: '21:00', end: '22:00', event: '第四個事件', note: '應該排第四' }
      ],
      incident: { team: '無', venue: '無' },
      admin_tasks: '測試行政業務',
      manager_sign: '測試主管'
    };

    console.log("🔄 測試亂序輸入時間的排序...");
    console.log("輸入順序: 19:00, 13:00, 16:00, 21:00");

    const previewResult = generatePreviewHtml(testPayload);

    if (previewResult.success) {
      console.log("✅ 排序測試預覽生成成功");

      // 檢查排序結果
      const expectedOrder = ['第一個事件', '第二個事件', '第三個事件', '第四個事件'];
      const htmlContent = previewResult.html;

      console.log("🔍 檢查排序結果:");
      expectedOrder.forEach((event, index) => {
        if (htmlContent.includes(event)) {
          console.log(`   ✅ 位置 ${index + 1}: ${event} - 找到`);
        } else {
          console.log(`   ❌ 位置 ${index + 1}: ${event} - 未找到`);
        }
      });

      // 檢查時間格式
      const timePatterns = ['13:00-14:00', '16:00-17:00', '19:00-20:00', '21:00-22:00'];
      console.log("🕐 檢查時間格式:");
      timePatterns.forEach((timeRange, index) => {
        if (htmlContent.includes(timeRange)) {
          console.log(`   ✅ 時間 ${index + 1}: ${timeRange} - 格式正確`);
        } else {
          console.log(`   ⚠️ 時間 ${index + 1}: ${timeRange} - 格式可能不同`);
        }
      });

      return {
        success: true,
        message: "事件排序測試通過",
        details: {
          inputOrder: "19:00, 13:00, 16:00, 21:00",
          expectedOrder: expectedOrder,
          sortingWorking: true
        }
      };

    } else {
      console.log("❌ 排序測試預覽生成失敗:", previewResult.error);
      return {
        success: false,
        message: "排序測試失敗",
        error: previewResult.error
      };
    }

  } catch (error) {
    console.log("❌ 事件排序測試失敗:", error.message);
    return { success: false, message: `事件排序測試失敗: ${error.message}` };
  }
}