/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Orders.gs
 *
 * Quản lý ORDERS và ORDER_ITEMS.
 * - Tạo đơn mới / cập nhật món cho đơn đang mở (chưa thanh toán).
 * - Không cho chỉnh sửa âm thầm đơn đã hoàn tất.
 * - Hủy / hoàn tiền bắt buộc ghi nhận lý do + kiểm tra quyền refundOrder.
 */

function handleGetOrders(payload) {
  var orders = readSheetObjects('ORDERS');
  var items = readSheetObjects('ORDER_ITEMS');
  var byOrder = {};

  items.forEach(function (it) {
    var key = String(it.orderCode || it.orderId || '');
    if (!byOrder[key]) byOrder[key] = [];
    byOrder[key].push({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      category: it.category,
      sizeLabel: it.sizeLabel,
      toppings: parseJsonSafe(it.toppingsJson, []),
      note: it.note || '',
      quantity: toSafeNonNeg(it.quantity, 0),
      unitPrice: toSafeNonNeg(it.unitPrice, 0),
      lineTotal: toSafeNonNeg(it.lineTotal, 0),
    });
  });

  var result = orders.map(function (o) {
    var code = String(o.code || o.id);
    return Object.assign({}, o, {
      subtotalAmount: toSafeNonNeg(o.subtotalAmount, 0),
      discountAmount: toSafeNonNeg(o.discountAmount, 0),
      totalAmount: toSafeNonNeg(o.totalAmount, 0),
      cashReceived: toSafeNonNeg(o.cashReceived, 0),
      changeAmount: toSafeNonNeg(o.changeAmount, 0),
      pointsEarned: toSafeNonNeg(o.pointsEarned, 0),
      inventoryDeducted: o.inventoryDeducted === true || String(o.inventoryDeducted) === 'true',
      loyaltyApplied: o.loyaltyApplied === true || String(o.loyaltyApplied) === 'true',
      items: byOrder[code] || byOrder[String(o.id)] || [],
    });
  });

  if (payload && payload.status) {
    result = result.filter(function (o) { return String(o.status) === String(payload.status); });
  }
  return { orders: result };
}

