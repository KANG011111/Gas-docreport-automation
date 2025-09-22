/**
 * 設定與工具函式
 */

/**
 * 時間相關工具
 */
const TimeUtils = {
  /**
   * 轉換民國年
   */
  toROCDate: function(isoDate) {
    const date = new Date(isoDate);
    const rocYear = date.getFullYear() - 1911;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${String(rocYear).padStart(3, '0')}/${month}/${day}`;
  },

  /**
   * 取得星期
   */
  getWeekday: function(isoDate) {
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const date = new Date(isoDate);
    return weekdays[date.getDay()];
  },

  /**
   * 驗證時間格式
   */
  validateTime: function(timeStr) {
    return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(timeStr);
  },

  /**
   * 將時間轉換為分鐘數（用於排序和比較）
   */
  timeToMinutes: function(timeStr) {
    if (!timeStr) return 0;
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  },

  /**
   * 檢查是否跨日
   */
  isCrossDay: function(start, end) {
    const startMinutes = this.timeToMinutes(start);
    const endMinutes = this.timeToMinutes(end);
    return endMinutes < startMinutes;
  },

  /**
   * 格式化時間範圍
   */
  formatTimeRange: function(start, end, crossDay = false) {
    if (!start || !end) return '—';
    return crossDay ? `${start}–${end} +1` : `${start}–${end}`;
  },

  /**
   * 產生時間選項（15分鐘間隔）
   */
  generateTimeOptions: function() {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += CONFIG.TIME_GRANULARITY) {
        const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        options.push({
          value: timeStr,
          label: timeStr
        });
      }
    }
    return options;
  }
};

/**
 * 文件工具
 */
const DocUtils = {
  /**
   * 產生檔名
   */
  generateFileName: function(venue, dateIso, version = '') {
    const baseFileName = `演出工作日誌_${venue}_${dateIso.replace(/-/g, '')}`;
    return version ? `${baseFileName}_v${version}` : baseFileName;
  },

  /**
   * 檢查檔名是否存在
   */
  isFileNameExists: function(fileName, folderId = null) {
    let files;
    if (folderId) {
      const folder = DriveApp.getFolderById(folderId);
      files = folder.getFilesByName(fileName);
    } else {
      files = DriveApp.getFilesByName(fileName);
    }
    return files.hasNext();
  },

  /**
   * 取得唯一檔名
   */
  getUniqueFileName: function(venue, dateIso, folderId = null) {
    let fileName = this.generateFileName(venue, dateIso);
    let version = 1;

    while (this.isFileNameExists(fileName, folderId)) {
      version++;
      fileName = this.generateFileName(venue, dateIso, version);
    }

    return fileName;
  },

  /**
   * 設定文件權限
   */
  setDocumentPermissions: function(docId, createdBy) {
    try {
      const doc = DriveApp.getFileById(docId);

      // 設定為網域可檢視
      doc.setSharing(DriveApp.Access.DOMAIN, DriveApp.Permission.VIEW);

      // 給創建者編輯權限
      if (createdBy && createdBy !== Session.getActiveUser().getEmail()) {
        doc.addEditor(createdBy);
      }

      Logger.log(`Document permissions set for: ${docId}`);
    } catch (error) {
      Logger.log(`Error setting permissions: ${error.toString()}`);
      throw new Error('設定文件權限失敗：' + error.message);
    }
  }
};

/**
 * 資料夾工具
 */
const FolderUtils = {
  /**
   * 取得歸檔資料夾
   */
  getArchiveFolder: function() {
    try {
      const settings = getSettings();

      // 直接使用 root_folder_id 指定的資料夾
      const folderSettings = settings.folders.find(f => f.key && f.key.trim() === 'root_folder_id');

      if (!folderSettings) {
        throw new Error('找不到歸檔資料夾設定。資料夾列表：' + JSON.stringify(settings.folders) + '，查找 key=root_folder_id');
      }

      // 驗證資料夾是否存在
      DriveApp.getFolderById(folderSettings.folder_id);

      return folderSettings.folder_id;
    } catch (error) {
      Logger.log(`Error getting archive folder: ${error.toString()}`);
      throw new Error('取得歸檔資料夾失敗：' + error.message);
    }
  }
};

/**
 * 驗證工具
 */
const ValidationUtils = {
  /**
   * 驗證必填欄位
   */
  validateRequired: function(value, fieldName) {
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      throw new Error(`${fieldName} 為必填欄位`);
    }
  },

  /**
   * 驗證時間格式
   */
  validateTimeFormat: function(timeStr, fieldName) {
    if (timeStr && !TimeUtils.validateTime(timeStr)) {
      throw new Error(`${fieldName} 時間格式錯誤，應為 HH:mm`);
    }
  },

  /**
   * 驗證日期格式
   */
  validateDateFormat: function(dateStr, fieldName) {
    if (dateStr && !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error(`${fieldName} 日期格式錯誤，應為 YYYY-MM-DD`);
    }
  }
};