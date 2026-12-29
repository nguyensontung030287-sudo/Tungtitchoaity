/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Products.gs
 *
 * Quản lý CATEGORIES, PRODUCTS, PRODUCT_SIZES, TOPPINGS và TABLES.
 * Áp dụng kiểm tra quyền phía máy chủ cho updatePrice và deleteProduct.
 */

function handleGetCatalog() {
  return {
    categories: readSheetObjects('CATEGORIES'),
    products: readSheetObjects('PRODUCTS').map(function (p) {
      return Object.assign({}, p, {
        hasSizes: p.hasSizes === true || String(p.hasSizes) === 'true',
        isHidden: p.isHidden === true || String(p.isHidden) === 'true',
        price: toSafeNonNeg(p.price, 0),
        priceM: p.priceM !== '' && p.priceM !== undefined ? toSafeNonNeg(p.priceM, 0) : '',
        priceL: p.priceL !== '' && p.priceL !== undefined ? toSafeNonNeg(p.priceL, 0) : '',
        toppingIds: parseJsonSafe(p.toppingIdsJson, []),
      });
    }),
    productSizes: readSheetObjects('PRODUCT_SIZES'),
    toppings: readSheetObjects('TOPPINGS').map(function (t) {
      return Object.assign({}, t, {
        price: toSafeNonNeg(t.price, 0),
        isAvailable: t.isAvailable !== false && String(t.isAvailable) !== 'false',
      });
    }),
    tables: readSheetObjects('TABLES').map(function (tb) {
      return Object.assign({}, tb, {
        capacity: toSafeNonNeg(tb.capacity, 4),
      });
    }),
  };
}

function handleUpsertProduct(payload) {
  var session = requireAuth(payload, 'menu');
  var prod = payload.product;
  if (!prod || !prod.name || !String(prod.name).trim()) {
    throw new Error('Tên sản phẩm không được để trống.');
  }

  var hasSizes = Boolean(prod.hasSizes);
  var price = toSafeNonNeg(prod.price, 0);
  var priceM = prod.priceM !== undefined && prod.priceM !== '' ? toSafeNonNeg(prod.priceM, 0) : '';
  var priceL = prod.priceL !== undefined && prod.priceL !== '' ? toSafeNonNeg(prod.priceL, 0) : '';

  if (hasSizes && priceM === '' && priceL === '' && price <= 0) {
    throw new Error('Vui lòng nhập giá bán hợp lệ (>= 0) cho sản phẩm.');
  }

  return withWriteLock(function () {
    var record = upsertRowById('PRODUCTS', {
      id: prod.id || generateUniqueId('prd'),
      code: prod.code || ('SP' + Date.now().toString().slice(-4)),
      name: String(prod.name).trim(),
      categoryId: String(prod.categoryId || prod.category || ''),
      hasSizes: hasSizes,
      price: price,
      priceM: priceM,
      priceL: priceL,
      imageUrl: String(prod.imageUrl || ''),
      description: String(prod.description || ''),
      isHidden: Boolean(prod.isHidden),
      toppingIdsJson: JSON.stringify(Array.isArray(prod.toppingIds) ? prod.toppingIds : []),
    });

    // Đồng bộ bảng PRODUCT_SIZES nếu sản phẩm có size
    if (hasSizes) {
      if (priceM !== '') {
        upsertRowById('PRODUCT_SIZES', {
          id: record.id + '-M',
          productId: record.id,
          sizeLabel: 'M',
          price: priceM,
        });
      }
      if (priceL !== '') {
        upsertRowById('PRODUCT_SIZES', {
          id: record.id + '-L',
          productId: record.id,
          sizeLabel: 'L',
          price: priceL,
        });
      }
    }

    var dbVersion = bumpDbVersion();
    logActivity('menu', 'Cập nhật sản phẩm', record.name, session.displayName, 'live');
    return { product: record, dbVersion: dbVersion };
  });
}

function handleUpdateProductPrice(payload) {
  var session = requireAuth(payload, 'updatePrice');
  var productId = String(payload.productId || '').trim();
  if (!productId) throw new Error('Thiếu mã sản phẩm.');

  return withWriteLock(function () {
    var existing = readSheetObjects('PRODUCTS').find(function (p) {
      return String(p.id) === productId;
    });
    if (!existing) throw new Error('Không tìm thấy sản phẩm.');

    var patch = { id: productId };
    if (payload.price !== undefined) patch.price = toSafeNonNeg(payload.price, 0);
    if (payload.priceM !== undefined) patch.priceM = toSafeNonNeg(payload.priceM, 0);
    if (payload.priceL !== undefined) patch.priceL = toSafeNonNeg(payload.priceL, 0);

    var updated = upsertRowById('PRODUCTS', patch);
    if (patch.priceM !== undefined) {
      upsertRowById('PRODUCT_SIZES', {
        id: productId + '-M',
        productId: productId,
        sizeLabel: 'M',
        price: patch.priceM,
      });
    }
    if (patch.priceL !== undefined) {
      upsertRowById('PRODUCT_SIZES', {
        id: productId + '-L',
        productId: productId,
        sizeLabel: 'L',
        price: patch.priceL,
      });
    }

    var dbVersion = bumpDbVersion();
    logActivity(
      'menu',
      'Cập nhật giá bán',
      existing.name + ' (bởi ' + session.displayName + ')',
      session.displayName,
      'live'
    );
    return { product: updated, dbVersion: dbVersion };
  });
}

