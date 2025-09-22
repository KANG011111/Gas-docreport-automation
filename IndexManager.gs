/**
 * 索引管理功能
 */

/**
 * 寫入索引記錄
 */
function writeToIndex(payload, docResult) {
  try {
    const indexSheet = getIndexSpreadsheet();
    const sheet = indexSheet.getSheetByName('索引') || indexSheet.getActiveSheet();

    // 準備索引資料
    const indexData = prepareIndexData(payload, docResult);

    // 寫入新列
    sheet.appendRow(indexData);

    Logger.log('Index record written successfully');

  } catch (error) {
    Logger.log('Error writing to index: ' + error.toString());
    throw new Error('寫入索引失敗：' + error.message);
  }
}

/**
 * 取得索引試算表
 */
function getIndexSpreadsheet() {
  const files = DriveApp.getFilesByName(CONFIG.INDEX_SHEET_NAME);
  if (!files.hasNext()) {
    // 如果不存在，建立新的索引試算表
    return createIndexSpreadsheet();
  }
  return SpreadsheetApp.openById(files.next().getId());
}

/**
 * 建立索引試算表
 */
function createIndexSpreadsheet() {
  const spreadsheet = SpreadsheetApp.create(CONFIG.INDEX_SHEET_NAME);
  const sheet = spreadsheet.getActiveSheet();
  sheet.setName('索引');

  // 設定標題列
  const headers = [
    'date_iso',
    'date_roc',
    'weekday',
    'venue',
    'am_title',
    'am_group',
    'noon_title',
    'noon_group',
    'pm_title',
    'pm_group',
    'duty_count',
    'doc_url',
    'created_by',
    'created_at'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  // 格式化標題列
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#f0f0f0');

  // 自動調整欄寬
  sheet.autoResizeColumns(1, headers.length);

  Logger.log('Index spreadsheet created: ' + spreadsheet.getId());
  return spreadsheet;
}

/**
 * 準備索引資料
 */
function prepareIndexData(payload, docResult) {
  const programs = payload.programs || {};
  const dutyCount = (payload.duties || []).filter(duty => duty.name && duty.name.trim()).length;
  const now = new Date();

  return [
    payload.date_iso,
    payload.date_roc,
    payload.weekday,
    payload.venue.label,
    programs.am?.title || '',
    programs.am?.group || '',
    programs.noon?.title || '',
    programs.noon?.group || '',
    programs.pm?.title || '',
    programs.pm?.group || '',
    dutyCount,
    docResult.docUrl,
    payload.created_by || Session.getActiveUser().getEmail(),
    Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss')
  ];
}

/**
 * 查詢索引記錄
 */
function queryIndex(filters = {}) {
  try {
    const indexSheet = getIndexSpreadsheet();
    const sheet = indexSheet.getSheetByName('索引') || indexSheet.getActiveSheet();

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];

    const headers = data[0];
    const records = data.slice(1).map(row => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = row[index];
      });
      return record;
    });

    // 套用篩選條件
    let filteredRecords = records;

    if (filters.venue) {
      filteredRecords = filteredRecords.filter(r => r.venue === filters.venue);
    }

    if (filters.date_from) {
      filteredRecords = filteredRecords.filter(r => r.date_iso >= filters.date_from);
    }

    if (filters.date_to) {
      filteredRecords = filteredRecords.filter(r => r.date_iso <= filters.date_to);
    }

    if (filters.created_by) {
      filteredRecords = filteredRecords.filter(r => r.created_by === filters.created_by);
    }

    // 依日期排序（最新在前）
    filteredRecords.sort((a, b) => b.date_iso.localeCompare(a.date_iso));

    return filteredRecords;

  } catch (error) {
    Logger.log('Error querying index: ' + error.toString());
    throw new Error('查詢索引失敗：' + error.message);
  }
}

/**
 * 取得最近的記錄
 */
function getRecentRecords(limit = 10) {
  const records = queryIndex();
  return records.slice(0, limit);
}

/**
 * 檢查是否已有相同日期和場地的記錄
 */
function checkDuplicateRecord(venue, dateIso) {
  const records = queryIndex({
    venue: venue,
    date_from: dateIso,
    date_to: dateIso
  });

  return records.length > 0;
}

/**
 * 統計功能
 */
const IndexStats = {
  /**
   * 取得月度統計
   */
  getMonthlyStats: function(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    const records = queryIndex({
      date_from: startDate,
      date_to: endDate
    });

    const stats = {
      total_days: records.length,
      venues: {},
      duty_members: new Set(),
      total_programs: 0
    };

    records.forEach(record => {
      // 場地統計
      if (!stats.venues[record.venue]) {
        stats.venues[record.venue] = 0;
      }
      stats.venues[record.venue]++;

      // 節目統計
      if (record.am_title) stats.total_programs++;
      if (record.noon_title) stats.total_programs++;
      if (record.pm_title) stats.total_programs++;
    });

    stats.duty_members = stats.duty_members.size;

    return stats;
  },

  /**
   * 取得年度統計
   */
  getYearlyStats: function(year) {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    const records = queryIndex({
      date_from: startDate,
      date_to: endDate
    });

    const monthlyBreakdown = {};
    for (let month = 1; month <= 12; month++) {
      monthlyBreakdown[month] = this.getMonthlyStats(year, month);
    }

    return {
      total_records: records.length,
      monthly_breakdown: monthlyBreakdown
    };
  }
};