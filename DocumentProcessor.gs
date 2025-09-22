/**
 * 文件處理功能
 */

/**
 * 從模板建立文件
 */
function createDocumentFromTemplate(payload) {
  try {
    // 取得模板
    const template = getTemplate(payload.template_key || 'default');

    // 複製模板
    const templateDoc = DriveApp.getFileById(template.doc_id);
    const folderId = FolderUtils.getArchiveFolder();
    const fileName = DocUtils.getUniqueFileName(payload.venue.label, payload.date_iso, folderId);

    const newDoc = templateDoc.makeCopy(fileName, DriveApp.getFolderById(folderId));
    const docId = newDoc.getId();

    // 開啟文件進行編輯
    const doc = DocumentApp.openById(docId);

    // 替換占位符
    replacePlaceholders(doc, payload);

    // 儲存文件
    doc.saveAndClose();

    // 設定權限
    DocUtils.setDocumentPermissions(docId, payload.created_by);

    return {
      docId: docId,
      docUrl: newDoc.getUrl(),
      fileName: fileName
    };

  } catch (error) {
    Logger.log('Error creating document: ' + error.toString());
    throw error;
  }
}

/**
 * 取得模板
 */
function getTemplate(templateKey) {
  const settings = getSettings();
  const template = settings.templates.find(t => t.template_key === templateKey);

  if (!template) {
    throw new Error('TEMPLATE_NOT_FOUND: 找不到模板 ' + templateKey);
  }

  if (!template.doc_id) {
    throw new Error('TEMPLATE_NOT_FOUND: 模板未設定 doc_id');
  }

  return template;
}

/**
 * 替換文件中的占位符
 */
function replacePlaceholders(doc, payload) {
  const body = doc.getBody();

  // 基本資訊
  replaceText(body, '<<VENUE>>', payload.venue.label);
  replaceText(body, '<<DATE_ROC>>', payload.date_roc);
  replaceText(body, '<<WEEKDAY>>', payload.weekday);

  // 節目資訊
  const programs = payload.programs || {};
  replaceText(body, '<<AM_TITLE>>', programs.am?.title || '—');
  replaceText(body, '<<AM_GROUP>>', programs.am?.group || '—');
  replaceText(body, '<<NOON_TITLE>>', programs.noon?.title || '—');
  replaceText(body, '<<NOON_GROUP>>', programs.noon?.group || '—');
  replaceText(body, '<<PM_TITLE>>', programs.pm?.title || '—');
  replaceText(body, '<<PM_GROUP>>', programs.pm?.group || '—');

  // 值勤人員表格
  replaceDutyTable(body, payload.duties || []);

  // 值勤說明
  replaceText(body, '<<DUTY_NOTES>>', formatDutyNotes(payload.duty_notes || []));

  // 異常狀況與其他欄位
  const incident = payload.incident || {};
  replaceText(body, '<<INCIDENT_TEAM>>', incident.team || '（無）');
  replaceText(body, '<<INCIDENT_VENUE>>', incident.venue || '（無）');
  replaceText(body, '<<ADMIN_TASKS>>', payload.admin_tasks || '（無）');
  replaceText(body, '<<MANAGER_SIGN>>', payload.manager_sign || '（無）');
}

/**
 * 替換文字
 */
function replaceText(body, placeholder, replacement) {
  try {
    const actualReplacement = replacement || '—';
    Logger.log(`Replacing ${placeholder} with: ${actualReplacement}`);

    // 使用正規表達式替換，確保完全匹配
    const pattern = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const result = body.replaceText(pattern, actualReplacement);

    Logger.log(`Replace result for ${placeholder}: success`);
    return result;
  } catch (error) {
    Logger.log(`Error replacing ${placeholder}: ${error.toString()}`);
    // 不拋出錯誤，只記錄日誌，讓其他占位符繼續處理
    console.warn(`無法替換占位符 ${placeholder}: ${error.message}`);
  }
}

/**
 * 替換值勤人員表格
 */
function replaceDutyTable(body, duties) {
  for (let i = 1; i <= CONFIG.MAX_DUTY_ROWS; i++) {
    const duty = duties[i - 1];

    if (duty) {
      replaceText(body, `<<DUTY_${i}_DEPT>>`, duty.dept || '—');
      replaceText(body, `<<DUTY_${i}_NAME>>`, duty.name || '—');
      replaceText(body, `<<DUTY_${i}_SHIFT>>`, duty.shift || '—');

      // 處理 Call 時間 - 適應不同的 call 格式
      let callTime = '—';
      if (duty.call) {
        if (typeof duty.call === 'string') {
          // 如果 call 是字串格式 (如: "13:00~21:00")
          callTime = duty.call;
        } else if (duty.call.start && duty.call.end) {
          // 如果 call 是物件格式
          const crossDay = duty.call.cross_day || TimeUtils.isCrossDay(duty.call.start, duty.call.end);
          callTime = TimeUtils.formatTimeRange(duty.call.start, duty.call.end, crossDay);
        }
      }
      replaceText(body, `<<DUTY_${i}_CALL>>`, callTime);

      // 處理休息時間 - 支援字串和物件格式
      let restTime = '—';
      if (duty.rest) {
        if (typeof duty.rest === 'string') {
          // 如果 rest 是字串格式
          restTime = duty.rest;
        } else {
          // 如果 rest 是物件格式，組合午間和晚間休息
          const lunch = duty.rest.lunch && duty.rest.lunch !== '--' ? `午間: ${duty.rest.lunch}` : '';
          const dinner = duty.rest.dinner && duty.rest.dinner !== '--' ? `晚間: ${duty.rest.dinner}` : '';

          if (lunch && dinner) {
            restTime = `${lunch} / ${dinner}`;
          } else if (lunch) {
            restTime = lunch;
          } else if (dinner) {
            restTime = dinner;
          }
        }
      }

      // 支援模板中的不同占位符格式
      replaceText(body, `<<DUTY_${i}_REST>>`, restTime);
      replaceText(body, `<<DUTY_i_REST>>`, restTime); // 支援 i 變數格式

      // 也保留舊的分別格式以向後兼容
      const rest = duty.rest || {};
      replaceText(body, `<<DUTY_${i}_LUNCH>>`, rest.lunch === '--' ? '—' : (rest.lunch || '—'));
      replaceText(body, `<<DUTY_${i}_DINNER>>`, rest.dinner === '--' ? '—' : (rest.dinner || '—'));
    } else {
      // 空列顯示 —
      replaceText(body, `<<DUTY_${i}_DEPT>>`, '—');
      replaceText(body, `<<DUTY_${i}_NAME>>`, '—');
      replaceText(body, `<<DUTY_${i}_SHIFT>>`, '—');
      replaceText(body, `<<DUTY_${i}_CALL>>`, '—');
      replaceText(body, `<<DUTY_${i}_REST>>`, '—');
      replaceText(body, `<<DUTY_i_REST>>`, '—');
      replaceText(body, `<<DUTY_${i}_LUNCH>>`, '—');
      replaceText(body, `<<DUTY_${i}_DINNER>>`, '—');
    }
  }
}

