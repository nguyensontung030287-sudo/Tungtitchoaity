/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Inventory.gs
 *
 * Quản lý INGREDIENTS, RECIPES, INVENTORY_TRANSACTIONS,
 * SUPPLIERS, PURCHASE_ORDERS và PURCHASE_ORDER_ITEMS.
 * - Kiểm tra quyền adjustInventory trước khi điều chỉnh tồn hoặc xác nhận phiếu nhập.
 * - Chống cộng kho 2 lần nhờ cờ stockApplied trên PURCHASE_ORDERS.
 */

function handleGetInventory() {
  return {
    ingredients: readSheetObjects('INGREDIENTS').map(function (i) {
      return Object.assign({}, i, {
        stockQty: toSafeNonNeg(i.stockQty, 0),
        minThreshold: toSafeNonNeg(i.minThreshold, 0),
        unitCost: toSafeNonNeg(i.unitCost, 0),
      });
    }),
    recipes: readSheetObjects('RECIPES').map(function (r) {
      return Object.assign({}, r, {
        qtyPerUnit: toSafeNonNeg(r.qtyPerUnit, 0),
      });
    }),
    inventoryTransactions: readSheetObjects('INVENTORY_TRANSACTIONS'),
    suppliers: readSheetObjects('SUPPLIERS'),
    purchaseOrders: readSheetObjects('PURCHASE_ORDERS'),
    purchaseOrderItems: readSheetObjects('PURCHASE_ORDER_ITEMS'),
  };
}

function handleUpsertIngredient(payload) {
  var session = requireAuth(payload, 'adjustInventory');
  var ing = payload.ingredient;
  if (!ing || !ing.name || !String(ing.name).trim()) {
    throw new Error('Tên nguyên liệu không được để trống.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('INGREDIENTS', {
      id: ing.id || generateUniqueId('ing'),
      sku: String(ing.sku || ('NL' + Date.now().toString().slice(-4))),
      name: String(ing.name).trim(),
      category: String(ing.category || 'Nguyên liệu pha chế'),
      unit: String(ing.unit || 'g'),
      stockQty: toSafeNonNeg(ing.stockQty, 0),
      minThreshold: toSafeNonNeg(ing.minThreshold, 0),
      unitCost: toSafeNonNeg(ing.unitCost, 0),
      supplier: String(ing.supplier || ''),
      source: ing.source || 'live',
    });
    var dbVersion = bumpDbVersion();
    logActivity('inventory', 'Cập nhật nguyên liệu', record.name, session.displayName, 'live');
    return { ingredient: record, dbVersion: dbVersion };
  });
}

function handleAdjustInventory(payload) {
  var session = requireAuth(payload, 'adjustInventory');
  var itemId = String(payload.itemId || '').trim();
  var delta = toSafeNumber(payload.quantityChange, 0);
  var type = String(payload.type || 'adjust');
  var note = String(payload.note || '').trim();

  if (!itemId) throw new Error('Thiếu mã nguyên liệu.');
  if (delta === 0) throw new Error('Số lượng điều chỉnh phải khác 0.');

  return withWriteLock(function () {
    var ing = readSheetObjects('INGREDIENTS').find(function (i) {
      return String(i.id) === itemId;
    });
    if (!ing) throw new Error('Không tìm thấy nguyên liệu.');

    var currentQty = toSafeNonNeg(ing.stockQty, 0);
    var nextQty = currentQty + delta;
    if (nextQty < 0) {
      throw new Error('Không thể xuất vượt quá tồn kho hiện tại (' + currentQty + ' ' + ing.unit + ').');
    }

    var updated = upsertRowById('INGREDIENTS', {
      id: ing.id,
      stockQty: Math.round(nextQty * 1000) / 1000,
      unitCost: payload.unitCost !== undefined ? toSafeNonNeg(payload.unitCost, ing.unitCost) : ing.unitCost,
    });

    var tx = appendRowObject('INVENTORY_TRANSACTIONS', {
      id: generateUniqueId('invtx'),
      itemId: ing.id,
      itemName: ing.name,
      type: type,
      quantityChange: delta,
      unit: ing.unit,
      unitCost: toSafeNonNeg(updated.unitCost, 0),
      orderCode: String(payload.orderCode || ''),
      note: note || ('Điều chỉnh bởi ' + session.displayName),
      actor: session.displayName,
      source: 'live',
    });

    var dbVersion = bumpDbVersion();
    logActivity('inventory', 'Điều chỉnh kho: ' + ing.name, (delta > 0 ? '+' : '') + delta + ' ' + ing.unit, session.displayName, 'live');
    return { ingredient: updated, transaction: tx, dbVersion: dbVersion };
  });
}