function handleDeleteProduct(payload) {
  var session = requireAuth(payload, 'deleteProduct');
  var productId = String(payload.productId || '').trim();
  if (!productId) throw new Error('Thiếu mã sản phẩm cần xóa.');

  return withWriteLock(function () {
    var existing = readSheetObjects('PRODUCTS').find(function (p) {
      return String(p.id) === productId;
    });
    if (!existing) throw new Error('Không tìm thấy sản phẩm.');

    deleteRowById('PRODUCTS', productId);
    // Dọn size liên quan
    var sizes = readSheetObjects('PRODUCT_SIZES');
    sizes.forEach(function (sz) {
      if (String(sz.productId) === productId) {
        deleteRowById('PRODUCT_SIZES', sz.id);
      }
    });

    var dbVersion = bumpDbVersion();
    logActivity('menu', 'Xóa sản phẩm', existing.name, session.displayName, 'live');
    return { deletedId: productId, dbVersion: dbVersion };
  });
}

function handleUpsertCategory(payload) {
  var session = requireAuth(payload, 'menu');
  var cat = payload.category;
  if (!cat || !cat.name || !String(cat.name).trim()) {
    throw new Error('Tên danh mục không được để trống.');
  }
  return withWriteLock(function () {
    var record = upsertRowById('CATEGORIES', {
      id: cat.id || generateUniqueId('cat'),
      name: String(cat.name).trim(),
      description: String(cat.description || ''),
      sortOrder: toSafeNonNeg(cat.sortOrder, 0),
    });
    var dbVersion = bumpDbVersion();
    logActivity('menu', 'Cập nhật danh mục', record.name, session.displayName, 'live');
    return { category: record, dbVersion: dbVersion };
  });
}

function handleUpsertTopping(payload) {
  var session = requireAuth(payload, 'menu');
  var top = payload.topping;
  if (!top || !top.name || !String(top.name).trim()) {
    throw new Error('Tên topping không được để trống.');
  }
  return withWriteLock(function () {
    var record = upsertRowById('TOPPINGS', {
      id: top.id || generateUniqueId('top'),
      name: String(top.name).trim(),
      price: toSafeNonNeg(top.price, 0),
      isAvailable: top.isAvailable !== false,
    });
    var dbVersion = bumpDbVersion();
    logActivity('menu', 'Cập nhật topping', record.name, session.displayName, 'live');
    return { topping: record, dbVersion: dbVersion };
  });
}

function handleUpsertTable(payload) {
  var session = requireAuth(payload, 'tables');
  var tb = payload.table;
  if (!tb || !tb.name || !String(tb.name).trim()) {
    throw new Error('Tên bàn không được để trống.');
  }
  var allowedStatuses = ['available', 'occupied', 'reserved', 'waiting_payment'];
  var status = allowedStatuses.indexOf(tb.status) !== -1 ? tb.status : 'available';

  return withWriteLock(function () {
    var record = upsertRowById('TABLES', {
      id: tb.id || generateUniqueId('tbl'),
      name: String(tb.name).trim(),
      area: String(tb.area || 'Tầng 1'),
      capacity: Math.max(1, toSafeNonNeg(tb.capacity, 4)),
      status: status,
      activeOrderCode: tb.activeOrderCode ? String(tb.activeOrderCode) : '',
      occupiedSince: tb.occupiedSince ? String(tb.occupiedSince) : '',
      source: tb.source || 'live',
    });
    var dbVersion = bumpDbVersion();
    logActivity('table', 'Cập nhật bàn', record.name + ' → ' + record.status, session.displayName, 'live');
    return { table: record, dbVersion: dbVersion };
  });
}

function handleDeleteTable(payload) {
  var session = requireAuth(payload, 'tables');
  var tableId = String(payload.tableId || '').trim();
  if (!tableId) throw new Error('Thiếu mã bàn cần xóa.');

  return withWriteLock(function () {
    var table = readSheetObjects('TABLES').find(function (t) {
      return String(t.id) === tableId;
    });
    if (!table) throw new Error('Không tìm thấy bàn.');
    if (String(table.status) === 'occupied' || String(table.status) === 'waiting_payment') {
      throw new Error('Không thể xóa bàn đang phục vụ hoặc chờ thanh toán.');
    }
    deleteRowById('TABLES', tableId);
    var dbVersion = bumpDbVersion();
    logActivity('table', 'Xóa bàn', table.name, session.displayName, 'live');
    return { deletedId: tableId, dbVersion: dbVersion };
  });
}
