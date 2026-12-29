import {
  DateFilterPreset,
  ExpenseCategory,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MenuCategory,
  MenuProduct,
  OrderRecord,
  PurchaseOrderRecord,
  StaffMember,
} from '../types';
import {
  EXPENSE_CATEGORIES,
  ProfitBreakdown,
  computeProfitBreakdown,
  normalizeExpenseCategory,
} from './finance';
import {
  endOfDay,
  parseDateInputValue,
  startOfDay,
  toDateKey,
  toMonthKey,
  toShortDayLabel,
  toShortMonthLabel,
} from './format';

export type ReportGranularity = 'day' | 'week' | 'month' | 'year';

export interface DateRangeResult {
  start: Date;
  end: Date;
  startMs: number;
  endMs: number;
  label: string;
}

export const DATE_PRESET_LABELS: Record<DateFilterPreset, string> = {
  today: 'Hôm nay',
  yesterday: 'Hôm qua',
  '7d': '7 ngày',
  '30d': '30 ngày',
  thisMonth: 'Tháng này',
  lastMonth: 'Tháng trước',
  custom: 'Tùy chỉnh',
};

export function resolveReportDateRange(
  preset: DateFilterPreset,
  customStart: string,
  customEnd: string,
  now: Date = new Date()
): DateRangeResult {
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (preset === 'today') {
    return {
      start: todayStart,
      end: todayEnd,
      startMs: todayStart.getTime(),
      endMs: todayEnd.getTime(),
      label: `Hôm nay (${toShortDayLabel(now)})`,
    };
  }
  if (preset === 'yesterday') {
    const y = new Date(todayStart);
    y.setDate(y.getDate() - 1);
    const ye = endOfDay(y);
    return {
      start: y,
      end: ye,
      startMs: y.getTime(),
      endMs: ye.getTime(),
      label: `Hôm qua (${toShortDayLabel(y)})`,
    };
  }
  if (preset === '7d') {
    const s = new Date(todayStart);
    s.setDate(s.getDate() - 6);
    return {
      start: s,
      end: todayEnd,
      startMs: s.getTime(),
      endMs: todayEnd.getTime(),
      label: `7 ngày (${toShortDayLabel(s)} – ${toShortDayLabel(now)})`,
    };
  }
  if (preset === '30d') {
    const s = new Date(todayStart);
    s.setDate(s.getDate() - 29);
    return {
      start: s,
      end: todayEnd,
      startMs: s.getTime(),
      endMs: todayEnd.getTime(),
      label: `30 ngày (${toShortDayLabel(s)} – ${toShortDayLabel(now)})`,
    };
  }
  if (preset === 'thisMonth') {
    const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const e = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return {
      start: s,
      end: e,
      startMs: s.getTime(),
      endMs: e.getTime(),
      label: `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`,
    };
  }
  if (preset === 'lastMonth') {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return {
      start: s,
      end: e,
      startMs: s.getTime(),
      endMs: e.getTime(),
      label: `Tháng ${s.getMonth() + 1}/${s.getFullYear()}`,
    };
  }

  // custom
  const parsedStart = parseDateInputValue(customStart) ?? todayStart;
  const parsedEnd = parseDateInputValue(customEnd) ?? todayEnd;
  const s = startOfDay(parsedStart <= parsedEnd ? parsedStart : parsedEnd);
  const e = endOfDay(parsedStart <= parsedEnd ? parsedEnd : parsedStart);
  return {
    start: s,
    end: e,
    startMs: s.getTime(),
    endMs: e.getTime(),
    label: `${toShortDayLabel(s)}/${s.getFullYear()} – ${toShortDayLabel(e)}/${e.getFullYear()}`,
  };
}

