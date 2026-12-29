import { useMemo, useState } from 'react';
import {
  BarChart3,
  Boxes,
  CalendarRange,
  CheckCircle2,
  Coffee,
  Download,
  FileSearch,
  Printer,
  Users,
  Wallet,
} from 'lucide-react';
import {
  DateFilterPreset,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MenuCategory,
  MenuProduct,
  OrderRecord,
  PurchaseOrderRecord,
  StaffMember,
  StoreSettings,
  ThemeMode,
} from '../../types';
import { formatFullDateTime, formatNumber, formatVND } from '../../utils/format';
import {
  DATE_PRESET_LABELS,
  ReportGranularity,
  buildComprehensiveReport,
  resolveOrderItemCategory,
  resolveReportDateRange,
} from '../../utils/reports';
import { exportFullReportCsv } from '../../utils/reportsCsv';
import { OrdersDetailDrawer } from './OrdersDetailDrawer';
import { ReportPrintModal } from './ReportPrintModal';
import {
  CategoryPieChart,
  RevenueBarChart,
  RevenueLineChart,
  RevenueVsCostChart,
} from './ReportsCharts';

interface ReportsPageProps {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  inventory: InventoryItem[];
  inventoryTransactions: InventoryTransaction[];
  purchaseOrders: PurchaseOrderRecord[];
  menuCategories: MenuCategory[];
  menuProducts: MenuProduct[];
  staff: StaffMember[];
  settings: StoreSettings;
  showSampleData: boolean;
  theme: ThemeMode;
}

type ReportTab =
  | 'overview'
  | 'periods'
  | 'products'
  | 'finance'
  | 'inventory'
  | 'staff';

const PRESETS: DateFilterPreset[] = [
  'today',
  'yesterday',
  '7d',
  '30d',
  'thisMonth',
  'lastMonth',
  'custom',
];

const GRANULARITY_OPTIONS: { id: ReportGranularity; label: string }[] = [
  { id: 'day', label: 'Theo ngày' },
  { id: 'week', label: 'Theo tuần' },
  { id: 'month', label: 'Theo tháng' },
  { id: 'year', label: 'Theo năm' },
];