function replaceOrderItems(orderId, orderCode, items) {
  var existingItems = readSheetObjects('ORDER_ITEMS');
  existingItems.forEach(function (it) {
    if (String(it.orderCode) === String(orderCode) || String(it.orderId) === String(orderId)) {
      deleteRowById('ORDER_ITEMS', it.id);
    }
  });

  var nowIso = new Date().toISOString();
  var subtotal = 0;
  items.forEach(function (item, idx) {
    var qty = Math.max(0, toSafeNonNeg(item.quantity, 0));
    var unitPrice = toSafeNonNeg(item.unitPrice, 0);
    if (qty <= 0) return;
    var lineTotal = qty * unitPrice;
    subtotal += lineTotal;
    appendRowObject('ORDER_ITEMS', {
      id: item.id || (orderCode + '-IT-' + (idx + 1)),
      orderId: orderId,
      orderCode: orderCode,
      productId: String(item.productId || ''),
      productName: String(item.productName || ''),
      category: String(item.category || ''),
      sizeLabel: String(item.sizeLabel || ''),
      toppingsJson: JSON.stringify(Array.isArray(item.toppings) ? item.toppings : []),
      note: String(item.note || ''),
      quantity: qty,
      unitPrice: unitPrice,
      lineTotal: lineTotal,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  });
  return subtotal;
}

function handleSaveOpenOrder(payload) {
  var session = requireAuth(payload, 'orders');
  var ord = payload.order;
  if (!ord) throw new Error('Thiếu dữ liệu đơn hàng.');

  var items = Array.isArray(ord.items) ? ord.items : [];
  if (items.length === 0) {
    throw new Error('Không thể lưu đơn hàng trống.');
  }

  return withWriteLock(function () {
    var orders = readSheetObjects('ORDERS');
    var code = String(ord.code || '').trim();
    if (!code) {
      code = 'DH-' + Utilities.formatDate(new Date(), 'GMT+7', 'yyyyMMdd-HHmmss') + '-' + Math.floor(Math.random() * 90 + 10);
    }

    var existing = orders.find(function (o) {
      return String(o.code) === code || (ord.id && String(o.id) === String(ord.id));
    });

    // Không cho phép chỉnh sửa âm thầm đơn đã hoàn tất
    if (existing && String(existing.status) === 'completed') {
      throw new Error('Đơn hàng ' + code + ' đã hoàn tất, không được chỉnh sửa trực tiếp.');
    }

    var orderId = existing ? existing.id : (ord.id || generateUniqueId('ord'));
    var subtotal = replaceOrderItems(orderId, code, items);
    if (subtotal <= 0 && items.every(function (i) { return toSafeNonNeg(i.quantity, 0) <= 0; })) {
      throw new Error('Đơn hàng phải có ít nhất 1 món với số lượng > 0.');
    }

    var discount = Math.min(subtotal, toSafeNonNeg(ord.discountAmount, 0));
    var total = Math.max(0, subtotal - discount);

    var saved = upsertRowById('ORDERS', {
      id: orderId,
      code: code,
      orderType: String(ord.orderType || (ord.tableId ? 'dine-in' : 'takeaway')),
      staffName: String(ord.staffName || session.displayName),
      customerId: String(ord.customerId || ''),
      customerName: String(ord.customerName || ''),
      customerPhone: String(ord.customerPhone || ''),
      tableId: String(ord.tableId || ''),
      tableLabel: String(ord.tableLabel || ''),
      subtotalAmount: subtotal,
      discountAmount: discount,
      promotionId: String(ord.promotionId || ''),
      promotionCode: String(ord.promotionCode || ''),
      totalAmount: total,
      paymentMethod: String(ord.paymentMethod || ''),
      cashReceived: 0,
      changeAmount: 0,
      status: String(ord.status || 'pending'),
      inventoryDeducted: false,
      loyaltyApplied: false,
      pointsEarned: 0,
      note: String(ord.note || ''),
      cancelReason: '',
      refundReason: '',
      source: ord.source || 'live',
    });

    // Nếu gắn bàn thì chuyển bàn sang trạng thái đang phục vụ
    if (saved.tableId) {
      var tbl = readSheetObjects('TABLES').find(function (t) { return String(t.id) === String(saved.tableId); });
      if (tbl) {
        upsertRowById('TABLES', {
          id: tbl.id,
          status: saved.status === 'waiting_payment' ? 'waiting_payment' : 'occupied',
          activeOrderCode: code,
          occupiedSince: tbl.occupiedSince || new Date().toISOString(),
        });
      }
    }

    var dbVersion = bumpDbVersion();
    logActivity('order', 'Lưu đơn đang phục vụ', code + ' (' + total + 'đ)', session.displayName, 'live');
    return { order: saved, dbVersion: dbVersion };
  });
}

function handleCancelOrder(payload) {
  var session = requireAuth(payload, 'orders');
  var orderCode = String(payload.orderCode || '').trim();
  var reason = String(payload.reason || '').trim();
  if (!orderCode) throw new Error('Thiếu mã đơn hàng.');
  if (!reason) throw new Error('Vui lòng nhập lý do hủy đơn.');

  return withWriteLock(function () {
    var existing = readSheetObjects('ORDERS').find(function (o) {
      return String(o.code) === orderCode || String(o.id) === orderCode;
    });
    if (!existing) throw new Error('Không tìm thấy đơn hàng: ' + orderCode);
    if (String(existing.status) === 'completed') {
      throw new Error('Đơn đã hoàn tất không thể hủy trực tiếp; vui lòng dùng nghiệp vụ hoàn tiền (refundOrder).');
    }
    if (String(existing.status) === 'cancelled') {
      return { order: existing, alreadyCancelled: true };
    }

    var updated = upsertRowById('ORDERS', {
      id: existing.id,
      status: 'cancelled',
      cancelReason: reason,
    });

    if (existing.tableId) {
      var tbl = readSheetObjects('TABLES').find(function (t) { return String(t.id) === String(existing.tableId); });
      if (tbl && String(tbl.activeOrderCode) === String(existing.code)) {
        upsertRowById('TABLES', {
          id: tbl.id,
          status: 'available',
          activeOrderCode: '',
          occupiedSince: '',
        });
      }
    }

    var dbVersion = bumpDbVersion();
    logActivity('order', 'Hủy đơn hàng ' + existing.code, 'Lý do: ' + reason, session.displayName, 'live');
    return { order: updated, dbVersion: dbVersion };
  });
}

function handleRefundOrder(payload) {
  var session = requireAuth(payload, 'refundOrder');
  var orderCode = String(payload.orderCode || '').trim();
  var reason = String(payload.reason || '').trim();
  if (!orderCode) throw new Error('Thiếu mã đơn hàng cần hoàn tiền.');
  if (!reason) throw new Error('Vui lòng nhập lý do hoàn tiền.');

  return withWriteLock(function () {
    var existing = readSheetObjects('ORDERS').find(function (o) {
      return String(o.code) === orderCode || String(o.id) === orderCode;
    });
    if (!existing) throw new Error('Không tìm thấy đơn hàng: ' + orderCode);
    if (String(existing.status) === 'refunded') {
      return { order: existing, alreadyRefunded: true };
    }
    if (String(existing.status) !== 'completed') {
      throw new Error('Chỉ có thể hoàn tiền cho đơn hàng đã thanh toán hoàn tất.');
    }

    var updated = upsertRowById('ORDERS', {
      id: existing.id,
      status: 'refunded',
      refundReason: reason,
    });

    appendRowObject('PAYMENTS', {
      id: generateUniqueId('pay'),
      idempotencyKey: 'refund:' + existing.code,
      orderId: existing.id,
      orderCode: existing.code,
      paymentMethod: existing.paymentMethod || 'cash',
      amount: -Math.abs(toSafeNonNeg(existing.totalAmount, 0)),
      cashReceived: 0,
      changeAmount: 0,
      status: 'refunded',
      actor: session.displayName,
      note: 'Hoàn tiền: ' + reason,
    });

    var dbVersion = bumpDbVersion();
    logActivity('order', 'Hoàn tiền hóa đơn ' + existing.code, 'Lý do: ' + reason, session.displayName, 'live');
    return { order: updated, dbVersion: dbVersion };
  });
}