function handleUpsertRecipe(payload) {
  var session = requireAuth(payload, 'adjustInventory');
  var rcp = payload.recipe;
  if (!rcp || !rcp.productId || !rcp.ingredientId) {
    throw new Error('Thiếu productId hoặc ingredientId cho định mức.');
  }
  var qty = toSafeNonNeg(rcp.qtyPerUnit, 0);
  if (qty <= 0) {
    throw new Error('Định mức tiêu hao phải lớn hơn 0.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('RECIPES', {
      id: rcp.id || (rcp.productId + '-' + rcp.ingredientId + (rcp.sizeLabel ? '-' + rcp.sizeLabel : '')),
      productId: String(rcp.productId),
      ingredientId: String(rcp.ingredientId),
      qtyPerUnit: qty,
      sizeLabel: String(rcp.sizeLabel || ''),
    });
    var dbVersion = bumpDbVersion();
    logActivity('inventory', 'Cập nhật định mức nguyên liệu', record.productId + ' ← ' + record.ingredientId, session.displayName, 'live');
    return { recipe: record, dbVersion: dbVersion };
  });
}

function handleUpsertSupplier(payload) {
  var session = requireAuth(payload, 'adjustInventory');
  var sup = payload.supplier;
  if (!sup || !sup.name || !String(sup.name).trim()) {
    throw new Error('Tên nhà cung cấp không được để trống.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('SUPPLIERS', {
      id: sup.id || generateUniqueId('sup'),
      code: String(sup.code || ('NCC' + Date.now().toString().slice(-4))),
      name: String(sup.name).trim(),
      phone: String(sup.phone || ''),
      address: String(sup.address || ''),
      contactPerson: String(sup.contactPerson || ''),
      note: String(sup.note || ''),
    });
    var dbVersion = bumpDbVersion();
    logActivity('inventory', 'Cập nhật nhà cung cấp', record.name, session.displayName, 'live');
    return { supplier: record, dbVersion: dbVersion };
  });
}

function handleConfirmPurchaseOrder(payload) {
  var session = requireAuth(payload, 'adjustInventory');
  var poCode = String(payload.purchaseOrderCode || '').trim();
  if (!poCode) throw new Error('Thiếu mã phiếu nhập.');

  return withWriteLock(function () {
    var po = readSheetObjects('PURCHASE_ORDERS').find(function (p) {
      return String(p.code) === poCode || String(p.id) === poCode;
    });
    if (!po) throw new Error('Không tìm thấy phiếu nhập: ' + poCode);

    // Chống cộng kho 2 lần
    if (po.stockApplied === true || String(po.stockApplied) === 'true' || String(po.status) === 'confirmed') {
      return { purchaseOrder: po, duplicate: true, message: 'Phiếu nhập đã được xác nhận trước đó.' };
    }

    var snap = snapshotSheets(['PURCHASE_ORDERS', 'INGREDIENTS', 'INVENTORY_TRANSACTIONS']);
    try {
      var poItems = readSheetObjects('PURCHASE_ORDER_ITEMS').filter(function (it) {
        return String(it.purchaseOrderCode) === String(po.code) || String(it.purchaseOrderId) === String(po.id);
      });
      if (poItems.length === 0) {
        throw new Error('Phiếu nhập không có dòng nguyên liệu nào.');
      }

      var ingList = readSheetObjects('INGREDIENTS');
      var ingMap = {};
      ingList.forEach(function (i) { ingMap[String(i.id)] = i; });

      poItems.forEach(function (it) {
        var ing = ingMap[String(it.ingredientId)];
        if (!ing) return;
        var addQty = toSafeNonNeg(it.quantity, 0);
        if (addQty <= 0) return;
        var nextQty = toSafeNonNeg(ing.stockQty, 0) + addQty;
        var nextCost = toSafeNonNeg(it.unitCost, ing.unitCost);

        upsertRowById('INGREDIENTS', {
          id: ing.id,
          stockQty: Math.round(nextQty * 1000) / 1000,
          unitCost: nextCost,
        });

        appendRowObject('INVENTORY_TRANSACTIONS', {
          id: generateUniqueId('invtx'),
          itemId: ing.id,
          itemName: ing.name,
          type: 'import',
          quantityChange: addQty,
          unit: ing.unit,
          unitCost: nextCost,
          orderCode: po.code,
          note: 'Xác nhận phiếu nhập ' + po.code,
          actor: session.displayName,
          source: 'live',
        });
      });

      var updatedPo = upsertRowById('PURCHASE_ORDERS', {
        id: po.id,
        status: 'confirmed',
        stockApplied: true,
        confirmedAt: new Date().toISOString(),
        confirmedBy: session.displayName,
      });

      var dbVersion = bumpDbVersion();
      logActivity('inventory', 'Xác nhận phiếu nhập ' + po.code, po.supplierName, session.displayName, 'live');
      return { purchaseOrder: updatedPo, duplicate: false, dbVersion: dbVersion };
    } catch (err) {
      restoreSheetsSnapshot(snap);
      throw err;
    }
  });
}
