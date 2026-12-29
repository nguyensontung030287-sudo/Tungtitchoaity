import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { StoreSettings } from '../../types';
import { formatFullDateTime, formatNumber, formatVND } from '../../utils/format';
import { ComprehensiveReport, ReportGranularity } from '../../utils/reports';

interface ReportPrintModalProps {
  open: boolean;
  report: ComprehensiveReport;
  granularity: ReportGranularity;
  settings: StoreSettings;
  staffFilter: string;
  categoryFilter: string;
  onClose: () => void;
}

const GRANULARITY_LABEL: Record<ReportGranularity, string> = {
  day: 'Theo ngày',
  week: 'Theo tuần',
  month: 'Theo tháng',
  year: 'Theo năm',
};

export function ReportPrintModal({
  open,
  report,
  granularity,
  settings,
  staffFilter,
  categoryFilter,
  onClose,
}: ReportPrintModalProps) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('printing-invoice');
    return () => {
      document.body.classList.remove('printing-invoice');
    };
  }, [open]);

  if (!open) return null;

  const periodRows =
    granularity === 'day'
      ? report.periodsByDay
      : granularity === 'week'
      ? report.periodsByWeek
      : granularity === 'month'
      ? report.periodsByMonth
      : report.periodsByYear;

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div
      className="invoice-print-portal fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="invoice-print-dialog w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print shrink-0 px-5 py-3.5 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Xem trước bản in báo cáo (A4)
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
              {report.range.label} · {GRANULARITY_LABEL[granularity]}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-4 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In báo cáo</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="invoice-print-scroll overflow-y-auto bg-[#F5F0E8] dark:bg-[#171210] p-6">
          <div className="invoice-paper invoice-paper-a4 mx-auto max-w-[780px] bg-white text-[#1F1714] border border-[#E4DBD0] shadow-md p-8 space-y-6 text-xs">
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-[#3B2924] pb-4 gap-4">
              <div>
                <div className="text-lg font-bold tracking-wide text-[#3B2924]">
                  {settings.storeName}
                </div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#68554D]">
                  {settings.slogan}
                </div>
                <div className="text-[11px] text-[#4E3F39] mt-1">
                  {settings.address} · ĐT: {settings.phone}
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold text-[#3B2924]">
                  BÁO CÁO QUẢN TRỊ & THỐNG KÊ
                </div>
                <div className="text-[11px] text-[#4E3F39] mt-0.5">
                  Kỳ: <strong>{report.range.label}</strong>
                </div>
                <div className="text-[11px] text-[#68554D]">
                  Lọc NV: {staffFilter === 'all' ? 'Tất cả' : staffFilter} · DM:{' '}
                  {categoryFilter === 'all' ? 'Tất cả' : categoryFilter}
                </div>
                <div className="text-[10px] text-[#68554D] mt-0.5">
                  In lúc: {formatFullDateTime(new Date().toISOString())}
                </div>
              </div>
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Doanh thu hôm nay', value: formatVND(report.todayRevenue) },
                { label: 'Doanh thu kỳ lọc', value: formatVND(report.totalRevenue) },
                { label: 'Số đơn hợp lệ', value: formatNumber(report.orderCount) },
                { label: 'Giá trị đơn TB', value: formatVND(report.avgOrderValue) },
                { label: 'Chi phí vận hành', value: formatVND(report.profit.operatingExpenses) },
                { label: 'Giá vốn xuất kho', value: formatVND(report.profit.inventoryCogs) },
                { label: 'Lợi nhuận tạm tính', value: formatVND(report.profit.estimatedProfit) },
                { label: 'Giá trị tồn kho', value: formatVND(report.inventorySummary.totalValue) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="border border-[#E4DBD0] rounded-lg p-2.5"
                >
                  <div className="text-[10px] text-[#68554D]">{kpi.label}</div>
                  <div className="text-xs font-mono font-bold text-[#3B2924] mt-0.5 tabular-nums">
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Period Revenue Table */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#3B2924] mb-2">
                1. Doanh thu & chi phí ({GRANULARITY_LABEL[granularity]})
              </h3>
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="border-y border-[#3B2924] text-left">
                    <th className="py-1.5 px-2">Kỳ</th>
                    <th className="py-1.5 px-2 text-right">Đơn</th>
                    <th className="py-1.5 px-2 text-right">Doanh thu</th>
                    <th className="py-1.5 px-2 text-right">Chi phí VH</th>
                    <th className="py-1.5 px-2 text-right">COGS</th>
                    <th className="py-1.5 px-2 text-right">Lợi nhuận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]">
                  {periodRows.slice(0, 20).map((r) => (
                    <tr key={r.key}>
                      <td className="py-1 px-2">{r.label}</td>
                      <td className="py-1 px-2 text-right tabular-nums">{r.orders}</td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums">{formatVND(r.revenue)}</td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums">{formatVND(r.expenses)}</td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums">{formatVND(r.inventoryCogs)}</td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums">{formatVND(r.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Categories + Top 10 */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#3B2924] mb-2">
                  2. Doanh thu theo danh mục
                </h3>
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-y border-[#3B2924] text-left">
                      <th className="py-1 px-1.5">Danh mục</th>
                      <th className="py-1 px-1.5 text-right">SL</th>
                      <th className="py-1 px-1.5 text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DBD0]">
                    {report.categories.map((c) => (
                      <tr key={c.category}>
                        <td className="py-1 px-1.5">{c.category}</td>
                        <td className="py-1 px-1.5 text-right tabular-nums">{c.quantity}</td>
                        <td className="py-1 px-1.5 text-right font-mono tabular-nums">{formatVND(c.netRevenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#3B2924] mb-2">
                  3. Top 10 món bán chạy
                </h3>
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-y border-[#3B2924] text-left">
                      <th className="py-1 px-1.5">Tên món</th>
                      <th className="py-1 px-1.5 text-right">SL</th>
                      <th className="py-1 px-1.5 text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DBD0]">
                    {report.top10Products.map((p) => (
                      <tr key={p.productKey}>
                        <td className="py-1 px-1.5 truncate max-w-[160px]">{p.productName}</td>
                        <td className="py-1 px-1.5 text-right tabular-nums">{p.quantity}</td>
                        <td className="py-1 px-1.5 text-right font-mono tabular-nums">{formatVND(p.netRevenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Staff & Purchase summary */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#3B2924] mb-2">
                  4. Doanh thu theo nhân viên
                </h3>
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-y border-[#3B2924] text-left">
                      <th className="py-1 px-1.5">Nhân viên</th>
                      <th className="py-1 px-1.5 text-right">Đơn</th>
                      <th className="py-1 px-1.5 text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DBD0]">
                    {report.staffReport.map((s) => (
                      <tr key={s.staffName}>
                        <td className="py-1 px-1.5">{s.staffName}</td>
                        <td className="py-1 px-1.5 text-right tabular-nums">{s.ordersCount}</td>
                        <td className="py-1 px-1.5 text-right font-mono tabular-nums">{formatVND(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#3B2924] mb-2">
                  5. Nhập hàng & đối soát
                </h3>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between border-b border-[#E4DBD0] py-1">
                    <span>Phiếu nhập đã xác nhận</span>
                    <span className="font-mono tabular-nums">
                      {report.purchaseSummary.confirmedOrders} phiếu · {formatVND(report.purchaseSummary.confirmedAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E4DBD0] py-1">
                    <span>Phiếu nhập nháp / hủy</span>
                    <span className="tabular-nums">
                      {report.purchaseSummary.draftOrders} nháp · {report.purchaseSummary.cancelledOrders} hủy
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E4DBD0] py-1">
                    <span>Đơn hủy / hoàn tiền đã loại trừ</span>
                    <span className="tabular-nums">
                      {report.filteredExcludedOrders.length} đơn
                    </span>
                  </div>
                  <div className="flex justify-between py-1 font-semibold">
                    <span>Chênh lệch đối soát danh mục</span>
                    <span className="font-mono tabular-nums">
                      {formatVND(report.reconciliationDiff)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