export function ReportsPage({
  orders,
  expenses,
  inventory,
  inventoryTransactions,
  purchaseOrders,
  menuCategories,
  menuProducts,
  staff,
  settings,
  showSampleData,
  theme,
}: ReportsPageProps) {
  const [preset, setPreset] = useState<DateFilterPreset>('30d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [granularity, setGranularity] = useState<ReportGranularity>('day');
  const [tab, setTab] = useState<ReportTab>('overview');
  const [printOpen, setPrintOpen] = useState(false);
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);

  const staffOptions = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((s) => {
      if (s.name.trim()) set.add(s.name.trim());
    });
    orders.forEach((o) => {
      if (o.staffName?.trim()) set.add(o.staffName.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [staff, orders]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    const catById = new Map<string, string>();
    menuCategories.forEach((c) => {
      set.add(c.name);
      catById.set(c.id, c.name);
    });
    const prodMap = new Map<string, string>();
    menuProducts.forEach((p) => {
      const cn = catById.get(p.categoryId) ?? 'Khác';
      prodMap.set(p.id, cn);
      prodMap.set(`name:${p.name.trim().toLowerCase()}`, cn);
    });
    orders.forEach((o) =>
      o.items.forEach((it) => {
        set.add(resolveOrderItemCategory(it, prodMap));
      })
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [menuCategories, menuProducts, orders]);

  const range = useMemo(
    () => resolveReportDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const report = useMemo(
    () =>
      buildComprehensiveReport({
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
      }),
    [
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
    ]
  );

  const activePeriodRows = useMemo(() => {
    if (granularity === 'day') return report.periodsByDay;
    if (granularity === 'week') return report.periodsByWeek;
    if (granularity === 'month') return report.periodsByMonth;
    return report.periodsByYear;
  }, [granularity, report]);

  const activePeriodSubtitle =
    granularity === 'day' || granularity === 'week'
      ? `${GRANULARITY_OPTIONS.find((g) => g.id === granularity)?.label} (${range.label})`
      : `${GRANULARITY_OPTIONS.find((g) => g.id === granularity)?.label} (toàn bộ lịch sử giao dịch)`;

  const periodTotals = useMemo(
    () =>
      activePeriodRows.reduce(
        (acc, r) => ({
          orders: acc.orders + r.orders,
          itemsSold: acc.itemsSold + r.itemsSold,
          revenue: acc.revenue + r.revenue,
          expenses: acc.expenses + r.expenses,
          inventoryCogs: acc.inventoryCogs + r.inventoryCogs,
          profit: acc.profit + r.profit,
        }),
        { orders: 0, itemsSold: 0, revenue: 0, expenses: 0, inventoryCogs: 0, profit: 0 }
      ),
    [activePeriodRows]
  );

  return (
    <div className="space-y-6">
      {/* Header & Global Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#3B2924] dark:text-[#F5F0E8] tracking-tight">
            Báo cáo & Thống kê
          </h2>
          <p className="text-sm text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Tổng hợp trực tiếp từ đơn hàng, bán hàng POS, chi phí, kho nguyên liệu và phiếu nhập hàng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDetailDrawerOpen(true)}
            className="h-10 px-3.5 rounded-xl text-sm font-medium bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] inline-flex items-center gap-2 cursor-pointer"
          >
            <FileSearch className="w-4 h-4 text-[#A87952]" />
            <span>Chi tiết đơn ({formatNumber(report.orderCount)})</span>
          </button>
          <button
            type="button"
            onClick={() => exportFullReportCsv(report, granularity)}
            className="h-10 px-3.5 rounded-xl text-sm font-medium bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#7B8B68]" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setPrintOpen(true)}
            className="h-10 px-4 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In báo cáo</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {PRESETS.map((p) => {
              const active = preset === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`h-9 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                      : 'bg-[#F5F0E8]/60 dark:bg-[#1A1412] text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                  }`}
                >
                  {DATE_PRESET_LABELS[p]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              aria-label="Lọc theo nhân viên"
              className="h-9 px-3 rounded-xl text-xs font-medium bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            >
              <option value="all">Tất cả nhân viên</option>
              {staffOptions.map((name) => (
                <option key={name} value={name}>
                  NV: {name}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Lọc theo danh mục"
              className="h-9 px-3 rounded-xl text-xs font-medium bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            >
              <option value="all">Tất cả danh mục</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  DM: {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E4DBD0]/80 dark:border-[#362B26] text-xs">
            <span className="text-[#68554D] dark:text-[#B9ACA1] font-medium">
              Khoảng ngày tùy chỉnh:
            </span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] tabular-nums"
            />
            <span className="text-[#68554D] dark:text-[#B9ACA1]">đến</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] tabular-nums"
            />
          </div>
        )}
      </div>

      {/* KPI Grid (8 core live metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Doanh thu hôm nay
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatVND(report.todayRevenue)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            {formatNumber(report.todayOrderCount)} đơn hợp lệ hôm nay
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Doanh thu kỳ lọc
          </div>
          <div className="text-xl font-semibold font-mono text-[#A87952] dark:text-[#C49368] mt-1 tabular-nums">
            {formatVND(report.totalRevenue)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            Giảm giá: {formatVND(report.totalDiscount)}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Số đơn hàng
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatNumber(report.orderCount)}
            <span className="text-xs font-sans font-normal text-[#68554D] dark:text-[#B9ACA1] ml-1.5">
              đơn
            </span>
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            {formatNumber(report.itemsSold)} món · loại trừ{' '}
            {report.filteredExcludedOrders.length} hủy/hoàn
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Giá trị đơn trung bình
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatVND(report.avgOrderValue)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Trung bình / đơn hợp lệ
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Tổng chi phí ghi nhận
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatVND(report.profit.totalRecognizedCost)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            VH {formatVND(report.profit.operatingExpenses)} · COGS{' '}
            {formatVND(report.profit.inventoryCogs)}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Lợi nhuận tạm tính
          </div>
          <div
            className={`text-xl font-semibold font-mono mt-1 tabular-nums ${
              report.profit.estimatedProfit >= 0
                ? 'text-[#5A6B49] dark:text-[#A8BA92]'
                : 'text-[#9E2A22] dark:text-[#F5B4AE]'
            }`}
          >
            {formatVND(report.profit.estimatedProfit)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            Biên lợi nhuận: {report.profit.marginPercent.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Giá trị tồn kho
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatVND(report.inventorySummary.totalValue)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            {report.inventorySummary.skuCount} mã ·{' '}
            {report.inventorySummary.lowStockCount} sắp hết
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Nhập hàng (đã xác nhận)
          </div>
          <div className="text-xl font-semibold font-mono text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {formatVND(report.purchaseSummary.confirmedAmount)}
          </div>
          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            {report.purchaseSummary.confirmedOrders} xác nhận ·{' '}
            {report.purchaseSummary.draftOrders} nháp
          </div>
        </div>
      </div>

      {/* Reconciliation Status Bar */}
      <div className="px-4 py-2.5 rounded-xl bg-[#FAF5EE] dark:bg-[#261D19] border border-[#E4D3BE] dark:border-[#49372C] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#3D4F2E] dark:text-[#C4D6B2] font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Đối soát dữ liệu thực: {report.range.label}
            {report.isCategoryFiltered ? ` · Danh mục: ${categoryFilter}` : ''}
            {report.isStaffFiltered ? ` · Nhân viên: ${staffFilter}` : ''}
          </span>
        </div>
        <div className="text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
          Lệch phân bổ danh mục:{' '}
          <strong className="font-mono text-[#3B2924] dark:text-[#F5F0E8]">
            {formatVND(report.reconciliationDiff)}
          </strong>
          {report.profit.excludedCogsExpenses > 0 && (
            <span className="ml-3">
              · Đã loại {formatVND(report.profit.excludedCogsExpenses)} chi phí NL trùng COGS
            </span>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Tổng quan & Biểu đồ', icon: BarChart3 },
            { id: 'periods', label: 'Doanh thu theo kỳ', icon: CalendarRange },
            { id: 'products', label: 'Món & Danh mục', icon: Coffee },
            { id: 'finance', label: 'Chi phí & Lợi nhuận', icon: Wallet },
            { id: 'inventory', label: 'Kho & Nhập hàng', icon: Boxes },
            { id: 'staff', label: 'Nhân viên', icon: Users },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-11 px-4 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#A87952] text-[#3B2924] dark:text-[#F5F0E8]'
                  : 'border-transparent text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Granularity Toggle (shared by Overview & Periods) */}
      {(tab === 'overview' || tab === 'periods') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Độ phân giải thời gian cho biểu đồ và bảng kỳ doanh thu:
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26]">
            {GRANULARITY_OPTIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGranularity(g.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  granularity === g.id
                    ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                    : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: Overview & All 4 Charts */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <RevenueLineChart
              rows={activePeriodRows}
              theme={theme}
              subtitle={activePeriodSubtitle}
            />
            <RevenueBarChart
              rows={activePeriodRows}
              theme={theme}
              subtitle={activePeriodSubtitle}
            />
            <CategoryPieChart
              items={report.categories}
              theme={theme}
              rangeLabel={range.label}
            />
            <RevenueVsCostChart
              rows={activePeriodRows}
              theme={theme}
              subtitle={activePeriodSubtitle}
            />
          </div>

          {/* Payment Method Breakdown */}
          <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5">
            <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] mb-3">
              Cơ cấu phương thức thanh toán
            </h3>
            {report.paymentBreakdown.length === 0 ? (
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Chưa có giao dịch thanh toán trong kỳ lọc.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {report.paymentBreakdown.map((pm) => (
                  <div
                    key={pm.method}
                    className="rounded-xl bg-[#F5F0E8]/50 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#362B26] p-3.5"
                  >
                    <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                      {pm.method}
                    </div>
                    <div className="text-base font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
                      {formatVND(pm.revenue)}
                    </div>
                    <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
                      {formatNumber(pm.count)} đơn · {pm.sharePercent.toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Periods (Day / Week / Month / Year) */}
      {tab === 'periods' && (
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-3 px-4">Kỳ ({activePeriodSubtitle})</th>
                <th className="py-3 px-4 text-right">Số đơn</th>
                <th className="py-3 px-4 text-right">SL món</th>
                <th className="py-3 px-4 text-right">Doanh thu</th>
                <th className="py-3 px-4 text-right">Chi phí VH</th>
                <th className="py-3 px-4 text-right">Giá vốn kho</th>
                <th className="py-3 px-4 text-right">Lợi nhuận</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
              {activePeriodRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-[#68554D] dark:text-[#B9ACA1]"
                  >
                    Không có dữ liệu giao dịch trong kỳ đã chọn.
                  </td>
                </tr>
              ) : (
                activePeriodRows.map((row) => (
                  <tr
                    key={row.key}
                    className="hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/40"
                  >
                    <td className="py-3 px-4 font-medium text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(row.orders)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(row.itemsSold)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium tabular-nums">
                      {formatVND(row.revenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {formatVND(row.expenses)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {formatVND(row.inventoryCogs)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        row.profit >= 0
                          ? 'text-[#5A6B49] dark:text-[#A8BA92]'
                          : 'text-[#9E2A22] dark:text-[#F5B4AE]'
                      }`}
                    >
                      {formatVND(row.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {activePeriodRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[#E4DBD0] dark:border-[#362B26] bg-[#FAF5EE] dark:bg-[#261D19] font-semibold">
                  <td className="py-3 px-4">Tổng cộng</td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    {formatNumber(periodTotals.orders)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    {formatNumber(periodTotals.itemsSold)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatVND(periodTotals.revenue)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatVND(periodTotals.expenses)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatVND(periodTotals.inventoryCogs)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatVND(periodTotals.profit)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {/* TAB 3: Products & Categories */}
      {tab === 'products' && (
        <div className="space-y-6">
          {/* Categories revenue table */}
          <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
            <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
              <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Doanh thu từng danh mục
              </h3>
            </div>
            <table className="w-full min-w-[600px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                  <th className="py-3 px-4">Danh mục</th>
                  <th className="py-3 px-4 text-right">Số món bán</th>
                  <th className="py-3 px-4 text-right">Doanh thu thuần</th>
                  <th className="py-3 px-4 text-right">Tỷ trọng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                {report.categories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                      Chưa có doanh thu danh mục trong kỳ này.
                    </td>
                  </tr>
                ) : (
                  report.categories.map((c) => (
                    <tr key={c.category}>
                      <td className="py-3 px-4 font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                        {c.category}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatNumber(c.quantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums">
                        {formatVND(c.netRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#68554D] dark:text-[#B9ACA1]">
                        {c.sharePercent.toFixed(1)}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Top 10 best sellers */}
            <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
                <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Top 10 món bán chạy
                </h3>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-4">Tên món</th>
                    <th className="py-2.5 px-4 text-right">SL</th>
                    <th className="py-2.5 px-4 text-right">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                  {report.top10Products.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                        Chưa có món bán ra trong kỳ này.
                      </td>
                    </tr>
                  ) : (
                    report.top10Products.map((p, idx) => (
                      <tr key={p.productKey}>
                        <td className="py-2.5 px-4 font-mono text-[#68554D] dark:text-[#B9ACA1]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                            {p.productName}
                          </div>
                          <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                            {p.category}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                          {formatNumber(p.quantity)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatVND(p.netRevenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>

            {/* Slow moving items */}
            <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
                <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Món bán chậm / chưa phát sinh đơn
                </h3>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                    <th className="py-2.5 px-4">Tên món</th>
                    <th className="py-2.5 px-4">Danh mục</th>
                    <th className="py-2.5 px-4 text-right">SL bán</th>
                    <th className="py-2.5 px-4 text-right">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                  {report.slowMovingProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                        Không có dữ liệu sản phẩm.
                      </td>
                    </tr>
                  ) : (
                    report.slowMovingProducts.map((p) => (
                      <tr key={p.productKey}>
                        <td className="py-2.5 px-4 font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                          {p.productName}
                        </td>
                        <td className="py-2.5 px-4 text-[#68554D] dark:text-[#B9ACA1]">
                          {p.category}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-semibold tabular-nums ${
                            p.quantity === 0
                              ? 'text-[#9E2A22] dark:text-[#F5B4AE]'
                              : 'text-[#8A5A2F] dark:text-[#E8C5A0]'
                          }`}
                        >
                          {formatNumber(p.quantity)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatVND(p.netRevenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: Expenses & Profit Breakdown */}
      {tab === 'finance' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 space-y-3">
            <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Bảng tính lợi nhuận tạm tính
            </h3>
            <div className="divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26] text-sm">
              <div className="py-2.5 flex justify-between">
                <span>Doanh thu thuần ({report.range.label})</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatVND(report.profit.revenue)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between text-[#68554D] dark:text-[#B9ACA1]">
                <span>(-) Chi phí vận hành ghi nhận</span>
                <span className="font-mono tabular-nums">
                  -{formatVND(report.profit.operatingExpenses)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between text-[#68554D] dark:text-[#B9ACA1]">
                <span>(-) Giá vốn nguyên liệu xuất kho theo đơn (COGS)</span>
                <span className="font-mono tabular-nums">
                  -{formatVND(report.profit.inventoryCogs)}
                </span>
              </div>
              {report.profit.excludedCogsExpenses > 0 && (
                <div className="py-2.5 flex justify-between text-xs text-[#8A5A2F] dark:text-[#E8C5A0]">
                  <span>Ghi chú: Phiếu chi NL đã loại trừ để tránh tính trùng COGS</span>
                  <span className="font-mono tabular-nums">
                    {formatVND(report.profit.excludedCogsExpenses)}
                  </span>
                </div>
              )}
              <div className="py-3 flex justify-between text-base font-semibold">
                <span>(=) Lợi nhuận tạm tính</span>
                <span
                  className={`font-mono tabular-nums ${
                    report.profit.estimatedProfit >= 0
                      ? 'text-[#5A6B49] dark:text-[#A8BA92]'
                      : 'text-[#9E2A22] dark:text-[#F5B4AE]'
                  }`}
                >
                  {formatVND(report.profit.estimatedProfit)} ({report.profit.marginPercent.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
            <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
              <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Chi phí theo danh mục
              </h3>
            </div>
            <table className="w-full min-w-[700px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                  <th className="py-3 px-4">Danh mục chi phí</th>
                  <th className="py-3 px-4 text-right">Số phiếu</th>
                  <th className="py-3 px-4 text-right">Chi phí vận hành</th>
                  <th className="py-3 px-4 text-right">Loại trừ (COGS)</th>
                  <th className="py-3 px-4 text-right">Tỷ trọng VH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                {report.expenseCategories.map((ec) => (
                  <tr key={ec.category}>
                    <td className="py-3 px-4 font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                      {ec.category}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(ec.count)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium tabular-nums">
                      {formatVND(ec.operatingAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {ec.excludedCogsAmount > 0
                        ? formatVND(ec.excludedCogsAmount)
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#68554D] dark:text-[#B9ACA1]">
                      {ec.sharePercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* TAB 5: Inventory & Purchase Orders */}
      {tab === 'inventory' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
                <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Giá trị tồn kho theo nhóm
                </h3>
              </div>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                    <th className="py-3 px-4">Nhóm nguyên liệu</th>
                    <th className="py-3 px-4 text-right">Số mã</th>
                    <th className="py-3 px-4 text-right">Giá trị tồn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                  {report.inventorySummary.byCategory.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-medium">{row.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatNumber(row.itemCount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatVND(row.totalValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
                <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Tổng hợp nhập hàng theo nhà cung cấp
                </h3>
              </div>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                    <th className="py-3 px-4">Nhà cung cấp</th>
                    <th className="py-3 px-4 text-right">Số phiếu</th>
                    <th className="py-3 px-4 text-right">Tổng nhập</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                  {report.purchaseSummary.supplierBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                        Chưa có phiếu nhập đã xác nhận trong kỳ lọc.
                      </td>
                    </tr>
                  ) : (
                    report.purchaseSummary.supplierBreakdown.map((s) => (
                      <tr key={s.supplierName}>
                        <td className="py-3 px-4 font-medium">{s.supplierName}</td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatNumber(s.orderCount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatVND(s.totalAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
            <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
              <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Danh sách phiếu nhập hàng ({report.range.label})
              </h3>
            </div>
            <table className="w-full min-w-[720px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                  <th className="py-3 px-4">Mã phiếu</th>
                  <th className="py-3 px-4">Ngày nhập</th>
                  <th className="py-3 px-4">Nhà cung cấp</th>
                  <th className="py-3 px-4">Người nhập</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                {report.purchaseSummary.filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                      Không có phiếu nhập hàng nào trong kỳ lọc.
                    </td>
                  </tr>
                ) : (
                  report.purchaseSummary.filteredOrders.map((po) => (
                    <tr key={po.id}>
                      <td className="py-3 px-4 font-mono text-xs font-semibold">
                        {po.code}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                        {formatFullDateTime(po.importDate)}
                      </td>
                      <td className="py-3 px-4">{po.supplierName}</td>
                      <td className="py-3 px-4 text-[#68554D] dark:text-[#B9ACA1]">
                        {po.importerName}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium">
                        {po.status === 'confirmed' ? (
                          <span className="text-[#3D4F2E] dark:text-[#C4D6B2]">
                            Đã xác nhận
                          </span>
                        ) : po.status === 'draft' ? (
                          <span className="text-[#8A5A2F] dark:text-[#E8C5A0]">
                            Nháp
                          </span>
                        ) : (
                          <span className="text-[#9E2A22] dark:text-[#F5B4AE]">
                            Đã hủy
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatVND(po.totalAmount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* TAB 6: Staff Performance */}
      {tab === 'staff' && (
        <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
          <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
            <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Báo cáo doanh thu theo nhân viên
            </h3>
          </div>
          <table className="w-full min-w-[720px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-3 px-4">Nhân viên</th>
                <th className="py-3 px-4">Chức vụ</th>
                <th className="py-3 px-4 text-right">Số đơn</th>
                <th className="py-3 px-4 text-right">SL món</th>
                <th className="py-3 px-4 text-right">Doanh thu</th>
                <th className="py-3 px-4 text-right">Đơn trung bình</th>
                <th className="py-3 px-4 text-right">Tỷ trọng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
              {report.staffReport.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#68554D] dark:text-[#B9ACA1]">
                    Chưa có đơn hàng nào ghi nhận nhân viên trong kỳ lọc.
                  </td>
                </tr>
              ) : (
                report.staffReport.map((s) => (
                  <tr key={s.staffName}>
                    <td className="py-3 px-4 font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                      {s.staffName}
                    </td>
                    <td className="py-3 px-4 text-[#68554D] dark:text-[#B9ACA1]">
                      {s.role}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(s.ordersCount)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(s.itemsSold)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatVND(s.revenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {formatVND(s.avgOrderValue)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#68554D] dark:text-[#B9ACA1]">
                      {s.sharePercent.toFixed(1)}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* Drawers & Print Modal */}
      <OrdersDetailDrawer
        open={detailDrawerOpen}
        report={report}
        onClose={() => setDetailDrawerOpen(false)}
      />

      <ReportPrintModal
        open={printOpen}
        report={report}
        granularity={granularity}
        settings={settings}
        staffFilter={staffFilter}
        categoryFilter={categoryFilter}
        onClose={() => setPrintOpen(false)}
      />
    </div>
  );
}
