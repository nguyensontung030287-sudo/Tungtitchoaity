/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Code.gs
 *
 * Điểm vào chính cho Google Apps Script Web App API (doGet / doPost).
 * Định dạng JSON thống nhất:
 *   { success: true/false, message: string, data: any }
 *
 * LƯU Ý CORS:
 *   Frontend gửi POST với Content-Type: text/plain;charset=utf-8
 *   để tránh trình duyệt gửi OPTIONS preflight bị Apps Script từ chối.
 */

function jsonResponse(success, message, data) {
  var body = JSON.stringify({
    success: Boolean(success),
    message: String(message || ''),
    data: data !== undefined ? data : null,
  });
  return ContentService
    .createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || 'ping');

    if (action === 'ping') {
      var ss = getSpreadsheet();
      return jsonResponse(true, 'Kết nối Google Sheets API thành công.', {
        appName: DRIP_CONFIG.APP_NAME,
        apiVersion: DRIP_CONFIG.API_VERSION,
        spreadsheetName: ss.getName(),
        sheetCount: ss.getSheets().length,
        dbVersion: getDbVersion(),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'checkVersion') {
      return jsonResponse(true, 'OK', {
        dbVersion: getDbVersion(),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'initDatabase') {
      var initResult = initializeDatabase();
      return jsonResponse(true, 'Đã khởi tạo/kiểm tra đầy đủ 21 sheets.', initResult);
    }

    if (action === 'snapshot') {
      return jsonResponse(true, 'Tải toàn bộ dữ liệu thành công.', buildDatabaseSnapshot(params.sessionToken));
    }

    if (action === 'getCatalog') {
      return jsonResponse(true, 'OK', handleGetCatalog());
    }

    if (action === 'getOrders') {
      return jsonResponse(true, 'OK', handleGetOrders(params));
    }

    if (action === 'getInventory') {
      return jsonResponse(true, 'OK', handleGetInventory());
    }

    if (action === 'getReports') {
      return jsonResponse(true, 'OK', handleGetReports(params));
    }

    return jsonResponse(false, 'Action GET không được hỗ trợ: ' + action, null);
  } catch (err) {
    return jsonResponse(false, err && err.message ? err.message : String(err), null);
  }
}

function doPost(e) {
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = parseJsonSafe(rawBody, null);
    if (!payload || typeof payload !== 'object') {
      return jsonResponse(false, 'Dữ liệu JSON gửi lên không hợp lệ.', null);
    }

    var action = String(payload.action || '');
    if (!action) {
      return jsonResponse(false, 'Thiếu tham số action.', null);
    }

    switch (action) {
      // --- HỆ THỐNG & ĐỒNG BỘ ---
      case 'ping': {
        var ss = getSpreadsheet();
        return jsonResponse(true, 'Kết nối thành công.', {
          appName: DRIP_CONFIG.APP_NAME,
          apiVersion: DRIP_CONFIG.API_VERSION,
          spreadsheetName: ss.getName(),
          sheetCount: ss.getSheets().length,
          dbVersion: getDbVersion(),
          serverTime: new Date().toISOString(),
        });
      }
      case 'initDatabase':
        return jsonResponse(true, 'Đã khởi tạo/kiểm tra 21 sheets.', initializeDatabase());
      case 'checkVersion':
        return jsonResponse(true, 'OK', { dbVersion: getDbVersion(), serverTime: new Date().toISOString() });
      case 'snapshot':
        return jsonResponse(true, 'OK', buildDatabaseSnapshot(payload.sessionToken));
      case 'migrateFromJson':
        return jsonResponse(true, 'Di chuyển dữ liệu hoàn tất.', handleMigrateFromJson(payload));

      // --- XÁC THỰC ---
      case 'login':
        return jsonResponse(true, 'Đăng nhập thành công.', handleLogin(payload));
      case 'logout':
        return jsonResponse(true, 'Đã đăng xuất.', handleLogout(payload));
      case 'setPassword':
        return jsonResponse(true, 'Đã cập nhật mật khẩu.', handleSetPassword(payload));

      // --- SẢN PHẨM & BÀN ---
      case 'getCatalog':
        return jsonResponse(true, 'OK', handleGetCatalog());
      case 'upsertProduct':
        return jsonResponse(true, 'Đã lưu sản phẩm.', handleUpsertProduct(payload));
      case 'updatePrice':
        return jsonResponse(true, 'Đã cập nhật giá bán.', handleUpdateProductPrice(payload));
      case 'deleteProduct':
        return jsonResponse(true, 'Đã xóa sản phẩm.', handleDeleteProduct(payload));
      case 'upsertCategory':
        return jsonResponse(true, 'Đã lưu danh mục.', handleUpsertCategory(payload));
      case 'upsertTopping':
        return jsonResponse(true, 'Đã lưu topping.', handleUpsertTopping(payload));
      case 'upsertTable':
        return jsonResponse(true, 'Đã cập nhật bàn.', handleUpsertTable(payload));
      case 'deleteTable':
        return jsonResponse(true, 'Đã xóa bàn.', handleDeleteTable(payload));

      // --- ĐƠN HÀNG & THANH TOÁN ---
      case 'getOrders':
        return jsonResponse(true, 'OK', handleGetOrders(payload));
      case 'saveOpenOrder':
        return jsonResponse(true, 'Đã lưu đơn hàng.', handleSaveOpenOrder(payload));
      case 'cancelOrder':
        return jsonResponse(true, 'Đã hủy đơn hàng.', handleCancelOrder(payload));
      case 'refundOrder':
        return jsonResponse(true, 'Đã hoàn tiền đơn hàng.', handleRefundOrder(payload));
      case 'processPayment':
        return jsonResponse(true, 'Thanh toán hoàn tất.', handleProcessPayment(payload));

      // --- KHO & NHẬP HÀNG ---
      case 'getInventory':
        return jsonResponse(true, 'OK', handleGetInventory());
      case 'upsertIngredient':
        return jsonResponse(true, 'Đã lưu nguyên liệu.', handleUpsertIngredient(payload));
      case 'adjustInventory':
        return jsonResponse(true, 'Đã điều chỉnh tồn kho.', handleAdjustInventory(payload));
      case 'upsertRecipe':
        return jsonResponse(true, 'Đã lưu định mức.', handleUpsertRecipe(payload));
      case 'upsertSupplier':
        return jsonResponse(true, 'Đã lưu nhà cung cấp.', handleUpsertSupplier(payload));
      case 'confirmPurchaseOrder':
        return jsonResponse(true, 'Đã xác nhận phiếu nhập.', handleConfirmPurchaseOrder(payload));

      // --- KHÁCH HÀNG, CHI PHÍ, NHÂN VIÊN ---
      case 'getPeopleAndExpenses':
        return jsonResponse(true, 'OK', handleGetPeopleAndExpenses(payload));
      case 'upsertCustomer':
        return jsonResponse(true, 'Đã lưu khách hàng.', handleUpsertCustomer(payload));
      case 'upsertExpense':
        return jsonResponse(true, 'Đã lưu chi phí.', handleUpsertExpense(payload));
      case 'upsertEmployee':
        return jsonResponse(true, 'Đã lưu nhân viên.', handleUpsertEmployee(payload));
      case 'upsertUser':
        return jsonResponse(true, 'Đã lưu tài khoản.', handleUpsertUser(payload));

      // --- BÁO CÁO ---
      case 'getReports':
        return jsonResponse(true, 'OK', handleGetReports(payload));

      default:
        return jsonResponse(false, 'Action POST không được hỗ trợ: ' + action, null);
    }
  } catch (err) {
    return jsonResponse(false, err && err.message ? err.message : String(err), null);
  }
}

/**
 * Đọc snapshot toàn bộ 21 sheet (ẩn passwordHash & passwordSalt của bảng USERS).
 */
function buildDatabaseSnapshot(sessionToken) {
  var ss = getSpreadsheet();
  var session = sessionToken ? getSessionFromToken(sessionToken) : null;
  var canSeeUsers = session && (session.role === 'admin' || session.role === 'manager');

  var tables = {};
  SHEET_NAMES.forEach(function (name) {
    if (name === 'USERS') {
      tables[name] = canSeeUsers ? readSheetObjects('USERS').map(stripCredentials) : [];
    } else {
      tables[name] = readSheetObjects(name);
    }
  });

  return {
    spreadsheetName: ss.getName(),
    dbVersion: getDbVersion(),
    syncedAt: new Date().toISOString(),
    tables: tables,
  };
}

/**
 * Di chuyển dữ liệu từ LocalStorage JSON sang 21 sheets.
 * - KHÔNG xóa dữ liệu cũ trong sheets.
 * - Tự động kiểm tra trùng theo trường id (hoặc code nếu bảng không trùng id).
 * - Trả về báo cáo chi tiết inserted / skipped cho từng sheet.
 */
function handleMigrateFromJson(payload) {
  // Khi đã có dữ liệu USERS có mật khẩu trên Sheets, yêu cầu quyền Admin/Manager
  var existingUsers = readSheetObjects('USERS');
  var hasSecuredAdmin = existingUsers.some(function (u) {
    return String(u.role) === 'admin' && Boolean(u.passwordHash);
  });
  var actorName = 'Migration';
  if (hasSecuredAdmin) {
    var session = requireAuth(payload, 'manageSettings');
    actorName = session.displayName;
  }

  var datasets = payload.sheets || {};
  return withWriteLock(function () {
    initializeDatabase();
    var report = {};
    var totalInserted = 0;
    var totalSkipped = 0;

    SHEET_NAMES.forEach(function (sheetName) {
      var incoming = datasets[sheetName];
      if (!Array.isArray(incoming) || incoming.length === 0) return;

      var existingRows = readSheetObjects(sheetName);
      var existingIds = {};
      var existingCodes = {};
      existingRows.forEach(function (r) {
        if (r.id) existingIds[String(r.id)] = true;
        if (r.code) existingCodes[String(r.code)] = true;
      });

      var inserted = 0;
      var skipped = 0;
      var sheet = getSheetOrThrow(sheetName);
      var rowsToAppend = [];
      var nowIso = new Date().toISOString();

      incoming.forEach(function (rec) {
        if (!rec || typeof rec !== 'object') return;
        var rid = rec.id ? String(rec.id) : '';
        var rcode = rec.code ? String(rec.code) : '';
        if ((rid && existingIds[rid]) || (rcode && (sheetName === 'ORDERS' || sheetName === 'PURCHASE_ORDERS' || sheetName === 'EXPENSES') && existingCodes[rcode])) {
          skipped++;
          return;
        }
        var clean = Object.assign({}, rec);
        if (!clean.id) clean.id = generateUniqueId(sheetName.toLowerCase().slice(0, 3));
        if (!clean.createdAt) clean.createdAt = nowIso;
        if (!clean.updatedAt) clean.updatedAt = nowIso;
        // Bảo mật: không bao giờ nhập plaintext password nếu có
        delete clean.password;
        if (sheetName === 'USERS') {
          delete clean.passwordHash;
          delete clean.passwordSalt;
        }
        rowsToAppend.push(objectToRowArray(sheetName, clean));
        existingIds[String(clean.id)] = true;
        if (rcode) existingCodes[rcode] = true;
        inserted++;
      });

      if (rowsToAppend.length > 0) {
        var startRow = sheet.getLastRow() + 1;
        sheet.getRange(startRow, 1, rowsToAppend.length, SHEET_SCHEMAS[sheetName].length).setValues(rowsToAppend);
      }

      report[sheetName] = { inserted: inserted, skipped: skipped, totalIncoming: incoming.length };
      totalInserted += inserted;
      totalSkipped += skipped;
    });

    var dbVersion = bumpDbVersion();
    logActivity('system', 'Di chuyển dữ liệu JSON → Google Sheets', 'Thêm ' + totalInserted + ' bản ghi, bỏ qua ' + totalSkipped + ' bản ghi trùng.', actorName, 'live');
    return {
      totalInserted: totalInserted,
      totalSkipped: totalSkipped,
      report: report,
      dbVersion: dbVersion,
    };
  });
}
