/**
 * 錯誤處理與驗證功能
 */

/**
 * 錯誤代碼常數
 */
const ERROR_CODES = {
  TEMPLATE_NOT_FOUND: 'TEMPLATE_NOT_FOUND',
  PLACEHOLDER_MISSING: 'PLACEHOLDER_MISSING',
  FOLDER_MISSING: 'FOLDER_MISSING',
  INVALID_TIME_RANGE: 'INVALID_TIME_RANGE',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR',
  SYSTEM_ERROR: 'SYSTEM_ERROR'
};

/**
 * 錯誤訊息對應
 */
const ERROR_MESSAGES = {
  [ERROR_CODES.TEMPLATE_NOT_FOUND]: '找不到模板檔案，請檢查 TEMPLATES 設定中的 doc_id',
  [ERROR_CODES.PLACEHOLDER_MISSING]: '模板缺少必要的占位符',
  [ERROR_CODES.FOLDER_MISSING]: '無法定位歸檔資料夾，請檢查 FOLDERS 設定',
  [ERROR_CODES.INVALID_TIME_RANGE]: '時間範圍設定錯誤',
  [ERROR_CODES.VALIDATION_ERROR]: '資料驗證失敗',
  [ERROR_CODES.PERMISSION_ERROR]: '權限不足，無法執行此操作',
  [ERROR_CODES.SYSTEM_ERROR]: '系統錯誤'
};

/**
 * 應用程式錯誤類別
 */
class AppError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.traceId = generateTraceId();
    this.timestamp = new Date().toISOString();
  }

  toJSON() {
    return {
      success: false,
      error: this.message,
      code: this.code,
      details: this.details,
      trace_id: this.traceId,
      timestamp: this.timestamp
    };
  }
}

/**
 * 資料驗證器
 */
const DataValidator = {
  /**
   * 驗證完整的 payload
   */
  validatePayload: function(payload) {
    const errors = [];

    // 驗證基本必填欄位
    if (!payload.venue || !payload.venue.value) {
      errors.push('場地為必填欄位');
    }

    if (!payload.date_iso) {
      errors.push('日期為必填欄位');
    } else if (!this.isValidDate(payload.date_iso)) {
      errors.push('日期格式錯誤，應為 YYYY-MM-DD');
    }

    // 驗證場地是否存在於設定中
    if (payload.venue && payload.venue.value) {
      try {
        const settings = getSettings();
        const validVenues = settings.venues.map(v => v.value);
        if (!validVenues.includes(payload.venue.value)) {
          errors.push(`無效的場地代碼：${payload.venue.value}`);
        }
      } catch (error) {
        Logger.log('Error validating venue: ' + error.toString());
      }
    }

    // 驗證值勤人員資料
    if (payload.duties && Array.isArray(payload.duties)) {
      payload.duties.forEach((duty, index) => {
        const dutyErrors = this.validateDuty(duty, index + 1);
        errors.push(...dutyErrors);
      });
    }

    // 驗證值勤說明
    if (payload.duty_notes && Array.isArray(payload.duty_notes)) {
      payload.duty_notes.forEach((note, index) => {
        const noteErrors = this.validateDutyNote(note, index + 1);
        errors.push(...noteErrors);
      });
    }

    if (errors.length > 0) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        '資料驗證失敗：' + errors.join('、'),
        { validationErrors: errors }
      );
    }

    return true;
  },

  /**
   * 驗證值勤人員資料
   */
  validateDuty: function(duty, index) {
    const errors = [];

    // 檢查時間格式
    if (duty.call) {
      if (duty.call.start && !this.isValidTime(duty.call.start)) {
        errors.push(`值勤人員第 ${index} 項的開始時間格式錯誤`);
      }
      if (duty.call.end && !this.isValidTime(duty.call.end)) {
        errors.push(`值勤人員第 ${index} 項的結束時間格式錯誤`);
      }
      if (duty.call.start && duty.call.end && duty.call.start === duty.call.end) {
        errors.push(`值勤人員第 ${index} 項的開始時間與結束時間不能相同`);
      }
    }

    // 檢查休息時間格式
    if (duty.rest) {
      if (duty.rest.lunch && duty.rest.lunch !== '--' && !this.isValidTimeRange(duty.rest.lunch)) {
        errors.push(`值勤人員第 ${index} 項的午間休息時間格式錯誤`);
      }
      if (duty.rest.dinner && duty.rest.dinner !== '--' && !this.isValidTimeRange(duty.rest.dinner)) {
        errors.push(`值勤人員第 ${index} 項的晚間休息時間格式錯誤`);
      }
    }

    return errors;
  },

  /**
   * 驗證值勤說明項目
   */
  validateDutyNote: function(note, index) {
    const errors = [];

    if (!note.start) {
      errors.push(`值勤說明第 ${index} 項缺少開始時間`);
    } else if (!this.isValidTime(note.start)) {
      errors.push(`值勤說明第 ${index} 項的開始時間格式錯誤`);
    }

    if (!note.end) {
      errors.push(`值勤說明第 ${index} 項缺少結束時間`);
    } else if (!this.isValidTime(note.end)) {
      errors.push(`值勤說明第 ${index} 項的結束時間格式錯誤`);
    }

    if (!note.event || note.event.trim() === '') {
      errors.push(`值勤說明第 ${index} 項缺少事件描述`);
    }

    if (note.start && note.end && note.start === note.end) {
      errors.push(`值勤說明第 ${index} 項的開始時間與結束時間不能相同`);
    }

    return errors;
  },

  /**
   * 驗證日期格式
   */
  isValidDate: function(dateStr) {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateStr)) return false;

    const date = new Date(dateStr);
    return date instanceof Date && !isNaN(date);
  },

  /**
   * 驗證時間格式 (HH:mm)
   */
  isValidTime: function(timeStr) {
    const regex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return regex.test(timeStr);
  },

  /**
   * 驗證時間範圍格式 (HH:mm-HH:mm)
   */
  isValidTimeRange: function(rangeStr) {
    const regex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]-([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return regex.test(rangeStr);
  }
};

