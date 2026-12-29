/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Database.gs
 *
 * Quản lý kết nối SpreadsheetApp, khởi tạo tự động 21 sheet không ghi đè dữ liệu cũ,
 * thao tác CRUD an toàn, chống formula injection, LockService và phiên bản đồng bộ DB_VERSION.
 */

var _cachedSpreadsheet = null;

function getSpreadsheet() {
  if (_cachedSpreadsheet) return _cachedSpreadsheet;
  var id = getConfiguredSpreadsheetId();
  if (!id || id === 'PASTE_YOUR_GOOGLE_SPREADSHEET_ID_HERE') {
    throw new Error(
      'Chưa cấu hình SPREADSHEET_ID. Vui lòng chạy setSpreadsheetId() hoặc điền trong Config.gs.'
    );
  }
  _cachedSpreadsheet = SpreadsheetApp.openById(id);
  return _cachedSpreadsheet;
}

/**
 * Chống spreadsheet formula injection khi người dùng nhập chuỗi bắt đầu bằng =, +, -, @
 */
function sanitizeSheetValue(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    return isFinite(val) ? val : 0;
  }
  if (typeof val === 'boolean') return val;
  var str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

/**
 * Khởi tạo toàn bộ 21 sheet nếu chưa tồn tại.
 * TUYỆT ĐỐI KHÔNG xóa dữ liệu của sheet đã có.
 */
