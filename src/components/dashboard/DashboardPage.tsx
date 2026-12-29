import { useMemo, useState } from 'react';
import { resolveProductCategory } from '../../data/seedData';
import {
  ActivityLog,
  DailyMetricPoint,
  DataFilter,
  DateFilterPreset,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MenuPageId,
  MonthlyMetricPoint,
  OrderRecord,
  StaffMember,
  TableRecord,
  ThemeMode,
} from '../../types';
import { computeProfitBreakdown } from '../../utils/finance';
import {
  endOfDay,
  isSameDay,
  isSameMonth,
  parseDateInputValue,
  startOfDay,
  toDateKey,
  toMonthKey,
  toShortDayLabel,
  toShortMonthLabel,
} from '../../utils/format';
import { ActiveStaffPanel } from './ActiveStaffPanel';
import { ActivityFeedPanel } from './ActivityFeedPanel';
import {
  CategoryRevenueChart,
  CategoryRevenuePoint,
  MonthlyRevenueChart,
  Revenue30DaysChart,
  Revenue7DaysChart,
  RevenueExpenseCompareChart,
  TopProductMetric,
  TopProductsBarChart,
} from './DashboardCharts';
import { DashboardFilters } from './DashboardFilters';
import { DashboardSummary, KpiGrid } from './KpiGrid';
import { LowStockPanel } from './LowStockPanel';
import { RecentOrdersTable } from './RecentOrdersTable';
import { TopProductsPanel } from './TopProductsPanel';

interface DashboardPageProps {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  tables: TableRecord[];
  inventory: InventoryItem[];
  inventoryTransactions?: InventoryTransaction[];
  staff: StaffMember[];
  activities: ActivityLog[];
  showSampleData: boolean;
  theme: ThemeMode;
  onNavigate: (page: MenuPageId) => void;
}

const PRESET_LABEL_MAP: Record<DateFilterPreset, string> = {
  today: 'Hôm nay',
  yesterday: 'Hôm qua',
  '7d': '7 ngày gần nhất',
  '30d': '30 ngày gần nhất',
  thisMonth: 'Tháng này',
  lastMonth: 'Tháng trước',
  custom: 'Khoảng ngày tùy chọn',
};

function computeDateRange(
  preset: DateFilterPreset,
  customStart: string,
  customEnd: string
): { start: Date; end: Date; label: string } {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  switch (preset) {
    case 'today':
      return { start: todayStart, end: todayEnd, label: 'Hôm nay' };
    case 'yesterday': {
      const y = new Date(todayStart);
      y.setDate(y.getDate() - 1);
      return { start: startOfDay(y), end: endOfDay(y), label: 'Hôm qua' };
    }
    case '7d': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 6);
      return { start: s, end: todayEnd, label: '7 ngày' };
    }
    case '30d': {
      const s = new Date(todayStart);
      s.setDate(s.getDate() - 29);
      return { start: s, end: todayEnd, label: '30 ngày' };
    }
    case 'thisMonth': {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return { start: s, end: todayEnd, label: 'Tháng này' };
    }
    case 'lastMonth': {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { start: s, end: e, label: 'Tháng trước' };
    }
    case 'custom': {
      const parsedStart = parseDateInputValue(customStart);
      const parsedEnd = parseDateInputValue(customEnd);
      const s = parsedStart ? startOfDay(parsedStart) : startOfDay(now);
      const e = parsedEnd ? endOfDay(parsedEnd) : todayEnd;
      const safeStart = s.getTime() <= e.getTime() ? s : e;
      const safeEnd = s.getTime() <= e.getTime() ? e : s;
      return {
        start: safeStart,
        end: safeEnd,
        label: `${toShortDayLabel(safeStart)} – ${toShortDayLabel(safeEnd)}`,
      };
    }
  }
}