/**
 * 系統驗證器
 */
const SystemValidator = {
  /**
   * 驗證模板存在性
   */
  validateTemplate: function(templateKey) {
    try {
      const settings = getSettings();
      const template = settings.templates.find(t => t.template_key === templateKey);

      if (!template) {
        throw new AppError(
          ERROR_CODES.TEMPLATE_NOT_FOUND,
          `找不到模板：${templateKey}`
        );
      }

      if (!template.doc_id) {
        throw new AppError(
          ERROR_CODES.TEMPLATE_NOT_FOUND,
          `模板 ${templateKey} 未設定 doc_id`
        );
      }

      // 檢查文件是否存在且可存取
      try {
        DriveApp.getFileById(template.doc_id);
      } catch (error) {
        throw new AppError(
          ERROR_CODES.TEMPLATE_NOT_FOUND,
          `模板文件不存在或無權限存取：${template.doc_id}`
        );
      }

      return template;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        ERROR_CODES.SYSTEM_ERROR,
        '驗證模板時發生錯誤：' + error.message
      );
    }
  },

  /**
   * 驗證資料夾存在性
   */
  validateFolder: function(folderId) {
    try {
      DriveApp.getFolderById(folderId);
      return true;
    } catch (error) {
      throw new AppError(
        ERROR_CODES.FOLDER_MISSING,
        `資料夾不存在或無權限存取：${folderId}`
      );
    }
  },

  /**
   * 驗證設定檔完整性
   */
  validateSettings: function() {
    try {
      const settings = getSettings();
      const requiredTabs = ['venues', 'dutyRoster', 'dutyEvents', 'templates', 'folders', 'settings'];
      const missingTabs = [];

      requiredTabs.forEach(tab => {
        if (!settings[tab]) {
          missingTabs.push(tab.toUpperCase());
        }
      });

      if (missingTabs.length > 0) {
        throw new AppError(
          ERROR_CODES.SYSTEM_ERROR,
          `設定檔缺少必要的工作表：${missingTabs.join('、')}`
        );
      }

      // 檢查基本資料
      if (!settings.venues || settings.venues.length === 0) {
        throw new AppError(
          ERROR_CODES.SYSTEM_ERROR,
          'VENUES 工作表沒有資料'
        );
      }

      if (!settings.templates || settings.templates.length === 0) {
        throw new AppError(
          ERROR_CODES.SYSTEM_ERROR,
          'TEMPLATES 工作表沒有資料'
        );
      }

      return true;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        ERROR_CODES.SYSTEM_ERROR,
        '驗證設定檔時發生錯誤：' + error.message
      );
    }
  }
};

