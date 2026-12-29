import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  DataFilter,
  OrderRecord,
  OrderStatus,
  StaffMember,
  StoreSettings,
} from '../../types';
import {
  endOfDay,
  formatFullDateTime,
  formatNumber,
  formatVND,
  parseDateInputValue,
  startOfDay,
  toDateKey,
} from '../../utils/format';
import { exportOrdersToCsv } from '../../utils/ordersCsv';
import { InvoicePrintModal } from './InvoicePrintModal';
import { ORDER_STATUS_META, OrderDetailDrawer } from './OrderDetailDrawer';

interface OrdersPageProps {
  orders: OrderRecord[];
  staff: StaffMember[];
  settings: StoreSettings;
  showSampleData: boolean;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onCancelOrder: (orderId: string, reason: string) => void;
  onRefundOrder: (orderId: string, reason: string) => void;
}

type DateScope =
  | 'all'
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'thisMonth'
  | 'custom';

type StatusFilter = 'all' | OrderStatus;

const PAGE_SIZE = 25;

export function OrdersPage({
  orders,
  staff,
  settings,
  showSampleData,
  onUpdateSettings,
  onCancelOrder,
  onRefundOrder,
}: OrdersPageProps) {
  const defaultCustomStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return toDateKey(d);
  }, []);
  const defaultCustomEnd = useMemo(() => toDateKey(new Date()), []);

  const [searchQuery, setSearchQuery] = useState('');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [dateScope, setDateScope] = useState<DateScope>('all');
  const [customStart, setCustomStart] = useState(defaultCustomStart);
  const [customEnd, setCustomEnd] = useState(defaultCustomEnd);
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<DataFilter>(
    showSampleData ? 'all' : 'live'
  );
  const [page, setPage] = useState(1);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const effectiveSource: DataFilter = showSampleData ? sourceFilter : 'live';

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // Unique staff list combining active staff roster and any staff name stamped on orders
  const staffOptions = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((s) => set.add(s.name));
    orders.forEach((o) => {
      if (o.staffName) set.add(o.staffName);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [staff, orders]);

  const dateBounds = useMemo<{ start: number; end: number } | null>(() => {
    if (dateScope === 'all') return null;
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    switch (dateScope) {
      case 'today':
        return { start: todayStart.getTime(), end: todayEnd.getTime() };
      case 'yesterday': {
        const y = new Date(todayStart);
        y.setDate(y.getDate() - 1);
        return { start: startOfDay(y).getTime(), end: endOfDay(y).getTime() };
      }
      case '7d': {
        const s = new Date(todayStart);
        s.setDate(s.getDate() - 6);
        return { start: s.getTime(), end: todayEnd.getTime() };
      }
      case '30d': {
        const s = new Date(todayStart);
        s.setDate(s.getDate() - 29);
        return { start: s.getTime(), end: todayEnd.getTime() };
      }
      case 'thisMonth': {
        const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        return { start: s.getTime(), end: todayEnd.getTime() };
      }
      case 'custom': {
        const ps = parseDateInputValue(customStart);
        const pe = parseDateInputValue(customEnd);
        const s = ps ? startOfDay(ps) : todayStart;
        const e = pe ? endOfDay(pe) : todayEnd;
        return s.getTime() <= e.getTime()
          ? { start: s.getTime(), end: e.getTime() }
          : { start: e.getTime(), end: s.getTime() };
      }
    }
  }, [dateScope, customStart, customEnd]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (effectiveSource !== 'all' && order.source !== effectiveSource) {
        return false;
      }
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }
      if (staffFilter !== 'all' && (order.staffName ?? '') !== staffFilter) {
        return false;
      }
      if (dateBounds) {
        const t = new Date(order.createdAt).getTime();
        if (t < dateBounds.start || t > dateBounds.end) return false;
      }
      if (q) {
        const haystack = [
          order.code,
          order.customerName,
          order.tableLabel,
          order.staffName ?? '',
          order.paymentMethod,
          ...order.items.map((i) => i.productName),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [orders, effectiveSource, statusFilter, staffFilter, dateBounds, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = useMemo(() => {
    const startIdx = (safePage - 1) * PAGE_SIZE;
    return filteredOrders.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredOrders, safePage]);

  const metrics = useMemo(() => {
    let revenue = 0;
    let preparingCount = 0;
    let voidRefundCount = 0;
    filteredOrders.forEach((o) => {
      if (o.status === 'completed') revenue += o.totalAmount;
      if (o.status === 'preparing') {
        revenue += o.totalAmount;
        preparingCount += 1;
      }
      if (o.status === 'cancelled' || o.status === 'refunded') {
        voidRefundCount += 1;
      }
    });
    return {
      totalCount: filteredOrders.length,
      revenue,
      preparingCount,
      voidRefundCount,
    };
  }, [filteredOrders]);

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) ?? null
    : null;
  const printingOrder = printingOrderId
    ? orders.find((o) => o.id === printingOrderId) ?? null
    : null;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    dateScope !== 'all' ||
    staffFilter !== 'all' ||
    statusFilter !== 'all' ||
    (showSampleData && sourceFilter !== 'all');

  const handleResetFilters = () => {
    setSearchQuery('');
    setDateScope('all');
    setStaffFilter('all');
    setStatusFilter('all');
    setSourceFilter(showSampleData ? 'all' : 'live');
    setPage(1);
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupCode.trim().toUpperCase();
    if (!q) {
      setLookupError('Vui lòng nhập mã hóa đơn cần tra cứu.');
      return;
    }
    const found =
      orders.find((o) => o.code.toUpperCase() === q) ??
      orders.find((o) => o.code.toUpperCase().includes(q));
    if (!found) {
      setLookupError(`Không tìm thấy giao dịch với mã "${lookupCode.trim()}".`);
      return;
    }
    setLookupError(null);
    setSelectedOrderId(found.id);
  };

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      flashNotice('Không có đơn hàng nào để xuất CSV.');
      return;
    }
    exportOrdersToCsv(filteredOrders);
    flashNotice(`Đã xuất ${filteredOrders.length} đơn hàng ra file CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
            Đơn hàng &amp; Hóa đơn
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            Quản lý {formatNumber(orders.length)} giao dịch · In hóa đơn nhiệt 80mm / A5 và lưu vết hủy, hoàn tiền.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Xuất CSV ({formatNumber(filteredOrders.length)})</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 border border-[#7B8B68]/30 px-4 py-2.5 text-[13px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Đơn hàng phù hợp lọc
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
            {formatNumber(metrics.totalCount)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Tổng tiền (không gồm hủy/hoàn)
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
            {formatVND(metrics.revenue)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Đang phục vụ
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
            {formatNumber(metrics.preparingCount)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Đã hủy / Hoàn tiền
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#B5473C] dark:text-[#E58A80] tabular-nums">
            {formatNumber(metrics.voidRefundCount)}
          </div>
        </div>
      </section>

      {/* Transaction Lookup Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
        <form
          onSubmit={handleLookupSubmit}
          className="flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
            Tra cứu giao dịch:
          </div>
          <div className="relative flex-1 max-w-sm">
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => {
                setLookupCode(e.target.value);
                setLookupError(null);
              }}
              placeholder="Nhập mã hóa đơn (vd: DC-2812-1045)..."
              className="w-full h-9 pl-3 pr-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-xl bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            Tra cứu ngay
          </button>
          {lookupError && (
            <span className="text-xs text-[#B5473C] dark:text-[#E58A80]">
              {lookupError}
            </span>
          )}
        </form>
      </section>

      {/* Search & Multi-filter Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr] gap-2.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã đơn, khách hàng, bàn, nhân viên, tên món..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          {/* Date Filter */}
          <select
            aria-label="Lọc theo ngày"
            value={dateScope}
            onChange={(e) => {
              setDateScope(e.target.value as DateScope);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          >
            <option value="all">Ngày: Tất cả</option>
            <option value="today">Hôm nay</option>
            <option value="yesterday">Hôm qua</option>
            <option value="7d">7 ngày gần nhất</option>
            <option value="30d">30 ngày gần nhất</option>
            <option value="thisMonth">Tháng này</option>
            <option value="custom">Tùy chọn ngày...</option>
          </select>

          {/* Staff Filter */}
          <select
            aria-label="Lọc theo nhân viên"
            value={staffFilter}
            onChange={(e) => {
              setStaffFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          >
            <option value="all">Nhân viên: Tất cả</option>
            {staffOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          >
            <option value="all">Trạng thái: Tất cả</option>
            <option value="completed">Hoàn tất</option>
            <option value="preparing">Đang phục vụ</option>
            <option value="cancelled">Đã hủy</option>
            <option value="refunded">Đã hoàn tiền</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {dateScope === 'custom' && (
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => {
                    setCustomStart(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                />
                <span className="text-[#68554D] dark:text-[#B9ACA1]">đến</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => {
                    setCustomEnd(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                />
              </div>
            )}

            {showSampleData && (
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-[#EDE6DA] dark:bg-[#2D2420]"
                role="group"
                aria-label="Lọc nguồn dữ liệu"
              >
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'live', label: 'Giao dịch thật' },
                    { id: 'sample', label: 'Dữ liệu mẫu' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSourceFilter(item.id);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                      sourceFilter === item.id
                        ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                        : 'text-[#68554D] dark:text-[#B9ACA1]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>
      </section>

      {/* Orders Table */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] bg-[#F5F0E8]/60 dark:bg-[#1E1714] text-[11.5px] font-semibold text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-3 px-4 whitespace-nowrap">Mã đơn</th>
                <th className="py-3 px-3 whitespace-nowrap">Ngày giờ</th>
                <th className="py-3 px-3 whitespace-nowrap">Nhân viên</th>
                <th className="py-3 px-3 whitespace-nowrap">Khách hàng</th>
                <th className="py-3 px-3 whitespace-nowrap">Bàn</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">SL món</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Tổng tiền</th>
                <th className="py-3 px-3 whitespace-nowrap">Thanh toán</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] text-[13px]">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-14 px-4 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]"
                  >
                    Không có đơn hàng nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  const itemQty = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrderId(order.id)}
                      className="hover:bg-[#F5F0E8]/55 dark:hover:bg-[#2D2420]/55 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                          {order.code}
                        </div>
                        {order.source === 'sample' && (
                          <div className="text-[10px] text-[#68554D] dark:text-[#B9ACA1]">
                            Mẫu
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                        {formatFullDateTime(order.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                        {order.staffName ?? 'Không rõ'}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                        {order.customerName}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                        {order.tableLabel}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-xs tabular-nums">
                        {itemQty}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                        {order.paymentMethod}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.bgColor} ${statusMeta.textColor} ${statusMeta.borderColor}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            title="Xem chi tiết"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#EDE6DA] dark:hover:bg-[#3A302B] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintingOrderId(order.id)}
                            title="In hóa đơn (80mm / A5)"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A87952] dark:text-[#C49368] hover:bg-[#A87952]/12 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredOrders.length > PAGE_SIZE && (
          <div className="px-4 py-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 text-xs text-[#68554D] dark:text-[#B9ACA1]">
            <span className="tabular-nums">
              Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredOrders.length)} /{' '}
              {formatNumber(filteredOrders.length)} đơn
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                aria-label="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                aria-label="Trang sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Order Detail Drawer */}
      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onPrintInvoice={(ord) => setPrintingOrderId(ord.id)}
        onCancelOrder={(id, reason) => {
          onCancelOrder(id, reason);
          flashNotice('Đã hủy đơn hàng và ghi nhận lý do vào lịch sử giao dịch.');
        }}
        onRefundOrder={(id, reason) => {
          onRefundOrder(id, reason);
          flashNotice('Đã hoàn tiền giao dịch và ghi nhận lý do vào lịch sử.');
        }}
      />

      {/* Printable Invoice Modal (80mm Thermal & A5) */}
      <InvoicePrintModal
        open={Boolean(printingOrder)}
        order={printingOrder}
        settings={settings}
        onClose={() => setPrintingOrderId(null)}
        onUpdateSettings={onUpdateSettings}
      />
    </div>
  );
}