export function DashboardPage({
  orders,
  expenses,
  tables,
  inventory,
  inventoryTransactions = [],
  staff,
  activities,
  showSampleData,
  theme,
  onNavigate,
}: DashboardPageProps) {
  const defaultCustomStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 13);
    return toDateKey(d);
  }, []);
  const defaultCustomEnd = useMemo(() => toDateKey(new Date()), []);

  const [preset, setPreset] = useState<DateFilterPreset>('30d');
  const [customStart, setCustomStart] = useState(defaultCustomStart);
  const [customEnd, setCustomEnd] = useState(defaultCustomEnd);
  const [sourceFilter, setSourceFilter] = useState<DataFilter>(
    showSampleData ? 'all' : 'live'
  );

  const effectiveFilter: DataFilter = showSampleData ? sourceFilter : 'live';

  const dateRange = useMemo(
    () => computeDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  // Source-filtered master datasets
  const sourceOrders = useMemo(
    () =>
      orders.filter((o) =>
        effectiveFilter === 'all' ? true : o.source === effectiveFilter
      ),
    [orders, effectiveFilter]
  );

  const sourceExpenses = useMemo(
    () =>
      expenses.filter((e) =>
        effectiveFilter === 'all' ? true : e.source === effectiveFilter
      ),
    [expenses, effectiveFilter]
  );

  const sourceTables = useMemo(
    () =>
      tables.filter((t) =>
        effectiveFilter === 'all' ? true : t.source === effectiveFilter
      ),
    [tables, effectiveFilter]
  );

  const sourceInventory = useMemo(
    () =>
      inventory.filter((i) =>
        effectiveFilter === 'all' ? true : i.source === effectiveFilter
      ),
    [inventory, effectiveFilter]
  );

  const sourceStaff = useMemo(
    () =>
      staff.filter((s) =>
        effectiveFilter === 'all' ? true : s.source === effectiveFilter
      ),
    [staff, effectiveFilter]
  );

  const sourceActivities = useMemo(
    () =>
      activities.filter((a) =>
        effectiveFilter === 'all' ? true : a.source === effectiveFilter
      ),
    [activities, effectiveFilter]
  );

  // Date-filtered orders & expenses for active filter period
  const periodOrders = useMemo(() => {
    const startMs = dateRange.start.getTime();
    const endMs = dateRange.end.getTime();
    return sourceOrders.filter((order) => {
      const t = new Date(order.createdAt).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [sourceOrders, dateRange]);

  const periodExpenses = useMemo(() => {
    const startMs = dateRange.start.getTime();
    const endMs = dateRange.end.getTime();
    return sourceExpenses.filter((exp) => {
      const t = new Date(exp.createdAt).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [sourceExpenses, dateRange]);

  // Low stock items
  const lowStockItems = useMemo(
    () => sourceInventory.filter((item) => item.stockQty <= item.minThreshold),
    [sourceInventory]
  );

  // 8 Core Dynamic KPI Summary
  const summary = useMemo<DashboardSummary>(() => {
    const now = new Date();
    const validAll = sourceOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'refunded'
    );
    const validPeriod = periodOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'refunded'
    );

    const todayOrders = validAll.filter((o) =>
      isSameDay(new Date(o.createdAt), now)
    );
    const monthOrders = validAll.filter((o) =>
      isSameMonth(new Date(o.createdAt), now)
    );

    const todayRevenue = todayOrders.reduce((s, o) => s + o.totalAmount, 0);
    const monthRevenue = monthOrders.reduce((s, o) => s + o.totalAmount, 0);
    const periodRevenue = validPeriod.reduce((s, o) => s + o.totalAmount, 0);
    const itemsSold = validPeriod.reduce(
      (s, o) => s + o.items.reduce((sum, i) => sum + i.quantity, 0),
      0
    );
    const profit = computeProfitBreakdown(
      sourceOrders,
      sourceExpenses,
      inventoryTransactions.filter((t) =>
        effectiveFilter === 'all' ? true : t.source === effectiveFilter
      ),
      { startMs: dateRange.start.getTime(), endMs: dateRange.end.getTime() }
    );
    const totalExpenses = profit.totalRecognizedCost;
    const liveOrderCount = validPeriod.filter((o) => o.source === 'live').length;
    const activeTableCount = sourceTables.filter(
      (t) => t.status === 'occupied' || t.status === 'awaiting_payment'
    ).length;
    const inventoryValue = sourceInventory.reduce(
      (s, item) => s + item.stockQty * item.unitCost,
      0
    );
    const hasSample =
      sourceOrders.some((o) => o.source === 'sample') ||
      sourceExpenses.some((e) => e.source === 'sample') ||
      sourceInventory.some((i) => i.source === 'sample');

    return {
      todayRevenue,
      todayOrderCount: todayOrders.length,
      monthRevenue,
      monthOrderCount: monthOrders.length,
      periodRevenue,
      orderCount: validPeriod.length,
      liveOrderCount,
      itemsSold,
      totalExpenses,
      estimatedProfit: profit.estimatedProfit,
      activeTableCount,
      totalTableCount: sourceTables.length,
      inventoryValue,
      lowStockCount: lowStockItems.length,
      rangeLabel: dateRange.label,
      hasSample,
    };
  }, [
    sourceOrders,
    sourceExpenses,
    inventoryTransactions,
    effectiveFilter,
    dateRange.start,
    dateRange.end,
    periodOrders,
    sourceTables,
    sourceInventory,
    lowStockItems.length,
    dateRange.label,
  ]);

  // Helper to build rolling N-day series
  const buildDailySeries = (days: number): DailyMetricPoint[] => {
    const map = new Map<string, DailyMetricPoint>();
    const today = startOfDay(new Date());

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toDateKey(d);
      map.set(key, {
        dateKey: key,
        label: toShortDayLabel(d),
        revenue: 0,
        orders: 0,
        expenses: 0,
        sampleRevenue: 0,
        liveRevenue: 0,
      });
    }

    sourceOrders.forEach((order) => {
      if (order.status === 'cancelled' || order.status === 'refunded') return;
      const key = toDateKey(new Date(order.createdAt));
      const pt = map.get(key);
      if (!pt) return;
      pt.revenue += order.totalAmount;
      pt.orders += 1;
      if (order.source === 'live') pt.liveRevenue += order.totalAmount;
      else pt.sampleRevenue += order.totalAmount;
    });

    sourceExpenses.forEach((exp) => {
      if (exp.isCogsRecorded) return;
      const key = toDateKey(new Date(exp.createdAt));
      const pt = map.get(key);
      if (!pt) return;
      pt.expenses += exp.amount;
    });

    return Array.from(map.values());
  };

  const points7d = useMemo(() => buildDailySeries(7), [sourceOrders, sourceExpenses]);
  const points30d = useMemo(() => buildDailySeries(30), [sourceOrders, sourceExpenses]);

  // Monthly 6-month series (revenue vs expenses)
  const monthlyPoints = useMemo<MonthlyMetricPoint[]>(() => {
    const map = new Map<string, MonthlyMetricPoint>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = toMonthKey(d);
      map.set(key, {
        monthKey: key,
        label: toShortMonthLabel(d),
        revenue: 0,
        expenses: 0,
        orders: 0,
        liveRevenue: 0,
        sampleRevenue: 0,
      });
    }

    sourceOrders.forEach((order) => {
      if (order.status === 'cancelled' || order.status === 'refunded') return;
      const key = toMonthKey(new Date(order.createdAt));
      const pt = map.get(key);
      if (!pt) return;
      pt.revenue += order.totalAmount;
      pt.orders += 1;
      if (order.source === 'live') pt.liveRevenue += order.totalAmount;
      else pt.sampleRevenue += order.totalAmount;
    });

    sourceExpenses.forEach((exp) => {
      if (exp.isCogsRecorded) return;
      const key = toMonthKey(new Date(exp.createdAt));
      const pt = map.get(key);
      if (!pt) return;
      pt.expenses += exp.amount;
    });

    return Array.from(map.values());
  }, [sourceOrders, sourceExpenses]);

  // Category revenue breakdown for active filter period
  const categoryStats = useMemo<CategoryRevenuePoint[]>(() => {
    const map = new Map<string, CategoryRevenuePoint>();
    periodOrders.forEach((order) => {
      if (order.status === 'cancelled' || order.status === 'refunded') return;
      order.items.forEach((item) => {
        const cat = item.category ?? resolveProductCategory(item.productName);
        const existing = map.get(cat) ?? {
          category: cat,
          revenue: 0,
          quantity: 0,
        };
        existing.revenue += item.quantity * item.unitPrice;
        existing.quantity += item.quantity;
        map.set(cat, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [periodOrders]);

  // Top products ranking for active filter period
  const topProducts = useMemo<TopProductMetric[]>(() => {
    const map = new Map<string, TopProductMetric>();
    periodOrders.forEach((order) => {
      if (order.status === 'cancelled' || order.status === 'refunded') return;
      order.items.forEach((item) => {
        const cat = item.category ?? resolveProductCategory(item.productName);
        const existing = map.get(item.productName) ?? {
          productName: item.productName,
          category: cat,
          quantity: 0,
          revenue: 0,
        };
        existing.quantity += item.quantity;
        existing.revenue += item.quantity * item.unitPrice;
        map.set(item.productName, existing);
      });
    });
    return Array.from(map.values()).sort(
      (a, b) => b.quantity - a.quantity || b.revenue - a.revenue
    );
  }, [periodOrders]);

  const sourceLabelMap: Record<DataFilter, string> = {
    all: 'Tất cả (giao dịch thật & dữ liệu mẫu)',
    live: 'Chỉ giao dịch thật',
    sample: 'Chỉ dữ liệu mẫu',
  };

  return (
    <div className="space-y-6">
      {/* Intro Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8] text-balance">
            Tổng quan quản lý quán
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
            {summary.hasSample ? (
              <>
                Mọi chỉ số đều tính tự động từ dữ liệu hệ thống (hiện có kèm dữ liệu mẫu).{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="font-medium text-[#A87952] dark:text-[#C49368] hover:underline cursor-pointer"
                >
                  Quản lý dữ liệu mẫu
                </button>
              </>
            ) : (
              'Đang hiển thị hoàn toàn từ giao dịch thật lưu trong LocalStorage.'
            )}
          </p>
        </div>

        <span className="text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
          Kỳ lọc: <strong className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">{PRESET_LABEL_MAP[preset]}</strong>
          {preset === 'custom' && ` (${dateRange.label})`}
        </span>
      </div>

      {/* Filters */}
      <DashboardFilters
        preset={preset}
        onChangePreset={setPreset}
        customStart={customStart}
        customEnd={customEnd}
        onChangeCustomStart={setCustomStart}
        onChangeCustomEnd={setCustomEnd}
        sourceFilter={effectiveFilter}
        onChangeSourceFilter={setSourceFilter}
        showSampleData={showSampleData}
      />

      {/* 8 Core KPI Cards */}
      <KpiGrid summary={summary} />

      {/* Charts Row 1: 7 Days & 30 Days */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Revenue7DaysChart points={points7d} theme={theme} />
        <Revenue30DaysChart points={points30d} theme={theme} />
      </div>

      {/* Charts Row 2: Monthly Revenue & Revenue vs Expense */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <MonthlyRevenueChart points={monthlyPoints} theme={theme} />
        <RevenueExpenseCompareChart points={monthlyPoints} theme={theme} />
      </div>

      {/* Charts Row 3: Category Share & Top 10 Best-sellers */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <CategoryRevenueChart
          items={categoryStats}
          theme={theme}
          rangeLabel={dateRange.label}
        />
        <TopProductsBarChart
          items={topProducts}
          theme={theme}
          rangeLabel={dateRange.label}
        />
      </div>

      {/* Recent Orders Table */}
      <RecentOrdersTable
        orders={periodOrders}
        activeSourceFilterLabel={sourceLabelMap[effectiveFilter]}
        onResetSourceFilter={() => setSourceFilter('all')}
      />

      {/* Operational Panels Row 1: Best-selling List & Low-stock Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TopProductsPanel items={topProducts} rangeLabel={dateRange.label} />
        <LowStockPanel items={lowStockItems} onNavigate={onNavigate} />
      </div>

      {/* Operational Panels Row 2: Recent Activities & Active Staff */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ActivityFeedPanel activities={sourceActivities} />
        <ActiveStaffPanel staff={sourceStaff} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
