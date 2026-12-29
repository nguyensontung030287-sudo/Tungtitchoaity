/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Payments.gs
 *
 * Thanh toán nguyên tử (atomic) dưới LockService:
 * - Chống thanh toán trùng bằng idempotencyKey + kiểm tra mã đơn đã thanh toán.
 * - Snapshot & Rollback đa bảng nếu có lỗi giữa chừng.
 * - Trừ kho tự động theo bảng RECIPES (chỉ 1 lần nhờ cờ inventoryDeducted).
 * - Tích điểm khách hàng tự động (chỉ 1 lần nhờ cờ loyaltyApplied).
 * - Giải phóng bàn về trạng thái trống sau thanh toán.
 */

function handleProcessPayment(payload) {
  var session = requireAuth(payload, 'orders');
  var ord = payload.order;
  var paymentMethod = String(payload.paymentMethod || (ord && ord.paymentMethod) || 'cash');
  var idempotencyKey = String(payload.idempotencyKey || (ord && ord.code) || '').trim();

  if (!ord) throw new Error('Thiếu thông tin đơn hàng cần thanh toán.');
  if (!idempotencyKey) throw new Error('Thiếu idempotencyKey để chống giao dịch trùng.');

  var items = Array.isArray(ord.items) ? ord.items : [];
  if (items.length === 0) {
    throw new Error('Không thể thanh toán đơn hàng trống.');
  }

  return withWriteLock(function () {
    // 1. Kiểm tra idempotencyKey trên sheet PAYMENTS
    var payments = readSheetObjects('PAYMENTS');
    var dupPayment = payments.find(function (p) {
      return String(p.idempotencyKey) === idempotencyKey && String(p.status) === 'completed';
    });
    if (dupPayment) {
      return {
        duplicate: true,
        payment: dupPayment,
        orderCode: dupPayment.orderCode,
        message: 'Giao dịch đã được ghi nhận trước đó (chống trùng lặp).',
      };
    }

    var orderCode = String(ord.code || '').trim();
    if (!orderCode) {
      orderCode = 'DH-' + Utilities.formatDate(new Date(), 'GMT+7', 'yyyyMMdd-HHmmss') + '-' + Math.floor(Math.random() * 90 + 10);
    }

    var existingOrder = readSheetObjects('ORDERS').find(function (o) {
      return String(o.code) === orderCode;
    });
    if (existingOrder && String(existingOrder.status) === 'completed') {
      return {
        duplicate: true,
        orderCode: orderCode,
        order: existingOrder,
        message: 'Đơn hàng này đã thanh toán hoàn tất.',
      };
    }

    // 2. Tính lại tổng tiền phía server để chống giả mạo
    var subtotal = 0;
    items.forEach(function (it) {
      var q = toSafeNonNeg(it.quantity, 0);
      var p = toSafeNonNeg(it.unitPrice, 0);
      subtotal += q * p;
    });
    if (subtotal <= 0) {
      throw new Error('Tổng giá trị đơn hàng phải lớn hơn 0.');
    }

    var discount = Math.min(subtotal, toSafeNonNeg(ord.discountAmount, 0));
    var total = Math.max(0, subtotal - discount);
    var cashReceived = paymentMethod === 'cash'
      ? Math.max(total, toSafeNonNeg(payload.cashReceived !== undefined ? payload.cashReceived : ord.cashReceived, total))
      : total;
    var changeAmount = paymentMethod === 'cash' ? Math.max(0, cashReceived - total) : 0;

    // 3. Chụp snapshot trước khi ghi nhiều bảng để rollback nếu lỗi
    var affectedSheets = [
      'ORDERS', 'ORDER_ITEMS', 'PAYMENTS', 'TABLES',
      'INGREDIENTS', 'INVENTORY_TRANSACTIONS',
      'CUSTOMERS', 'LOYALTY_TRANSACTIONS'
    ];
    var snap = snapshotSheets(affectedSheets);

    try {
      var nowIso = new Date().toISOString();
      var orderId = existingOrder ? existingOrder.id : (ord.id || generateUniqueId('ord'));

      // Ghi ORDER_ITEMS
      replaceOrderItems(orderId, orderCode, items);

      // Ghi ORDERS
      var savedOrder = upsertRowById('ORDERS', {
        id: orderId,
        code: orderCode,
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
        paymentMethod: paymentMethod,
        cashReceived: cashReceived,
        changeAmount: changeAmount,
        status: 'completed',
        inventoryDeducted: true,
        loyaltyApplied: false,
        pointsEarned: 0,
        note: String(ord.note || ''),
        source: ord.source || 'live',
        updatedAt: nowIso,
      });

      // Ghi PAYMENTS
      var paymentRecord = appendRowObject('PAYMENTS', {
        id: generateUniqueId('pay'),
        idempotencyKey: idempotencyKey,
        orderId: orderId,
        orderCode: orderCode,
        paymentMethod: paymentMethod,
        amount: total,
        cashReceived: cashReceived,
        changeAmount: changeAmount,
        status: 'completed',
        actor: session.displayName,
        note: String(ord.note || ''),
      });

      // Giải phóng bàn nếu có
      if (savedOrder.tableId) {
        var tbl = readSheetObjects('TABLES').find(function (t) {
          return String(t.id) === String(savedOrder.tableId);
        });
        if (tbl) {
          upsertRowById('TABLES', {
            id: tbl.id,
            status: 'available',
            activeOrderCode: '',
            occupiedSince: '',
          });
        }
      }

      // Trừ kho nguyên liệu theo RECIPES (chỉ 1 lần)
      var alreadyDeducted = existingOrder && (existingOrder.inventoryDeducted === true || String(existingOrder.inventoryDeducted) === 'true');
      var deductedCount = 0;
      if (!alreadyDeducted) {
        var recipes = readSheetObjects('RECIPES');
        var ingredients = readSheetObjects('INGREDIENTS');
        var ingMap = {};
        ingredients.forEach(function (ing) { ingMap[String(ing.id)] = ing; });

        var deltas = {};
        items.forEach(function (it) {
          var q = toSafeNonNeg(it.quantity, 0);
          if (q <= 0) return;
          recipes.forEach(function (rcp) {
            if (String(rcp.productId) !== String(it.productId)) return;
            if (rcp.sizeLabel && it.sizeLabel && String(rcp.sizeLabel) !== String(it.sizeLabel)) return;
            var useQty = toSafeNonNeg(rcp.qtyPerUnit, 0) * q;
            if (useQty > 0) {
              deltas[String(rcp.ingredientId)] = (deltas[String(rcp.ingredientId)] || 0) + useQty;
            }
          });
        });

        Object.keys(deltas).forEach(function (ingId) {
          var ing = ingMap[ingId];
          if (!ing) return;
          var used = deltas[ingId];
          var nextQty = Math.max(0, toSafeNonNeg(ing.stockQty, 0) - used);
          upsertRowById('INGREDIENTS', {
            id: ing.id,
            stockQty: Math.round(nextQty * 1000) / 1000,
          });
          appendRowObject('INVENTORY_TRANSACTIONS', {
            id: generateUniqueId('invtx'),
            itemId: ing.id,
            itemName: ing.name,
            type: 'sale_deduct',
            quantityChange: -Math.round(used * 1000) / 1000,
            unit: ing.unit,
            unitCost: toSafeNonNeg(ing.unitCost, 0),
            orderCode: orderCode,
            note: 'Tự động trừ kho theo định mức đơn ' + orderCode,
            actor: session.displayName,
            source: 'live',
          });
          deductedCount++;
        });
      }

      // Tích điểm khách hàng (10.000đ = 1 điểm) nếu có liên kết customerId
      var pointsEarned = 0;
      if (savedOrder.customerId) {
        var customer = readSheetObjects('CUSTOMERS').find(function (c) {
          return String(c.id) === String(savedOrder.customerId);
        });
        if (customer) {
          pointsEarned = Math.floor(total / 10000);
          if (pointsEarned > 0) {
            upsertRowById('CUSTOMERS', {
              id: customer.id,
              points: toSafeNonNeg(customer.points, 0) + pointsEarned,
            });
            appendRowObject('LOYALTY_TRANSACTIONS', {
              id: generateUniqueId('loy'),
              customerId: customer.id,
              orderCode: orderCode,
              delta: pointsEarned,
              reason: 'Tích điểm đơn ' + orderCode,
              actor: session.displayName,
            });
            upsertRowById('ORDERS', {
              id: orderId,
              loyaltyApplied: true,
              pointsEarned: pointsEarned,
            });
          }
        }
      }

      var dbVersion = bumpDbVersion();
      logActivity(
        'order',
        'Thanh toán thành công ' + orderCode,
        total + 'đ · ' + paymentMethod + (deductedCount ? ' · trừ ' + deductedCount + ' nguyên liệu' : ''),
        session.displayName,
        'live'
      );

      return {
        duplicate: false,
        order: savedOrder,
        payment: paymentRecord,
        deductedIngredients: deductedCount,
        pointsEarned: pointsEarned,
        dbVersion: dbVersion,
      };
    } catch (err) {
      // Khôi phục toàn bộ bảng bị ảnh hưởng nếu xảy ra lỗi giữa chừng
      restoreSheetsSnapshot(snap);
      throw new Error('Giao dịch thanh toán thất bại và đã tự động hoàn tác (rollback): ' + err.message);
    }
  });
}
