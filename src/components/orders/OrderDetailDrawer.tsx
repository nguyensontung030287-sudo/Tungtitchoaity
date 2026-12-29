import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  History,
  Lock,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { OrderAuditEntry, OrderRecord, OrderStatus } from '../../types';
import { formatFullDateTime, formatVND } from '../../utils/format';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; textColor: string; bgColor: string; borderColor: string }
> = {
  completed: {
    label: 'Hoàn tất',
    textColor: 'text-[#4F613E] dark:text-[#A4B88E]',
    bgColor: 'bg-[#7B8B68]/12 dark:bg-[#93A47E]/15',
    borderColor: 'border-[#7B8B68]/35',
  },
  preparing: {
    label: 'Đang phục vụ',
    textColor: 'text-[#B45309] dark:text-[#FBBF24]',
    bgColor: 'bg-[#D97706]/10 dark:bg-[#F59E0B]/12',
    borderColor: 'border-[#D97706]/35',
  },
  cancelled: {
    label: 'Đã hủy',
    textColor: 'text-[#B5473C] dark:text-[#E58A80]',
    bgColor: 'bg-[#B5473C]/10 dark:bg-[#E58A80]/12',
    borderColor: 'border-[#B5473C]/35',
  },
  refunded: {
    label: 'Đã hoàn tiền',
    textColor: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    bgColor: 'bg-[#2563EB]/10 dark:bg-[#60A5FA]/12',
    borderColor: 'border-[#2563EB]/35',
  },
};

const AUDIT_ACTION_LABEL: Record<OrderAuditEntry['action'], string> = {
  created: 'Khởi tạo đơn',
  updated: 'Cập nhật món',
  paid: 'Thanh toán hoàn tất',
  cancelled: 'Hủy đơn hàng',
  refunded: 'Hoàn tiền giao dịch',
};

interface OrderDetailDrawerProps {
  order: OrderRecord | null;
  onClose: () => void;
  onPrintInvoice: (order: OrderRecord) => void;
  onCancelOrder: (orderId: string, reason: string) => void;
  onRefundOrder: (orderId: string, reason: string) => void;
}