/**
 * 錯誤處理包裝器
 */
function withErrorHandling(fn) {
  return function(...args) {
    try {
      return fn.apply(this, args);
    } catch (error) {
      Logger.log(`Error in ${fn.name}: ${error.toString()}`);

      if (error instanceof AppError) {
        return error.toJSON();
      }

      // 將未知錯誤包裝為系統錯誤
      const appError = new AppError(
        ERROR_CODES.SYSTEM_ERROR,
        ERROR_MESSAGES[ERROR_CODES.SYSTEM_ERROR] + '：' + error.message,
        { originalError: error.toString() }
      );

      return appError.toJSON();
    }
  };
}

/**
 * 重新包裝主要函數以加入錯誤處理
 */
const safeGetSettings = withErrorHandling(getSettings);
const safePreviewDocument = withErrorHandling(function(payload) {
  DataValidator.validatePayload(payload);
  SystemValidator.validateSettings();
  return generatePreviewHtml(payload);
});

const safeGenerateDocument = withErrorHandling(function(payload) {
  DataValidator.validatePayload(payload);
  SystemValidator.validateSettings();
  SystemValidator.validateTemplate(payload.template_key || 'default');

  const result = createDocumentFromTemplate(payload);
  writeToIndex(payload, result);

  return {
    success: true,
    docId: result.docId,
    docUrl: result.docUrl,
    fileName: result.fileName
  };
});

/**
 * 邊界情況測試
 */
const BoundaryTests = {
  /**
   * 測試空資料
   */
  testEmptyData: function() {
    const emptyPayload = {
      venue: { value: '', label: '' },
      date_iso: '',
      programs: { am: {}, noon: {}, pm: {} },
      duties: [],
      duty_notes: [],
      incident: {},
      admin_tasks: '',
      manager_sign: ''
    };

    try {
      DataValidator.validatePayload(emptyPayload);
      return { success: false, message: '應該要失敗但沒有失敗' };
    } catch (error) {
      return { success: true, message: '正確捕捉到空資料錯誤' };
    }
  },

  /**
   * 測試時間格式錯誤
   */
  testInvalidTimeFormat: function() {
    const invalidPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-21',
      duty_notes: [
        { start: '25:00', end: '14:00', event: '測試事件' }
      ]
    };

    try {
      DataValidator.validatePayload(invalidPayload);
      return { success: false, message: '應該要失敗但沒有失敗' };
    } catch (error) {
      return { success: true, message: '正確捕捉到時間格式錯誤' };
    }
  },

  /**
   * 測試相同開始結束時間
   */
  testSameStartEndTime: function() {
    const invalidPayload = {
      venue: { value: 'EXP', label: '實驗劇場' },
      date_iso: '2024-09-21',
      duty_notes: [
        { start: '14:00', end: '14:00', event: '測試事件' }
      ]
    };

    try {
      DataValidator.validatePayload(invalidPayload);
      return { success: false, message: '應該要失敗但沒有失敗' };
    } catch (error) {
      return { success: true, message: '正確捕捉到相同時間錯誤' };
    }
  },

  /**
   * 執行所有邊界測試
   */
  runAllTests: function() {
    const tests = [
      this.testEmptyData,
      this.testInvalidTimeFormat,
      this.testSameStartEndTime
    ];

    const results = tests.map(test => {
      try {
        return test.call(this);
      } catch (error) {
        return { success: false, message: '測試執行失敗：' + error.message };
      }
    });

    return {
      passed: results.filter(r => r.success).length,
      total: results.length,
      results: results
    };
  }
};