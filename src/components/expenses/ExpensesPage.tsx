import { useMemo, useState } from 'react';
import {
  Download,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseRecord,
  InventoryTransaction,
  OrderRecord,
  UserProfile,
} from '../../types';
import { exportExpensesToCsv } from '../../utils/expensesCsv';
import {
  EXPENSE_CATEGORIES,
  canDeleteExpense,
  computeProfitBreakdown,
} from '../../utils/finance';
import { formatFullDateTime, formatVND } from '../../utils/format';
import { ExpenseModal } from './ExpenseModal';

interface ExpensesPageProps {
  expenses: ExpenseRecord[];
  orders: OrderRecord[];
  inventoryTransactions: InventoryTransaction[];
  user: UserProfile;
  showSampleData: boolean;
  onUpsertExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (expenseId: string) => boolean;
}

export function ExpensesPage({
  expenses,
  orders,
  inventoryTransactions,
  user,
  showSampleData,
  onUpsertExpense,
  onDeleteExpense,
}: ExpensesPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>(
    'all'
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(
    null
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const allowDelete = canDeleteExpense(user.role);

  const sourceExpenses = useMemo(
    () =>
      (showSampleData
        ? expenses
        : expenses.filter((e) => e.source === 'live')
      ).sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [expenses, showSampleData]
  );

  const sourceOrders = useMemo(
    () => (showSampleData ? orders : orders.filter((o) => o.source === 'live')),
    [orders, showSampleData]
  );

  const sourceInventoryTx = useMemo(
    () =>
      showSampleData
        ? inventoryTransactions
        : inventoryTransactions.filter((t) => t.source === 'live'),
    [inventoryTransactions, showSampleData]
  );

  const dateRange = useMemo(() => {
    if (!dateFrom && !dateTo) return undefined;
    const startMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : 0;
    const endMs = dateTo
      ? new Date(`${dateTo}T23:59:59.999`).getTime()
      : Number.MAX_SAFE_INTEGER;
    return { startMs, endMs };
  }, [dateFrom, dateTo]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceExpenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) {
        return false;
      }
      if (dateRange) {
        const t = new Date(exp.createdAt).getTime();
        if (t < dateRange.startMs || t > dateRange.endMs) return false;
      }
      if (q) {
        const matchCode = (exp.code ?? '').toLowerCase().includes(q);
        const matchTitle = exp.title.toLowerCase().includes(q);
        const matchCat = exp.category.toLowerCase().includes(q);
        const matchRec = (exp.recordedBy ?? '').toLowerCase().includes(q);
        const matchNote = (exp.note ?? '').toLowerCase().includes(q);
        if (!matchCode && !matchTitle && !matchCat && !matchRec && !matchNote) {
          return false;
        }
      }
      return true;
    });
  }, [sourceExpenses, categoryFilter, dateRange, search]);

  const profitSummary = useMemo(
    () =>
      computeProfitBreakdown(
        sourceOrders,
        sourceExpenses,
        sourceInventoryTx,
        dateRange
      ),
    [sourceOrders, sourceExpenses, sourceInventoryTx, dateRange]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    EXPENSE_CATEGORIES.forEach((c) => map.set(c, 0));
    sourceExpenses.forEach((exp) => {
      if (dateRange) {
        const t = new Date(exp.createdAt).getTime();
        if (t < dateRange.startMs || t > dateRange.endMs) return;
      }
      if (exp.isCogsRecorded) return;
      map.set(exp.category, (map.get(exp.category) ?? 0) + exp.amount);
    });
    const maxVal = Math.max(1, ...Array.from(map.values()));
    return EXPENSE_CATEGORIES.map((cat) => {
      const amount = map.get(cat) ?? 0;
      return { category: cat, amount, percent: Math.round((amount / maxVal) * 100) };
    }).sort((a, b) => b.amount - a.amount);
  }, [sourceExpenses, dateRange]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const hasFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const applyQuickMonth = (offsetMonths: number) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + offsetMonths + 1, 0);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    setDateFrom(fmt(start));
    setDateTo(fmt(end));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2E201C] dark:text-[#F5F0E8]">
            Quản lý chi phí
          </h1>
          <p className="text-sm text-[#7D6B62] dark:text-[#B9AAA1] mt-1">
            Theo dõi phiếu chi theo 8 danh mục và đối chiếu lợi nhuận tạm tính không trùng giá vốn
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportExpensesToCsv(filteredExpenses)}
            disabled={filteredExpenses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#261B18] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#332520] disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Thêm chi phí
          </button>
        </div>
      </div>

      {/* Profit & Expense KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4">
          <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
            Doanh thu {dateRange ? 'kỳ lọc' : 'tích lũy'}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
            {formatVND(profitSummary.revenue)}
          </p>
          <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] mt-1">
            Không tính đơn hủy / hoàn tiền
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Chi phí ghi nhận
            </p>
            <Wallet className="w-4 h-4 text-[#A87952]" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
            {formatVND(profitSummary.totalRecognizedCost)}
          </p>
          <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] mt-1 tabular-nums">
            Phiếu chi: {formatVND(profitSummary.operatingExpenses)}
            {profitSummary.inventoryCogs > 0
              ? ` · Giá vốn: ${formatVND(profitSummary.inventoryCogs)}`
              : ''}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Lợi nhuận tạm tính
            </p>
            {profitSummary.estimatedProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 text-[#7B8B68]" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-600" />
            )}
          </div>
          <p
            className={`text-2xl font-bold tabular-nums mt-1 ${
              profitSummary.estimatedProfit >= 0
                ? 'text-[#4E613B] dark:text-[#B6C8A3]'
                : 'text-red-700 dark:text-red-300'
            }`}
          >
            {formatVND(profitSummary.estimatedProfit)}
          </p>
          <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] mt-1 tabular-nums">
            Biên lợi nhuận: {profitSummary.marginPercent.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4">
          <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
            NVL đã hạch toán giá vốn
          </p>
          <p className="text-2xl font-bold tabular-nums text-[#6F5D54] dark:text-[#C9B9AF] mt-1">
            {formatVND(profitSummary.excludedCogsExpenses)}
          </p>
          <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] mt-1">
            Đã loại trừ để tránh tính trùng
          </p>
        </div>
      </div>

      {/* Category summary */}
      <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
            Tổng hợp chi phí theo danh mục
          </h2>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => applyQuickMonth(0)}
              className="px-2.5 py-1 rounded-lg bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#F5F0E8] font-medium hover:bg-[#EAE1D3] dark:hover:bg-[#3F2E28]"
            >
              Tháng này
            </button>
            <button
              type="button"
              onClick={() => applyQuickMonth(-1)}
              className="px-2.5 py-1 rounded-lg bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#F5F0E8] font-medium hover:bg-[#EAE1D3] dark:hover:bg-[#3F2E28]"
            >
              Tháng trước
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1 rounded-lg text-[#7D6B62] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:bg-[#332520]"
              >
                Tất cả
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
          {categoryTotals.map((row) => (
            <button
              key={row.category}
              type="button"
              onClick={() =>
                setCategoryFilter((prev) =>
                  prev === row.category ? 'all' : row.category
                )
              }
              className={`text-left space-y-1 rounded-lg p-2 -mx-2 transition-colors ${
                categoryFilter === row.category
                  ? 'bg-[#F5F0E8] dark:bg-[#332520]'
                  : 'hover:bg-[#FAF7F2] dark:hover:bg-[#2E211D]/60'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                  {row.category}
                </span>
                <span className="font-semibold tabular-nums text-[#5A4942] dark:text-[#D9CCC3]">
                  {formatVND(row.amount)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EFE8DC] dark:bg-[#3A2B25] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#A87952] transition-all"
                  style={{ width: `${row.amount > 0 ? Math.max(4, row.percent) : 0}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4 space-y-1">
          <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
            Tìm kiếm
          </span>
          <div className="relative">
            <Search className="w-4 h-4 text-[#8B786E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mã phiếu chi, nội dung, người ghi nhận..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
            />
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
            Danh mục
          </span>
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | ExpenseCategory)
            }
            className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
          >
            <option value="all">Tất cả danh mục</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
            Từ ngày
          </span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
          />
        </div>

        <div className="lg:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
            Đến ngày
          </span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
            />
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-2 rounded-lg text-xs font-semibold text-[#7D6B62] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:bg-[#332520] shrink-0"
              >
                Đặt lại
              </button>
            )}
          </div>
        </div>
      </div>

      {!allowDelete && (
        <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] px-4 py-2.5 flex items-center gap-2 text-xs text-[#6F5D54] dark:text-[#C9B9AF]">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          Quyền hiện tại ({user.role}) chỉ được phép thêm và xem phiếu chi. Chức năng xóa chỉ dành cho Chủ quán / Quản lý.
        </div>
      )}

      {/* Expenses table */}
      <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-[#EFE8DC] dark:border-[#3A2B25] flex items-center justify-between text-xs text-[#6F5D54] dark:text-[#C9B9AF]">
          <span>
            Hiển thị <strong className="text-[#2E201C] dark:text-[#F5F0E8] tabular-nums">{filteredExpenses.length}</strong> phiếu chi
          </span>
          <span>
            Tổng cộng:{' '}
            <strong className="text-[#2E201C] dark:text-[#F5F0E8] tabular-nums">
              {formatVND(filteredTotal)}
            </strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
              <tr>
                <th className="py-3 px-4 text-left">Mã phiếu</th>
                <th className="py-3 px-4 text-left">Ngày chi</th>
                <th className="py-3 px-4 text-left">Danh mục</th>
                <th className="py-3 px-4 text-left">Nội dung & ghi chú</th>
                <th className="py-3 px-4 text-left">Người ghi nhận</th>
                <th className="py-3 px-4 text-right">Số tiền</th>
                <th className="py-3 px-4 text-right w-28">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-sm text-[#7D6B62] dark:text-[#B9AAA1]"
                  >
                    Chưa có phiếu chi phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => {
                  const isConfirming = pendingDeleteId === exp.id;
                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-[#FAF7F2]/70 dark:hover:bg-[#2E211D]/50 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#5A4942] dark:text-[#D9CCC3] whitespace-nowrap">
                        {exp.code ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3] tabular-nums whitespace-nowrap">
                        {formatFullDateTime(exp.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#3B2924] dark:text-[#E8DACB] whitespace-nowrap">
                        {exp.category}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#2E201C] dark:text-[#F5F0E8]">
                          {exp.title}
                        </p>
                        {(exp.note || exp.isCogsRecorded) && (
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-[#7D6B62] dark:text-[#B9AAA1]">
                            {exp.isCogsRecorded && (
                              <span className="font-semibold text-amber-800 dark:text-amber-300">
                                Đã ghi nhận giá vốn (không tính trùng)
                              </span>
                            )}
                            {exp.note && <span>{exp.note}</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3]">
                        {exp.recordedBy ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] whitespace-nowrap">
                        {formatVND(exp.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2 py-1 rounded text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#EFE8DC] dark:hover:bg-[#3A2B25]"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteExpense(exp.id);
                                  setPendingDeleteId(null);
                                }}
                                className="px-2 py-1 rounded text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                              >
                                Xóa
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExpense(exp);
                                  setModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520]"
                                title="Sửa phiếu chi"
                                aria-label="Sửa phiếu chi"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={!allowDelete}
                                onClick={() => setPendingDeleteId(exp.id)}
                                className="p-1.5 rounded-lg text-[#8B786E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 disabled:cursor-not-allowed"
                                title={
                                  allowDelete
                                    ? 'Xóa phiếu chi'
                                    : 'Cần quyền Chủ quán / Quản lý để xóa'
                                }
                                aria-label="Xóa phiếu chi"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ExpenseModal
        open={modalOpen}
        expense={editingExpense}
        existingExpenses={expenses}
        defaultRecorderName={user.name}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={onUpsertExpense}
      />
    </div>
  );
}
