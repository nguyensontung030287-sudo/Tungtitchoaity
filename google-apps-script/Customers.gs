/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Customers.gs
 *
 * Quản lý CUSTOMERS, LOYALTY_TRANSACTIONS, EXPENSES, EMPLOYEES, USERS (ẩn passwordHash) và ACTIVITY_LOGS.
 */

function handleGetPeopleAndExpenses(payload) {
  var session = requireAuth(payload, null);
  var canManageStaff = session.role === 'admin' || session.role === 'manager';

  var usersRaw = canManageStaff ? readSheetObjects('USERS') : [];
  return {
    customers: readSheetObjects('CUSTOMERS').map(function (c) {
      return Object.assign({}, c, { points: toSafeNonNeg(c.points, 0) });
    }),
    loyaltyTransactions: readSheetObjects('LOYALTY_TRANSACTIONS'),
    expenses: readSheetObjects('EXPENSES').map(function (e) {
      return Object.assign({}, e, {
        amount: toSafeNonNeg(e.amount, 0),
        isCogsRecorded: e.isCogsRecorded === true || String(e.isCogsRecorded) === 'true',
      });
    }),
    employees: readSheetObjects('EMPLOYEES'),
    // Luôn loại bỏ passwordHash & passwordSalt trước khi trả về client
    users: usersRaw.map(stripCredentials),
  };
}

function handleUpsertCustomer(payload) {
  var session = requireAuth(payload, null);
  var cust = payload.customer;
  if (!cust || !cust.name || !String(cust.name).trim()) {
    throw new Error('Tên khách hàng không được để trống.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('CUSTOMERS', {
      id: cust.id || generateUniqueId('cus'),
      code: String(cust.code || ('KH' + Date.now().toString().slice(-4))),
      name: String(cust.name).trim(),
      phone: String(cust.phone || '').trim(),
      birthDate: String(cust.birthDate || ''),
      note: String(cust.note || ''),
      points: toSafeNonNeg(cust.points, 0),
      source: cust.source || 'live',
    });
    var dbVersion = bumpDbVersion();
    logActivity('customer', 'Cập nhật khách hàng', record.name + (record.phone ? ' (' + record.phone + ')' : ''), session.displayName, 'live');
    return { customer: record, dbVersion: dbVersion };
  });
}

function handleUpsertExpense(payload) {
  var session = requireAuth(payload, 'expenses');
  var exp = payload.expense;
  if (!exp || !exp.title || !String(exp.title).trim()) {
    throw new Error('Nội dung chi phí không được để trống.');
  }
  var amount = toSafeNonNeg(exp.amount, 0);
  if (amount <= 0) {
    throw new Error('Số tiền chi phí phải lớn hơn 0.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('EXPENSES', {
      id: exp.id || generateUniqueId('exp'),
      code: String(exp.code || ('PC-' + Utilities.formatDate(new Date(), 'GMT+7', 'yyyyMMdd-HHmmss'))),
      title: String(exp.title).trim(),
      category: String(exp.category || 'Chi phí khác'),
      amount: amount,
      recordedBy: String(exp.recordedBy || session.displayName),
      note: String(exp.note || ''),
      isCogsRecorded: Boolean(exp.isCogsRecorded),
      linkedPurchaseOrderCode: String(exp.linkedPurchaseOrderCode || ''),
      source: exp.source || 'live',
    });
    var dbVersion = bumpDbVersion();
    logActivity('expense', 'Ghi nhận chi phí', record.code + ' · ' + record.amount + 'đ', session.displayName, 'live');
    return { expense: record, dbVersion: dbVersion };
  });
}

function handleUpsertEmployee(payload) {
  var session = requireAuth(payload, 'manageStaff');
  var emp = payload.employee;
  if (!emp || !emp.name || !String(emp.name).trim()) {
    throw new Error('Tên nhân viên không được để trống.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('EMPLOYEES', {
      id: emp.id || generateUniqueId('emp'),
      code: String(emp.code || ('NV' + Date.now().toString().slice(-3))),
      name: String(emp.name).trim(),
      phone: String(emp.phone || ''),
      role: String(emp.role || 'staff'),
      shiftLabel: String(emp.shiftLabel || 'Ca sáng'),
      onShift: Boolean(emp.onShift),
      startDate: String(emp.startDate || new Date().toISOString().slice(0, 10)),
      employmentStatus: String(emp.employmentStatus || 'active'),
      source: emp.source || 'live',
    });
    var dbVersion = bumpDbVersion();
    logActivity('staff', 'Cập nhật hồ sơ nhân viên', record.name + ' (' + record.code + ')', session.displayName, 'live');
    return { employee: record, dbVersion: dbVersion };
  });
}

function handleUpsertUser(payload) {
  var session = requireAuth(payload, 'manageStaff');
  var u = payload.user;
  if (!u || !u.username || !String(u.username).trim()) {
    throw new Error('Tên đăng nhập không được để trống.');
  }

  return withWriteLock(function () {
    var existing = readSheetObjects('USERS').find(function (row) {
      return String(row.id) === String(u.id) || String(row.username).toLowerCase() === String(u.username).toLowerCase();
    });

    var patch = {
      id: existing ? existing.id : (u.id || generateUniqueId('usr')),
      employeeId: String(u.employeeId || ''),
      username: String(u.username).trim().toLowerCase(),
      email: String(u.email || '').trim().toLowerCase(),
      displayName: String(u.displayName || u.username).trim(),
      role: String(u.role || 'staff'),
      status: String(u.status || 'active'),
      permissionsJson: JSON.stringify(Array.isArray(u.permissions) ? u.permissions : []),
    };

    if (u.newPassword && String(u.newPassword).length >= 6) {
      var salt = generateRandomHex(16);
      patch.passwordSalt = salt;
      patch.passwordHash = hashPasswordServer(String(u.newPassword), salt);
    }

    var record = upsertRowById('USERS', patch);
    var dbVersion = bumpDbVersion();
    logActivity('staff', 'Cập nhật tài khoản', record.username + ' (' + record.role + ')', session.displayName, 'live');
    return { user: stripCredentials(record), dbVersion: dbVersion };
  });
}
