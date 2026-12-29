import { Download, X } from 'lucide-react';
import { formatFullDateTime, formatNumber, formatVND } from '../../utils/format';
import { ComprehensiveReport } from '../../utils/reports';
import { exportDetailedOrdersCsv } from '../../utils/reportsCsv';

interface OrdersDetailDrawerProps {
  open: boolean;
  report: ComprehensiveReport;
  onClose: () => void;
}

export function OrdersDetailDrawer({
  open,
  report,
  onClose,
}: OrdersDetailDrawerProps) {
  if (!open) return null;

  const ordersSum = report.filteredValidOrders.reduce(
    (s, o) => s + o.totalAmount,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl h-full bg-white dark:bg-[#221B18] border-l border-[#E4DBD0] dark:border-[#362B26] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Chi tiết đơn hàng đối soát
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
              {report.range.label} · {formatNumber(report.orderCount)} đơn hợp lệ
              {report.filteredExcludedOrders.length > 0
                ? ` · Loại trừ ${report.filteredExcludedOrders.length} đơn hủy/hoàn`
                : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportDetailedOrdersCsv(report)}
              className="h-9 px-3 rounded-xl text-xs font-medium border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất CSV</span>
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

        <div className="px-5 py-3 bg-[#FAF5EE] dark:bg-[#261D19] border-b border-[#E4DBD0] dark:border-[#362B26] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#68554D] dark:text-[#B9ACA1]">
            Tổng doanh thu báo cáo:{' '}
            <strong className="font-mono text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
              {formatVND(report.totalRevenue)}
            </strong>
          </span>
          {!report.isCategoryFiltered && (
            <span className="text-[#3D4F2E] dark:text-[#C4D6B2] font-medium tabular-nums">
              Khớp tổng hóa đơn gốc: {formatVND(ordersSum)} (lệch{' '}
              {formatVND(report.totalRevenue - ordersSum)})
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {report.filteredValidOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]">
              Không có giao dịch nào trong kỳ báo cáo đã chọn.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-white dark:bg-[#221B18] border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                <tr>
                  <th className="py-2.5 px-4">Mã đơn</th>
                  <th className="py-2.5 px-4">Thời gian</th>
                  <th className="py-2.5 px-4">Nhân viên</th>
                  <th className="py-2.5 px-4">Khách / Bàn</th>
                  <th className="py-2.5 px-4 text-right">SL món</th>
                  <th className="py-2.5 px-4 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]">
                {report.filteredValidOrders.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/40"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                      {o.code}
                    </td>
                    <td className="py-3 px-4 text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                      {formatFullDateTime(o.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                      {o.staffName ?? 'Chưa gán'}
                    </td>
                    <td className="py-3 px-4 text-[#68554D] dark:text-[#B9ACA1]">
                      <div className="truncate max-w-[160px]">
                        {o.customerName}
                      </div>
                      <div className="text-[11px]">{o.tableLabel}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {o.items.reduce((s, it) => s + it.quantity, 0)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums whitespace-nowrap">
                      {formatVND(o.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