/**
 * 格式化值勤說明
 */
function formatDutyNotes(dutyNotes) {
  if (!dutyNotes || dutyNotes.length === 0) {
    return '（無）';
  }

  // 依開始時間排序
  const sortedNotes = dutyNotes.sort((a, b) => {
    const timeA = parseInt(a.start.replace(':', ''));
    const timeB = parseInt(b.start.replace(':', ''));
    return timeA - timeB;
  });

  return sortedNotes.map(note => {
    const crossDay = TimeUtils.isCrossDay(note.start, note.end);
    const timeRange = TimeUtils.formatTimeRange(note.start, note.end, crossDay);
    let line = `${timeRange} ${note.event}`;

    if (note.note && note.note.trim()) {
      line += `（${note.note}）`;
    }

    return line;
  }).join('\n');
}

/**
 * 產生預覽 HTML
 */
function generatePreviewHtml(payload) {
  try {
    // 建立預覽內容
    const html = `
    <div class="preview-content">
      <h2>演出部技術組演出工作日誌</h2>

      <table class="info-table">
        <tr>
          <td><strong>演出場地</strong></td>
          <td>${payload.venue.label}</td>
          <td rowspan="2"><strong>日期: ${payload.date_roc} ${payload.weekday}</strong></td>
        </tr>
        <tr>
          <td><strong>節目資訊</strong></td>
          <td>
            <div><strong>早場:</strong> ${payload.programs?.am?.title || '—'} / ${payload.programs?.am?.group || '—'}</div>
            <div><strong>午場:</strong> ${payload.programs?.noon?.title || '—'} / ${payload.programs?.noon?.group || '—'}</div>
            <div><strong>晚場:</strong> ${payload.programs?.pm?.title || '—'} / ${payload.programs?.pm?.group || '—'}</div>
          </td>
        </tr>
      </table>

      <h3>值勤人員</h3>
      <table class="duty-table">
        <thead>
          <tr>
            <th>組別</th>
            <th>姓名</th>
            <th>班別</th>
            <th>Call班起訖</th>
            <th>午間休息</th>
            <th>晚間休息</th>
          </tr>
        </thead>
        <tbody>
          ${generateDutyTableHtml(payload.duties || [])}
        </tbody>
      </table>

      <h3>值勤說明</h3>
      <pre class="duty-notes">${formatDutyNotes(payload.duty_notes || [])}</pre>

      <h3>異常狀況說明</h3>
      <div><strong>團隊執行:</strong> ${payload.incident?.team || '（無）'}</div>
      <div><strong>場館執行:</strong> ${payload.incident?.venue || '（無）'}</div>

      <h3>本日處理行政業務</h3>
      <pre>${payload.admin_tasks || '（無）'}</pre>

      <h3>單位主管簽注意見</h3>
      <pre>${payload.manager_sign || '（無）'}</pre>
    </div>
    `;

    return {
      success: true,
      html: html
    };

  } catch (error) {
    Logger.log('Error generating preview: ' + error.toString());
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 產生值勤表格 HTML
 */
function generateDutyTableHtml(duties) {
  let html = '';

  for (let i = 0; i < CONFIG.MAX_DUTY_ROWS; i++) {
    const duty = duties[i];

    if (duty) {
      let callTime = '—';
      if (duty.call && duty.call.start && duty.call.end) {
        const crossDay = duty.call.cross_day || TimeUtils.isCrossDay(duty.call.start, duty.call.end);
        callTime = TimeUtils.formatTimeRange(duty.call.start, duty.call.end, crossDay);
      }

      const rest = duty.rest || {};
      const lunch = rest.lunch === '--' ? '—' : (rest.lunch || '—');
      const dinner = rest.dinner === '--' ? '—' : (rest.dinner || '—');

      html += `
        <tr>
          <td>${duty.dept || '—'}</td>
          <td>${duty.name || '—'}</td>
          <td>${duty.shift || '—'}</td>
          <td>${callTime}</td>
          <td>${lunch}</td>
          <td>${dinner}</td>
        </tr>
      `;
    } else {
      html += `
        <tr>
          <td>—</td>
          <td>—</td>
          <td>—</td>
          <td>—</td>
          <td>—</td>
          <td>—</td>
        </tr>
      `;
    }
  }

  return html;
}