/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Security.gs
 *
 * Xác thực nhân viên & phân quyền RBAC phía máy chủ.
 * - Mật khẩu băm SHA-256 kèm salt ngẫu nhiên (KHÔNG lưu plaintext).
 * - Session token chỉ lưu trên CacheService phía server (hết hạn tự động).
 * - Không bao giờ nhúng mật khẩu hay API key tĩnh ở frontend.
 */

var ROLE_PERMISSIONS = {
  admin: [
    'dashboard', 'pos', 'tables', 'menu', 'orders', 'inventory',
    'imports', 'expenses', 'customers', 'staff', 'reports', 'settings',
    'deleteProduct', 'updatePrice', 'refundOrder', 'adjustInventory',
    'viewReports', 'manageStaff', 'manageSettings'
  ],
  manager: [
    'dashboard', 'pos', 'tables', 'menu', 'orders', 'inventory',
    'imports', 'expenses', 'customers', 'staff', 'reports',
    'deleteProduct', 'updatePrice', 'refundOrder', 'adjustInventory',
    'viewReports', 'manageStaff'
  ],
  cashier: [
    'pos', 'tables', 'orders'
  ],
  staff: []
};

function generateRandomHex(bytesLen) {
  var seed = Utilities.getUuid() + '-' + Date.now() + '-' + Math.random();
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed);
  return bytesToHex(digest).slice(0, (bytesLen || 16) * 2);
}

function bytesToHex(bytes) {
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('');
}

function hashPasswordServer(password, salt) {
  var input = 'drip-coffee-gs-v1:' + salt + ':' + String(password);
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    input,
    Utilities.Charset.UTF_8
  );
  return bytesToHex(digest);
}

/**
 * So sánh chuỗi cố định thời gian để tránh rò rỉ thông tin thời gian.
 */
function safeEqual(a, b) {
  var s1 = String(a || '');
  var s2 = String(b || '');
  if (s1.length !== s2.length) return false;
  var diff = 0;
  for (var i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

function createServerSession(userRecord) {
  var token = 'ds_' + generateRandomHex(24);
  var session = {
    token: token,
    userId: userRecord.id,
    employeeId: userRecord.employeeId,
    username: userRecord.username,
    email: userRecord.email,
    displayName: userRecord.displayName,
    role: userRecord.role,
    permissions: parseJsonSafe(userRecord.permissionsJson, ROLE_PERMISSIONS[userRecord.role] || []),
    createdAt: new Date().toISOString(),
  };
  CacheService.getScriptCache().put(
    'session:' + token,
    JSON.stringify(session),
    DRIP_CONFIG.SESSION_TTL_SECONDS
  );
  return session;
}

function getSessionFromToken(token) {
  if (!token || typeof token !== 'string') return null;
  var raw = CacheService.getScriptCache().get('session:' + token.trim());
  if (!raw) return null;
  return parseJsonSafe(raw, null);
}

function revokeServerSession(token) {
  if (!token) return;
  CacheService.getScriptCache().remove('session:' + String(token).trim());
}

/**
 * Kiểm tra phiên hợp lệ và quyền thao tác phía máy chủ.
 * LƯU Ý BẢO MẬT: Khi triển khai thật trong quán, KHÔNG bỏ qua bước yêu cầu sessionToken.
 */
function requireAuth(payload, requiredPermission) {
  var token = payload && payload.sessionToken;
  var session = getSessionFromToken(token);
  if (!session) {
    throw new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.');
  }
  if (requiredPermission) {
    var role = session.role || 'staff';
    if (role === 'admin') return session;
    var base = ROLE_PERMISSIONS[role] || [];
    var custom = Array.isArray(session.permissions) ? session.permissions : [];
    var allowed = base.concat(custom);
    if (allowed.indexOf(requiredPermission) === -1) {
      throw new Error('Tài khoản của bạn không có quyền thực hiện thao tác: ' + requiredPermission);
    }
  }
  return session;
}

function handleLogin(payload) {
  var identifier = String(payload.identifier || payload.username || '').trim().toLowerCase();
  var password = String(payload.password || '');
  if (!identifier) {
    throw new Error('Vui lòng nhập tên đăng nhập hoặc email.');
  }

  var users = readSheetObjects('USERS');
  var user = users.find(function (u) {
    return (
      String(u.username || '').toLowerCase() === identifier ||
      String(u.email || '').toLowerCase() === identifier
    );
  });

  if (!user) {
    throw new Error('Tài khoản không tồn tại trên hệ thống.');
  }
  if (String(user.status) === 'locked') {
    throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ Admin.');
  }
  if (!user.passwordHash) {
    return {
      needsPasswordSetup: true,
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    };
  }
  if (!password) {
    throw new Error('Vui lòng nhập mật khẩu.');
  }

  var candidateHash = hashPasswordServer(password, String(user.passwordSalt || ''));
  if (!safeEqual(candidateHash, String(user.passwordHash))) {
    throw new Error('Mật khẩu không chính xác.');
  }

  var session = createServerSession(user);
  withWriteLock(function () {
    upsertRowById('USERS', { id: user.id, lastLoginAt: new Date().toISOString() });
    logActivity('staff', 'Đăng nhập Google Sheets API', user.displayName + ' (' + user.username + ')', user.displayName, 'live');
  });

  return { session: session };
}

function handleLogout(payload) {
  var session = getSessionFromToken(payload && payload.sessionToken);
  revokeServerSession(payload && payload.sessionToken);
  if (session) {
    logActivity('staff', 'Đăng xuất', session.displayName + ' (' + session.username + ')', session.displayName, 'live');
  }
  return { loggedOut: true };
}

function handleSetPassword(payload) {
  var newPassword = String(payload.newPassword || '');
  if (newPassword.length < 6) {
    throw new Error('Mật khẩu phải có tối thiểu 6 ký tự.');
  }
  return withWriteLock(function () {
    var users = readSheetObjects('USERS');
    var target = users.find(function (u) {
      return String(u.id) === String(payload.userId) || String(u.username).toLowerCase() === String(payload.username || '').toLowerCase();
    });
    if (!target) throw new Error('Không tìm thấy tài khoản.');

    // Nếu đã có mật khẩu thì bắt buộc xác thực mật khẩu hiện tại hoặc quyền quản lý nhân viên
    if (target.passwordHash) {
      if (payload.currentPassword) {
        var check = hashPasswordServer(String(payload.currentPassword), String(target.passwordSalt || ''));
        if (!safeEqual(check, String(target.passwordHash))) {
          throw new Error('Mật khẩu hiện tại không chính xác.');
        }
      } else {
        requireAuth(payload, 'manageStaff');
      }
    }

    var salt = generateRandomHex(16);
    var hash = hashPasswordServer(newPassword, salt);
    upsertRowById('USERS', {
      id: target.id,
      passwordHash: hash,
      passwordSalt: salt,
    });
    bumpDbVersion();
    logActivity('staff', 'Cập nhật mật khẩu tài khoản', target.username, target.displayName, 'live');
    return { updated: true };
  });
}

function stripCredentials(user) {
  var copy = Object.assign({}, user);
  delete copy.passwordHash;
  delete copy.passwordSalt;
  copy.hasPassword = Boolean(user.passwordHash);
  copy.permissions = parseJsonSafe(user.permissionsJson, []);
  return copy;
}