function getWeekStart(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

function buildPeriodBucket(date: Date, granularity: ReportGranularity): {
  key: string;
  label: string;
  sortMs: number;
} {
  if (granularity === 'day') {
    const s = startOfDay(date);
    return {
      key: toDateKey(s),
      label: toShortDayLabel(s),
      sortMs: s.getTime(),
    };
  }
  if (granularity === 'week') {
    const ws = getWeekStart(date);
    const we = new Date(ws);
    we.setDate(ws.getDate() + 6);
    return {
      key: `W-${toDateKey(ws)}`,
      label: `${toShortDayLabel(ws)}–${toShortDayLabel(we)}`,
      sortMs: ws.getTime(),
    };
  }
  if (granularity === 'month') {
    const s = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
    return {
      key: toMonthKey(s),
      label: toShortMonthLabel(s),
      sortMs: s.getTime(),
    };
  }
  const s = new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
  return {
    key: String(date.getFullYear()),
    label: `Năm ${date.getFullYear()}`,
    sortMs: s.getTime(),
  };
}

export function resolveOrderItemCategory(
  item: OrderRecord['items'][number],
  productCategoryMap: Map<string, string>
): string {
  if (item.category && item.category.trim()) return item.category.trim();
  if (item.productId && productCategoryMap.has(item.productId)) {
    return productCategoryMap.get(item.productId)!;
  }
  const byName = productCategoryMap.get(`name:${item.productName.trim().toLowerCase()}`);
  if (byName) return byName;
  return 'Khác';
}

export interface PeriodReportRow {
  key: string;
  label: string;
  sortMs: number;
  orders: number;
  itemsSold: number;
  revenue: number;
  expenses: number;
  inventoryCogs: number;
  totalCost: number;
  profit: number;
}

export interface ProductReportRow {
  productKey: string;
  productName: string;
  category: string;
  quantity: number;
  grossRevenue: number;
  netRevenue: number;
  ordersCount: number;
  avgPrice: number;
}

export interface CategoryReportRow {
  category: string;
  quantity: number;
  netRevenue: number;
  sharePercent: number;
  itemsCount: number;
}

export interface ExpenseCategoryReportRow {
  category: ExpenseCategory;
  count: number;
  operatingAmount: number;
  excludedCogsAmount: number;
  totalAmount: number;
  sharePercent: number;
}

export interface StaffReportRow {
  staffName: string;
  role: string;
  ordersCount: number;
  itemsSold: number;
  revenue: number;
  avgOrderValue: number;
  sharePercent: number;
}

export interface PurchaseOrderSummary {
  totalOrders: number;
  confirmedOrders: number;
  draftOrders: number;
  cancelledOrders: number;
  confirmedAmount: number;
  draftAmount: number;
  filteredOrders: PurchaseOrderRecord[];
  supplierBreakdown: {
    supplierName: string;
    orderCount: number;
    totalAmount: number;
  }[];
}

export interface InventoryReportSummary {
  skuCount: number;
  totalValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockItems: InventoryItem[];
  byCategory: {
    category: string;
    itemCount: number;
    totalValue: number;
  }[];
}

export interface ComprehensiveReport {
  range: DateRangeResult;
  todayRevenue: number;
  todayOrderCount: number;
  filteredValidOrders: OrderRecord[];
  filteredExcludedOrders: OrderRecord[];
  orderCount: number;
  itemsSold: number;
  totalRevenue: number;
  totalDiscount: number;
  avgOrderValue: number;
  profit: ProfitBreakdown;
  paymentBreakdown: { method: string; count: number; revenue: number; sharePercent: number }[];
  periodsByDay: PeriodReportRow[];
  periodsByWeek: PeriodReportRow[];
  periodsByMonth: PeriodReportRow[];
  periodsByYear: PeriodReportRow[];
  allProducts: ProductReportRow[];
  top10Products: ProductReportRow[];
  slowMovingProducts: ProductReportRow[];
  categories: CategoryReportRow[];
  expenseCategories: ExpenseCategoryReportRow[];
  filteredExpenses: ExpenseRecord[];
  staffReport: StaffReportRow[];
  inventorySummary: InventoryReportSummary;
  purchaseSummary: PurchaseOrderSummary;
  reconciliationDiff: number;
  isCategoryFiltered: boolean;
  isStaffFiltered: boolean;
}

export function buildComprehensiveReport(params: {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  inventory: InventoryItem[];
  inventoryTransactions: InventoryTransaction[];
  purchaseOrders: PurchaseOrderRecord[];
  menuCategories: MenuCategory[];
  menuProducts: MenuProduct[];
  staff: StaffMember[];
  showSampleData: boolean;
  range: DateRangeResult;
  staffFilter: string; // 'all' or exact staffName
  categoryFilter: string; // 'all' or exact category name
  now?: Date;
}): ComprehensiveReport {
  const {
    orders,
    expenses,
    inventory,
    inventoryTransactions,
    purchaseOrders,
    menuCategories,
    menuProducts,
    staff,
    showSampleData,
    range,
    staffFilter,
    categoryFilter,
    now = new Date(),
  } = params;

  const visibleOrders = showSampleData
    ? orders
    : orders.filter((o) => o.source === 'live');
  const visibleExpenses = showSampleData
    ? expenses
    : expenses.filter((e) => e.source === 'live');
  const visibleInventory = showSampleData
    ? inventory
    : inventory.filter((i) => i.source === 'live');
  const visibleInvTx = showSampleData
    ? inventoryTransactions
    : inventoryTransactions.filter((t) => t.source === 'live');
  const visiblePOs = showSampleData
    ? purchaseOrders
    : purchaseOrders.filter((p) => p.source === 'live');

  const categoryNameById = new Map<string, string>();
  menuCategories.forEach((c) => categoryNameById.set(c.id, c.name));

  const productCategoryMap = new Map<string, string>();
  menuProducts.forEach((p) => {
    const catName = categoryNameById.get(p.categoryId) ?? 'Khác';
    productCategoryMap.set(p.id, catName);
    productCategoryMap.set(`name:${p.name.trim().toLowerCase()}`, catName);
  });

  const staffRoleMap = new Map<string, string>();
  staff.forEach((s) => staffRoleMap.set(s.name.trim().toLowerCase(), s.role));

  const isStaffFiltered = staffFilter !== 'all';
  const isCategoryFiltered = categoryFilter !== 'all';

  // Helper to compute allocated net revenue of an order (respecting optional categoryFilter)
  const getOrderMetricsForFilter = (o: OrderRecord) => {
    const grossSubtotal = o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const ratio = grossSubtotal > 0 ? o.totalAmount / grossSubtotal : 1;

    const matchingItems = o.items.filter((it) => {
      if (!isCategoryFiltered) return true;
      return resolveOrderItemCategory(it, productCategoryMap) === categoryFilter;
    });

    if (matchingItems.length === 0) {
      return { matches: false, revenue: 0, discount: 0, itemsSold: 0, matchingItems: [], ratio };
    }

    if (!isCategoryFiltered) {
      return {
        matches: true,
        revenue: o.totalAmount,
        discount: o.discountAmount ?? 0,
        itemsSold: o.items.reduce((s, it) => s + it.quantity, 0),
        matchingItems: o.items,
        ratio,
      };
    }

    const catGross = matchingItems.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const catNet = Math.round(catGross * ratio);
    return {
      matches: true,
      revenue: catNet,
      discount: Math.max(0, Math.round(catGross - catNet)),
      itemsSold: matchingItems.reduce((s, it) => s + it.quantity, 0),
      matchingItems,
      ratio,
    };
  };

  // 1. Today's live revenue (always computed for current day, respecting showSampleData & staff/category filters)
  const todayStartMs = startOfDay(now).getTime();
  const todayEndMs = endOfDay(now).getTime();
  let todayRevenue = 0;
  let todayOrderCount = 0;

  visibleOrders.forEach((o) => {
    if (o.status === 'cancelled' || o.status === 'refunded') return;
    if (isStaffFiltered && (o.staffName ?? 'Chưa gán') !== staffFilter) return;
    const t = new Date(o.createdAt).getTime();
    if (t < todayStartMs || t > todayEndMs) return;
    const m = getOrderMetricsForFilter(o);
    if (!m.matches) return;
    todayRevenue += m.revenue;
    todayOrderCount += 1;
  });

  // 2. Filter orders for the selected date range
  const filteredValidOrders: OrderRecord[] = [];
  const filteredExcludedOrders: OrderRecord[] = [];
  const orderAllocatedMap = new Map<string, ReturnType<typeof getOrderMetricsForFilter>>();

  visibleOrders.forEach((o) => {
    const t = new Date(o.createdAt).getTime();
    if (t < range.startMs || t > range.endMs) return;
    if (isStaffFiltered && (o.staffName ?? 'Chưa gán') !== staffFilter) return;

    if (o.status === 'cancelled' || o.status === 'refunded') {
      filteredExcludedOrders.push(o);
      return;
    }
    const m = getOrderMetricsForFilter(o);
    if (!m.matches) return;
    filteredValidOrders.push(o);
    orderAllocatedMap.set(o.id, m);
  });

  const totalRevenue = filteredValidOrders.reduce(
    (s, o) => s + (orderAllocatedMap.get(o.id)?.revenue ?? 0),
    0
  );
  const totalDiscount = filteredValidOrders.reduce(
    (s, o) => s + (orderAllocatedMap.get(o.id)?.discount ?? 0),
    0
  );
  const itemsSold = filteredValidOrders.reduce(
    (s, o) => s + (orderAllocatedMap.get(o.id)?.itemsSold ?? 0),
    0
  );
  const orderCount = filteredValidOrders.length;
  const avgOrderValue = orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0;

  // 3. Payment method breakdown
  const paymentMap = new Map<string, { count: number; revenue: number }>();
  filteredValidOrders.forEach((o) => {
    const rev = orderAllocatedMap.get(o.id)?.revenue ?? 0;
    const cur = paymentMap.get(o.paymentMethod) ?? { count: 0, revenue: 0 };
    cur.count += 1;
    cur.revenue += rev;
    paymentMap.set(o.paymentMethod, cur);
  });
  const paymentBreakdown = Array.from(paymentMap.entries())
    .map(([method, v]) => ({
      method,
      count: v.count,
      revenue: v.revenue,
      sharePercent: totalRevenue > 0 ? (v.revenue / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // 4. Expenses & Profit Breakdown (exact shared logic with Dashboard/Expenses)
  const filteredExpenses = visibleExpenses.filter((e) => {
    const t = new Date(e.createdAt).getTime();
    return t >= range.startMs && t <= range.endMs;
  });

  const profitRaw = computeProfitBreakdown(
    filteredValidOrders,
    filteredExpenses,
    visibleInvTx,
    { startMs: range.startMs, endMs: range.endMs }
  );

  // If category-filtered, substitute revenue with exact category-allocated revenue
  const profit: ProfitBreakdown = isCategoryFiltered
    ? {
        ...profitRaw,
        revenue: totalRevenue,
        estimatedProfit: totalRevenue - profitRaw.totalRecognizedCost,
        marginPercent:
          totalRevenue > 0
            ? ((totalRevenue - profitRaw.totalRecognizedCost) / totalRevenue) * 100
            : 0,
      }
    : {
        ...profitRaw,
        revenue: totalRevenue,
        estimatedProfit: totalRevenue - profitRaw.totalRecognizedCost,
        marginPercent:
          totalRevenue > 0
            ? ((totalRevenue - profitRaw.totalRecognizedCost) / totalRevenue) * 100
            : 0,
      };

  // 5. Build period aggregations (day / week / month / year)
  const buildPeriods = (granularity: ReportGranularity): PeriodReportRow[] => {
    const map = new Map<string, PeriodReportRow>();
    const ensure = (date: Date) => {
      const b = buildPeriodBucket(date, granularity);
      let row = map.get(b.key);
      if (!row) {
        row = {
          key: b.key,
          label: b.label,
          sortMs: b.sortMs,
          orders: 0,
          itemsSold: 0,
          revenue: 0,
          expenses: 0,
          inventoryCogs: 0,
          totalCost: 0,
          profit: 0,
        };
        map.set(b.key, row);
      }
      return row;
    };

    // For day view on <= 31 days range, seed every day in range for crisp continuous line/bar chart
    if (granularity === 'day') {
      const daySpan = Math.round((range.endMs - range.startMs) / 86_400_000) + 1;
      if (daySpan >= 1 && daySpan <= 62) {
        const cursor = new Date(range.start);
        while (cursor.getTime() <= range.endMs) {
          ensure(cursor);
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    }

    filteredValidOrders.forEach((o) => {
      const m = orderAllocatedMap.get(o.id);
      if (!m) return;
      const row = ensure(new Date(o.createdAt));
      row.orders += 1;
      row.itemsSold += m.itemsSold;
      row.revenue += m.revenue;
    });

    filteredExpenses.forEach((e) => {
      if (e.isCogsRecorded) return;
      const row = ensure(new Date(e.createdAt));
      row.expenses += e.amount;
    });

    visibleInvTx.forEach((tx) => {
      if (tx.type !== 'export' || !tx.orderCode) return;
      const t = new Date(tx.createdAt).getTime();
      if (t < range.startMs || t > range.endMs) return;
      const row = ensure(new Date(tx.createdAt));
      row.inventoryCogs += Math.round(Math.abs(tx.quantityChange) * tx.unitCost);
    });

    return Array.from(map.values())
      .map((r) => {
        const totalCost = r.expenses + r.inventoryCogs;
        return { ...r, totalCost, profit: r.revenue - totalCost };
      })
      .sort((a, b) => a.sortMs - b.sortMs);
  };

  // For Month & Year views, show historical trend across all visible orders/expenses matching staff/category filters (not restricted to "today"!)
  const buildFullSeries = (granularity: 'month' | 'year'): PeriodReportRow[] => {
    const map = new Map<string, PeriodReportRow>();
    const ensure = (date: Date) => {
      const b = buildPeriodBucket(date, granularity);
      let row = map.get(b.key);
      if (!row) {
        row = {
          key: b.key,
          label: b.label,
          sortMs: b.sortMs,
          orders: 0,
          itemsSold: 0,
          revenue: 0,
          expenses: 0,
          inventoryCogs: 0,
          totalCost: 0,
          profit: 0,
        };
        map.set(b.key, row);
      }
      return row;
    };

    visibleOrders.forEach((o) => {
      if (o.status === 'cancelled' || o.status === 'refunded') return;
      if (isStaffFiltered && (o.staffName ?? 'Chưa gán') !== staffFilter) return;
      const m = getOrderMetricsForFilter(o);
      if (!m.matches) return;
      const row = ensure(new Date(o.createdAt));
      row.orders += 1;
      row.itemsSold += m.itemsSold;
      row.revenue += m.revenue;
    });

    visibleExpenses.forEach((e) => {
      if (e.isCogsRecorded) return;
      const row = ensure(new Date(e.createdAt));
      row.expenses += e.amount;
    });

    visibleInvTx.forEach((tx) => {
      if (tx.type !== 'export' || !tx.orderCode) return;
      const row = ensure(new Date(tx.createdAt));
      row.inventoryCogs += Math.round(Math.abs(tx.quantityChange) * tx.unitCost);
    });

    return Array.from(map.values())
      .map((r) => {
        const totalCost = r.expenses + r.inventoryCogs;
        return { ...r, totalCost, profit: r.revenue - totalCost };
      })
      .sort((a, b) => a.sortMs - b.sortMs);
  };

  const periodsByDay = buildPeriods('day');
  const periodsByWeek = buildPeriods('week');
  const periodsByMonth = buildFullSeries('month');
  const periodsByYear = buildFullSeries('year');

  // 6. Product & Category aggregations (allocated to match totalRevenue accurately)
  const productMap = new Map<
    string,
    {
      productKey: string;
      productName: string;
      category: string;
      quantity: number;
      grossRevenue: number;
      netRevenue: number;
      orderIds: Set<string>;
    }
  >();
  const categoryMap = new Map<
    string,
    { category: string; quantity: number; netRevenue: number; productNames: Set<string> }
  >();

  filteredValidOrders.forEach((o) => {
    const m = orderAllocatedMap.get(o.id);
    if (!m) return;

    // Distribute order's exact net revenue proportionally across items so sum === totalRevenue
    const itemsGrossSum = m.matchingItems.reduce(
      (s, it) => s + it.unitPrice * it.quantity,
      0
    );
    let distributedSoFar = 0;

    m.matchingItems.forEach((it, idx) => {
      const cat = resolveOrderItemCategory(it, productCategoryMap);
      const gross = it.unitPrice * it.quantity;
      const isLast = idx === m.matchingItems.length - 1;
      const net =
        itemsGrossSum > 0
          ? isLast
            ? m.revenue - distributedSoFar
            : Math.round((gross / itemsGrossSum) * m.revenue)
          : 0;
      distributedSoFar += net;

      const key = `${it.productName.trim().toLowerCase()}`;
      let pRow = productMap.get(key);
      if (!pRow) {
        pRow = {
          productKey: key,
          productName: it.productName.trim(),
          category: cat,
          quantity: 0,
          grossRevenue: 0,
          netRevenue: 0,
          orderIds: new Set<string>(),
        };
        productMap.set(key, pRow);
      }
      pRow.quantity += it.quantity;
      pRow.grossRevenue += gross;
      pRow.netRevenue += net;
      pRow.orderIds.add(o.id);

      let cRow = categoryMap.get(cat);
      if (!cRow) {
        cRow = { category: cat, quantity: 0, netRevenue: 0, productNames: new Set<string>() };
        categoryMap.set(cat, cRow);
      }
      cRow.quantity += it.quantity;
      cRow.netRevenue += net;
      cRow.productNames.add(it.productName.trim());
    });
  });

  // Include active menu products with 0 sales so slow-moving report is complete & honest
  const soldProductRows: ProductReportRow[] = Array.from(productMap.values()).map(
    (p) => ({
      productKey: p.productKey,
      productName: p.productName,
      category: p.category,
      quantity: p.quantity,
      grossRevenue: p.grossRevenue,
      netRevenue: p.netRevenue,
      ordersCount: p.orderIds.size,
      avgPrice: p.quantity > 0 ? Math.round(p.netRevenue / p.quantity) : 0,
    })
  );

  const unsoldActiveRows: ProductReportRow[] = menuProducts
    .filter((mp) => !mp.isHidden)
    .filter((mp) => {
      const cat = categoryNameById.get(mp.categoryId) ?? 'Khác';
      if (isCategoryFiltered && cat !== categoryFilter) return false;
      return !productMap.has(mp.name.trim().toLowerCase());
    })
    .map((mp) => ({
      productKey: mp.name.trim().toLowerCase(),
      productName: mp.name,
      category: categoryNameById.get(mp.categoryId) ?? 'Khác',
      quantity: 0,
      grossRevenue: 0,
      netRevenue: 0,
      ordersCount: 0,
      avgPrice: mp.hasSizes ? mp.priceM ?? 0 : mp.price ?? 0,
    }));

  const top10Products = [...soldProductRows]
    .sort((a, b) => b.quantity - a.quantity || b.netRevenue - a.netRevenue)
    .slice(0, 10);

  const slowMovingProducts = [...soldProductRows, ...unsoldActiveRows]
    .sort((a, b) => a.quantity - b.quantity || a.netRevenue - b.netRevenue)
    .slice(0, 15);

  const allProducts = [...soldProductRows, ...unsoldActiveRows].sort(
    (a, b) => b.netRevenue - a.netRevenue || b.quantity - a.quantity
  );

  const categories: CategoryReportRow[] = Array.from(categoryMap.values())
    .map((c) => ({
      category: c.category,
      quantity: c.quantity,
      netRevenue: c.netRevenue,
      sharePercent: totalRevenue > 0 ? (c.netRevenue / totalRevenue) * 100 : 0,
      itemsCount: c.productNames.size,
    }))
    .sort((a, b) => b.netRevenue - a.netRevenue);

  const sumCategoryRevenue = categories.reduce((s, c) => s + c.netRevenue, 0);
  const reconciliationDiff = totalRevenue - sumCategoryRevenue;

  // 7. Expense categories report (all 8 canonical categories)
  const expCatMap = new Map<
    ExpenseCategory,
    { count: number; operatingAmount: number; excludedCogsAmount: number }
  >();
  EXPENSE_CATEGORIES.forEach((cat) =>
    expCatMap.set(cat, { count: 0, operatingAmount: 0, excludedCogsAmount: 0 })
  );
  filteredExpenses.forEach((e) => {
    const cat = normalizeExpenseCategory(e.category);
    const entry = expCatMap.get(cat)!;
    entry.count += 1;
    if (e.isCogsRecorded) {
      entry.excludedCogsAmount += e.amount;
    } else {
      entry.operatingAmount += e.amount;
    }
  });
  const totalOperatingExp = profit.operatingExpenses;
  const expenseCategories: ExpenseCategoryReportRow[] = EXPENSE_CATEGORIES.map(
    (cat) => {
      const entry = expCatMap.get(cat)!;
      return {
        category: cat,
        count: entry.count,
        operatingAmount: entry.operatingAmount,
        excludedCogsAmount: entry.excludedCogsAmount,
        totalAmount: entry.operatingAmount + entry.excludedCogsAmount,
        sharePercent:
          totalOperatingExp > 0
            ? (entry.operatingAmount / totalOperatingExp) * 100
            : 0,
      };
    }
  ).sort((a, b) => b.totalAmount - a.totalAmount);

  // 8. Staff report
  const staffMap = new Map<
    string,
    { ordersCount: number; itemsSold: number; revenue: number }
  >();
  filteredValidOrders.forEach((o) => {
    const name = o.staffName?.trim() || 'Chưa gán';
    const m = orderAllocatedMap.get(o.id);
    if (!m) return;
    const entry = staffMap.get(name) ?? { ordersCount: 0, itemsSold: 0, revenue: 0 };
    entry.ordersCount += 1;
    entry.itemsSold += m.itemsSold;
    entry.revenue += m.revenue;
    staffMap.set(name, entry);
  });
  const staffReport: StaffReportRow[] = Array.from(staffMap.entries())
    .map(([staffName, v]) => ({
      staffName,
      role: staffRoleMap.get(staffName.toLowerCase()) ?? 'Nhân viên',
      ordersCount: v.ordersCount,
      itemsSold: v.itemsSold,
      revenue: v.revenue,
      avgOrderValue: v.ordersCount > 0 ? Math.round(v.revenue / v.ordersCount) : 0,
      sharePercent: totalRevenue > 0 ? (v.revenue / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // 9. Inventory valuation summary (live snapshot from state.inventory)
  const invCatMap = new Map<string, { itemCount: number; totalValue: number }>();
  let totalInventoryValue = 0;
  const lowStockItems: InventoryItem[] = [];
  let outOfStockCount = 0;
  visibleInventory.forEach((it) => {
    const val = Math.round(Math.max(0, it.stockQty) * it.unitCost);
    totalInventoryValue += val;
    if (it.stockQty <= 0) outOfStockCount += 1;
    if (it.stockQty <= it.minThreshold) lowStockItems.push(it);
    const entry = invCatMap.get(it.category) ?? { itemCount: 0, totalValue: 0 };
    entry.itemCount += 1;
    entry.totalValue += val;
    invCatMap.set(it.category, entry);
  });
  const inventorySummary: InventoryReportSummary = {
    skuCount: visibleInventory.length,
    totalValue: totalInventoryValue,
    lowStockCount: lowStockItems.length,
    outOfStockCount,
    lowStockItems: lowStockItems.sort(
      (a, b) => a.stockQty / Math.max(1, a.minThreshold) - b.stockQty / Math.max(1, b.minThreshold)
    ),
    byCategory: Array.from(invCatMap.entries())
      .map(([category, v]) => ({ category, ...v }))
      .sort((a, b) => b.totalValue - a.totalValue),
  };

  // 10. Purchase orders report within range
  const filteredPOs = visiblePOs
    .filter((po) => {
      const t = new Date(po.importDate).getTime();
      return t >= range.startMs && t <= range.endMs;
    })
    .sort((a, b) => new Date(b.importDate).getTime() - new Date(a.importDate).getTime());

  const supMap = new Map<string, { orderCount: number; totalAmount: number }>();
  let confirmedOrders = 0;
  let draftOrders = 0;
  let cancelledOrders = 0;
  let confirmedAmount = 0;
  let draftAmount = 0;
  filteredPOs.forEach((po) => {
    if (po.status === 'confirmed') {
      confirmedOrders += 1;
      confirmedAmount += po.totalAmount;
      const cur = supMap.get(po.supplierName) ?? { orderCount: 0, totalAmount: 0 };
      cur.orderCount += 1;
      cur.totalAmount += po.totalAmount;
      supMap.set(po.supplierName, cur);
    } else if (po.status === 'draft') {
      draftOrders += 1;
      draftAmount += po.totalAmount;
    } else {
      cancelledOrders += 1;
    }
  });

  const purchaseSummary: PurchaseOrderSummary = {
    totalOrders: filteredPOs.length,
    confirmedOrders,
    draftOrders,
    cancelledOrders,
    confirmedAmount,
    draftAmount,
    filteredOrders: filteredPOs,
    supplierBreakdown: Array.from(supMap.entries())
      .map(([supplierName, v]) => ({ supplierName, ...v }))
      .sort((a, b) => b.totalAmount - a.totalAmount),
  };

  return {
    range,
    todayRevenue,
    todayOrderCount,
    filteredValidOrders,
    filteredExcludedOrders,
    orderCount,
    itemsSold,
    totalRevenue,
    totalDiscount,
    avgOrderValue,
    profit,
    paymentBreakdown,
    periodsByDay,
    periodsByWeek,
    periodsByMonth,
    periodsByYear,
    allProducts,
    top10Products,
    slowMovingProducts,
    categories,
    expenseCategories,
    filteredExpenses,
    staffReport,
    inventorySummary,
    purchaseSummary,
    reconciliationDiff,
    isCategoryFiltered,
    isStaffFiltered,
  };
}
