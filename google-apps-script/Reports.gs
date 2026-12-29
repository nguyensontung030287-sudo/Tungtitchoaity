/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Reports.gs
 *
 * Tổng hợp báo cáo trực tiếp từ dữ liệu thực trên Google Sheets.
 * Yêu cầu quyền viewReports phía máy chủ.
 * Không tính trùng chi phí nguyên vật liệu đã ghi nhận qua giá vốn (isCogsRecorded).
 */

function handleGetReports(payload) {
  requireAuth(payload, 'viewReports');

  var fromIso = payload && payload.fromDate ? String(payload.fromDate) : '';
  var toIso = payload && payload.toDate ? String(payload.toDate) : '';

  var orders = readSheetObjects('ORDERS');
  var orderItems = readSheetObjects('ORDER_ITEMS');
  var expenses = readSheetObjects('EXPENSES');
  var ingredients = readSheetObjects('INGREDIENTS');
  var purchaseOrders = readSheetObjects('PURCHASE_ORDERS');

  function inRange(dateStr) {
    var d = String(dateStr || '').slice(0, 10);
    if (!d) return true;
    if (fromIso && d < fromIso.slice(0, 10)) return false;
    if (toIso && d > toIso.slice(0, 10)) return false;
    return true;
  }

  var completedOrders = orders.filter(function (o) {
    return String(o.status) === 'completed' && inRange(o.createdAt);
  });

  var completedCodes = {};
  var revenue = 0;
  var staffMap = {};
  var dailyMap = {};

  completedOrders.forEach(function (o) {
    var amt = toSafeNonNeg(o.totalAmount, 0);
    revenue += amt;
    completedCodes[String(o.code)] = true;

    var staff = String(o.staffName || 'Không rõ');
    if (!staffMap[staff]) staffMap[staff] = { staffName: staff, orders: 0, revenue: 0 };
    staffMap[staff].orders += 1;
    staffMap[staff].revenue += amt;

    var day = String(o.createdAt || '').slice(0, 10) || 'unknown';
    dailyMap[day] = (dailyMap[day] || 0) + amt;
  });

  var productMap = {};
  var categoryMap = {};
  orderItems.forEach(function (it) {
    if (!completedCodes[String(it.orderCode)]) return;
    var pName = String(it.productName || 'Khác');
    var cat = String(it.category || 'Khác');
    var qty = toSafeNonNeg(it.quantity, 0);
    var total = toSafeNonNeg(it.lineTotal, 0);

    if (!productMap[pName]) productMap[pName] = { productName: pName, quantity: 0, revenue: 0 };
    productMap[pName].quantity += qty;
    productMap[pName].revenue += total;

    categoryMap[cat] = (categoryMap[cat] || 0) + total;
  });

  var operatingExpenses = 0;
  var cogsExcluded = 0;
  var expenseByCategory = {};

  expenses.forEach(function (e) {
    if (!inRange(e.createdAt)) return;
    var amt = toSafeNonNeg(e.amount, 0);
    var isCogs = e.isCogsRecorded === true || String(e.isCogsRecorded) === 'true';
    if (isCogs) {
      cogsExcluded += amt;
      return;
    }
    operatingExpenses += amt;
    var cat = String(e.category || 'Chi phí khác');
    expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
  });

  var inventoryValue = 0;
  var lowStockCount = 0;
  ingredients.forEach(function (ing) {
    var q = toSafeNonNeg(ing.stockQty, 0);
    var min = toSafeNonNeg(ing.minThreshold, 0);
    var cost = toSafeNonNeg(ing.unitCost, 0);
    inventoryValue += q * cost;
    if (q <= min) lowStockCount += 1;
  });

  var confirmedImportTotal = 0;
  purchaseOrders.forEach(function (po) {
    if (String(po.status) === 'confirmed' && inRange(po.importDate || po.createdAt)) {
      confirmedImportTotal += toSafeNonNeg(po.totalAmount, 0);
    }
  });

  var topProducts = Object.keys(productMap)
    .map(function (k) { return productMap[k]; })
    .sort(function (a, b) { return b.quantity - a.quantity; })
    .slice(0, 10);

  return {
    range: { fromDate: fromIso, toDate: toIso },
    summary: {
      revenue: revenue,
      orderCount: completedOrders.length,
      averageOrderValue: completedOrders.length > 0 ? Math.round(revenue / completedOrders.length) : 0,
      operatingExpenses: operatingExpenses,
      cogsExcluded: cogsExcluded,
      estimatedProfit: revenue - operatingExpenses,
      inventoryValue: inventoryValue,
      lowStockCount: lowStockCount,
      confirmedImportTotal: confirmedImportTotal,
    },
    dailyRevenue: Object.keys(dailyMap).sort().map(function (d) { return { date: d, revenue: dailyMap[d] }; }),
    topProducts: topProducts,
    revenueByCategory: categoryMap,
    expenseByCategory: expenseByCategory,
    staffReport: Object.keys(staffMap).map(function (k) { return staffMap[k]; }),
    dbVersion: getDbVersion(),
  };
}