function initializeDatabase() {
  return withWriteLock(function () {
    var ss = getSpreadsheet();
    var created = [];
    var existing = [];

    SHEET_NAMES.forEach(function (sheetName) {
      var headers = SHEET_SCHEMAS[sheetName];
      var sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length)
          .setFontWeight('bold')
          .setBackground('#3B2924')
          .setFontColor('#F5F0E8');
        sheet.setFrozenRows(1);
        created.push(sheetName);
      } else {
        // Chỉ bổ sung tiêu đề nếu dòng 1 đang trống hoàn toàn
        var lastRow = sheet.getLastRow();
        if (lastRow === 0) {
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          sheet.setFrozenRows(1);
        }
        existing.push(sheetName);
      }
    });

    // Khởi tạo DB_VERSION nếu chưa có
    var version = getDbVersion();
    if (!version) {
      setDbVersion(1);
    }

    // Khởi tạo cài đặt mặc định nếu bảng SETTINGS còn trống
    var settingsRows = readSheetObjects('SETTINGS');
    if (settingsRows.length === 0) {
      var nowIso = new Date().toISOString();
      appendRowObject('SETTINGS', {
        id: 'set-store-name',
        key: 'storeName',
        value: 'DRIP COFFEE',
        description: 'Tên thương hiệu quán',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      appendRowObject('SETTINGS', {
        id: 'set-slogan',
        key: 'slogan',
        value: 'THE CUP THAT CONNECTS US',
        description: 'Khẩu hiệu quán',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    return {
      spreadsheetName: ss.getName(),
      createdSheets: created,
      existingSheets: existing,
      totalSheets: SHEET_NAMES.length,
      dbVersion: getDbVersion(),
    };
  });
}

/**
 * Helper thực thi hàm ghi dưới LockService để tránh ghi đè khi nhiều nhân viên cùng thao tác.
 */
function withWriteLock(fn) {
  var lock = LockService.getScriptLock();
  var acquired = lock.tryLock(DRIP_CONFIG.LOCK_TIMEOUT_MS);
  if (!acquired) {
    throw new Error('Hệ thống đang bận xử lý giao dịch khác. Vui lòng thử lại sau vài giây.');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function getDbVersion() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty(DRIP_CONFIG.DB_VERSION_PROP_KEY);
  return raw ? parseInt(raw, 10) : 0;
}

function setDbVersion(v) {
  PropertiesService.getScriptProperties().setProperty(
    DRIP_CONFIG.DB_VERSION_PROP_KEY,
    String(v)
  );
  return v;
}

function bumpDbVersion() {
  var next = getDbVersion() + 1;
  setDbVersion(next);
  return next;
}

function getSheetOrThrow(sheetName) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    // Tự động khởi tạo nếu thiếu
    var headers = SHEET_SCHEMAS[sheetName];
    if (!headers) {
      throw new Error('Tên sheet không hợp lệ: ' + sheetName);
    }
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Đọc toàn bộ các dòng của một sheet thành mảng object theo header.
 */
function readSheetObjects(sheetName) {
  var sheet = getSheetOrThrow(sheetName);
  var lastRow = sheet.getLastRow();
  var headers = SHEET_SCHEMAS[sheetName];
  if (lastRow <= 1) return [];

  var width = Math.max(headers.length, sheet.getLastColumn());
  var values = sheet.getRange(1, 1, lastRow, width).getValues();
  var actualHeaders = values[0].map(function (h) { return String(h).trim(); });

  var result = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (row[0] === '' || row[0] === null) continue;
    var obj = {};
    for (var c = 0; c < actualHeaders.length; c++) {
      var colName = actualHeaders[c];
      if (!colName) continue;
      obj[colName] = row[c];
    }
    result.push(obj);
  }
  return result;
}

function objectToRowArray(sheetName, obj) {
  var headers = SHEET_SCHEMAS[sheetName];
  return headers.map(function (h) {
    return sanitizeSheetValue(obj[h]);
  });
}

function appendRowObject(sheetName, obj) {
  var sheet = getSheetOrThrow(sheetName);
  var nowIso = new Date().toISOString();
  var record = Object.assign({}, obj);
  if (!record.id) record.id = generateUniqueId(sheetName.toLowerCase().slice(0, 3));
  if (!record.createdAt) record.createdAt = nowIso;
  if (!record.updatedAt) record.updatedAt = nowIso;
  var row = objectToRowArray(sheetName, record);
  sheet.appendRow(row);
  return record;
}

function findRowIndexByField(sheetName, fieldName, targetValue) {
  var sheet = getSheetOrThrow(sheetName);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var colIdx = headers.indexOf(fieldName);
  if (colIdx === -1) return -1;

  var colValues = sheet.getRange(2, colIdx + 1, lastRow - 1, 1).getValues();
  var needle = String(targetValue);
  for (var i = 0; i < colValues.length; i++) {
    if (String(colValues[i][0]) === needle) {
      return i + 2; // 1-indexed sheet row
    }
  }
  return -1;
}

function upsertRowById(sheetName, obj) {
  var sheet = getSheetOrThrow(sheetName);
  var nowIso = new Date().toISOString();
  var rowIdx = obj.id ? findRowIndexByField(sheetName, 'id', obj.id) : -1;

  if (rowIdx > 0) {
    var existingVals = sheet.getRange(rowIdx, 1, 1, SHEET_SCHEMAS[sheetName].length).getValues()[0];
    var headers = SHEET_SCHEMAS[sheetName];
    var merged = {};
    for (var i = 0; i < headers.length; i++) {
      merged[headers[i]] = existingVals[i];
    }
    Object.keys(obj).forEach(function (k) {
      if (obj[k] !== undefined) merged[k] = obj[k];
    });
    merged.updatedAt = nowIso;
    if (!merged.createdAt) merged.createdAt = nowIso;
    sheet.getRange(rowIdx, 1, 1, headers.length).setValues([objectToRowArray(sheetName, merged)]);
    return merged;
  }

  return appendRowObject(sheetName, obj);
}

function deleteRowById(sheetName, id) {
  var sheet = getSheetOrThrow(sheetName);
  var rowIdx = findRowIndexByField(sheetName, 'id', id);
  if (rowIdx > 0) {
    sheet.deleteRow(rowIdx);
    return true;
  }
  return false;
}

function generateUniqueId(prefix) {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

function logActivity(type, title, detail, actor, source) {
  try {
    appendRowObject('ACTIVITY_LOGS', {
      id: generateUniqueId('act'),
      type: type || 'system',
      title: title || '',
      detail: detail || '',
      actor: actor || 'Hệ thống',
      source: source || 'live',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    // Không làm gián đoạn nghiệp vụ chính nếu ghi log phụ thất bại
  }
}

function parseJsonSafe(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function toSafeNumber(val, fallback) {
  var n = Number(val);
  return isFinite(n) ? n : (fallback || 0);
}

function toSafeNonNeg(val, fallback) {
  var n = toSafeNumber(val, fallback || 0);
  return n < 0 ? 0 : n;
}

/**
 * Chụp bản sao nhanh một số sheet để có thể khôi phục khi giao dịch đa bảng lỗi giữa chừng.
 */
function snapshotSheets(sheetNames) {
  var snap = {};
  sheetNames.forEach(function (name) {
    var sheet = getSheetOrThrow(name);
    var lastRow = sheet.getLastRow();
    var width = SHEET_SCHEMAS[name].length;
    snap[name] = lastRow > 0 ? sheet.getRange(1, 1, lastRow, width).getValues() : [SHEET_SCHEMAS[name]];
  });
  return snap;
}

function restoreSheetsSnapshot(snap) {
  Object.keys(snap).forEach(function (name) {
    var sheet = getSheetOrThrow(name);
    var values = snap[name];
    sheet.clearContents();
    if (values.length > 0) {
      sheet.getRange(1, 1, values.length, values[0].length).setValues(values);
    }
  });
}

/**
 * Chạy 1 lần từ trình soạn thảo Apps Script để lưu Spreadsheet ID an toàn vào Script Properties.
 */
function setSpreadsheetId(spreadsheetId) {
  if (!spreadsheetId) {
    throw new Error('Vui lòng truyền Spreadsheet ID hợp lệ.');
  }
  PropertiesService.getScriptProperties().setProperty(
    DRIP_CONFIG.SPREADSHEET_ID_PROP_KEY,
    String(spreadsheetId).trim()
  );
  return 'Đã lưu SPREADSHEET_ID vào Script Properties.';
}