export function OrderDetailDrawer({
  order,
  onClose,
  onPrintInvoice,
  onCancelOrder,
  onRefundOrder,
}: OrderDetailDrawerProps) {
  const [actionMode, setActionMode] = useState<'none' | 'cancel' | 'refund'>('none');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setActionMode('none');
    setReason('');
    setFormError(null);
  }, [order?.id]);

  if (!order) return null;

  const statusMeta = ORDER_STATUS_META[order.status];
  const subtotal =
    order.subtotalAmount ??
    order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discount = order.discountAmount ?? 0;
  const cashReceived = order.cashReceived ?? order.totalAmount;
  const changeAmount =
    order.changeAmount ??
    (order.paymentMethod === 'Tiền mặt'
      ? Math.max(0, cashReceived - order.totalAmount)
      : 0);
  const historyList = order.history ?? [];

  const handleSubmitAction = () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setFormError('Vui lòng nhập lý do tối thiểu 3 ký tự để lưu lịch sử giao dịch.');
      return;
    }
    if (actionMode === 'cancel') {
      onCancelOrder(order.id, trimmed);
    } else if (actionMode === 'refund') {
      onRefundOrder(order.id, trimmed);
    }
    setActionMode('none');
    setReason('');
    setFormError(null);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1B1310]/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết đơn ${order.code}`}
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-[500px] h-full bg-white dark:bg-[#221B18] border-l border-[#E4DBD0] dark:border-[#362B26] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                {order.code}
              </h2>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.bgColor} ${statusMeta.textColor} ${statusMeta.borderColor}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
              {formatFullDateTime(order.createdAt)} ·{' '}
              {order.source === 'live' ? 'Giao dịch thật' : 'Dữ liệu mẫu'}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Immutable Transaction Lock Notice */}
          {order.status === 'completed' && (
            <div className="rounded-xl bg-[#F5F0E8]/75 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] p-3 flex items-start gap-2.5 text-xs text-[#68554D] dark:text-[#B9ACA1]">
              <Lock className="w-4 h-4 text-[#A87952] dark:text-[#C49368] shrink-0 mt-0.5" />
              <span>
                Giao dịch đã hoàn tất được khóa chỉnh sửa để đảm bảo tính minh bạch.
                Nếu cần hoàn tiền hoặc hủy, bắt buộc nhập lý do để ghi nhận vào lịch sử.
              </span>
            </div>
          )}

          {/* Metadata Summary */}
          <section className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px] py-3 border-y border-[#E4DBD0] dark:border-[#362B26]">
            <div>
              <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                Nhân viên
              </div>
              <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                {order.staffName ?? 'Không rõ'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                Khách hàng
              </div>
              <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                {order.customerName}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                Bàn / Hình thức
              </div>
              <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                {order.tableLabel}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                Thanh toán
              </div>
              <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                {order.paymentMethod}
              </div>
            </div>
            <div className="col-span-2 pt-1.5 border-t border-[#E4DBD0]/60 dark:border-[#362B26]/60 text-xs text-[#68554D] dark:text-[#B9ACA1]">
              Kho nguyên liệu:{' '}
              {order.inventoryDeducted ? (
                <span className="font-medium text-[#5A6B49] dark:text-[#9CB086]">
                  Đã trừ kho một lần theo định mức
                  {order.inventoryDeductedAt
                    ? ` (${formatFullDateTime(order.inventoryDeductedAt)})`
                    : ''}
                </span>
              ) : (
                <span>Chưa trừ kho (chưa cấu hình định mức khi thanh toán)</span>
              )}
            </div>
          </section>

          {/* Ordered Items Table */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-[#68554D] dark:text-[#B9ACA1]">
              Chi tiết món ({order.items.reduce((s, i) => s + i.quantity, 0)} món)
            </h3>
            <div className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productName}-${idx}`}
                  className="p-3 flex items-start justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                      <span className="font-mono text-[#68554D] dark:text-[#B9ACA1] mr-1.5">
                        {idx + 1}.
                      </span>
                      {item.productName}
                      {item.sizeLabel ? ` (${item.sizeLabel})` : ''}
                    </div>
                    {item.toppings && item.toppings.length > 0 && (
                      <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5 pl-4">
                        + {item.toppings.map((t) => t.name).join(', ')}
                      </div>
                    )}
                    {item.note && (
                      <div className="text-[11px] italic text-[#A87952] dark:text-[#C49368] mt-0.5 pl-4">
                        Ghi chú: {item.note}
                      </div>
                    )}
                    <div className="text-[11px] font-mono tabular-nums text-[#68554D] dark:text-[#B9ACA1] mt-0.5 pl-4">
                      {item.quantity} × {formatVND(item.unitPrice)}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-semibold tabular-nums shrink-0 text-[#3B2924] dark:text-[#F5F0E8]">
                    {formatVND(item.unitPrice * item.quantity)}
                  </div>
                </div>
              ))}

              {/* Totals */}
              <div className="p-3.5 bg-[#F5F0E8]/45 dark:bg-[#2D2420]/45 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">
                    Tổng tiền hàng
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatVND(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">
                    Giảm giá
                  </span>
                  <span className="font-mono tabular-nums">
                    {discount > 0 ? `-${formatVND(discount)}` : formatVND(0)}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-[#E4DBD0] dark:border-[#362B26] flex justify-between text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  <span>Tổng thanh toán</span>
                  <span className="font-mono tabular-nums">
                    {formatVND(order.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between pt-0.5">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">
                    Khách đưa
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatVND(cashReceived)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">
                    Tiền thừa
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatVND(changeAmount)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Refund / Cancel Inline Form (Mandatory Reason) */}
          {actionMode !== 'none' && (
            <section className="rounded-xl border border-[#B5473C]/35 bg-[#B5473C]/6 dark:bg-[#E58A80]/8 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                {actionMode === 'refund'
                  ? 'Xác nhận hoàn tiền giao dịch'
                  : 'Xác nhận hủy đơn hàng'}
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Lý do bắt buộc (sẽ lưu vĩnh viễn vào lịch sử giao dịch)
                </span>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={
                    actionMode === 'refund'
                      ? 'Ví dụ: Pha sai món theo yêu cầu khách, hoàn 100%...'
                      : 'Ví dụ: Khách đổi ý hủy trước khi pha chế...'
                  }
                  className="w-full p-2.5 rounded-lg bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#B5473C]"
                />
              </label>
              {formError && (
                <div className="text-[11px] text-[#B5473C] dark:text-[#E58A80]">
                  {formError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionMode('none');
                    setReason('');
                    setFormError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleSubmitAction}
                  className="px-3.5 py-1.5 rounded-lg bg-[#B5473C] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  {actionMode === 'refund' ? 'Xác nhận hoàn tiền' : 'Xác nhận hủy đơn'}
                </button>
              </div>
            </section>
          )}

          {/* Audit History Timeline */}
          <section className="space-y-2.5 pt-2 border-t border-[#E4DBD0] dark:border-[#362B26]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#68554D] dark:text-[#B9ACA1]">
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử giao dịch ({historyList.length})</span>
            </div>

            {historyList.length === 0 ? (
              <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Chưa có bản ghi lịch sử nào.
              </div>
            ) : (
              <ol className="space-y-2.5">
                {[...historyList].reverse().map((entry) => {
                  const Icon =
                    entry.action === 'paid'
                      ? CheckCircle2
                      : entry.action === 'cancelled'
                      ? Ban
                      : entry.action === 'refunded'
                      ? RotateCcw
                      : Clock;
                  const iconColor =
                    entry.action === 'paid'
                      ? 'text-[#5A6B49] dark:text-[#9CB086]'
                      : entry.action === 'cancelled'
                      ? 'text-[#B5473C] dark:text-[#E58A80]'
                      : entry.action === 'refunded'
                      ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#A87952] dark:text-[#C49368]';

                  return (
                    <li
                      key={entry.id}
                      className="flex items-start gap-2.5 text-xs"
                    >
                      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                            {AUDIT_ACTION_LABEL[entry.action]}
                          </span>
                          <span className="font-mono text-[10.5px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                            {formatFullDateTime(entry.timestamp)}
                          </span>
                        </div>
                        <div className="text-[#68554D] dark:text-[#B9ACA1]">
                          {entry.detail} · Thực hiện: {entry.actor}
                        </div>
                        {entry.reason && (
                          <div className="text-[11px] font-medium text-[#B5473C] dark:text-[#E58A80]">
                            Lý do: {entry.reason}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#E4DBD0] dark:border-[#362B26] bg-[#F5F0E8]/35 dark:bg-[#1E1714]/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {order.status === 'preparing' && (
              <button
                type="button"
                onClick={() => {
                  setActionMode('cancel');
                  setFormError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#B5473C]/40 text-xs font-medium text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/8 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Hủy đơn</span>
              </button>
            )}
            {order.status === 'completed' && (
              <button
                type="button"
                onClick={() => {
                  setActionMode('refund');
                  setFormError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#2563EB]/40 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#2563EB]/8 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tiền</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onPrintInvoice(order)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In hóa đơn (80mm / A5)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
