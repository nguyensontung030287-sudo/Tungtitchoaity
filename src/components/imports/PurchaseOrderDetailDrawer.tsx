import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Lock,
  Pencil,
  Printer,
  X,
} from 'lucide-react';
import { PurchaseOrderRecord, PurchaseOrderStatus } from '../../types';
import {
  formatDecimal,
  formatFullDateTime,
  formatVND,
} from '../../utils/format';

interface PurchaseOrderDetailDrawerProps {
  purchaseOrder: PurchaseOrderRecord | null;
  onClose: () => void;
  onEdit: (po: PurchaseOrderRecord) => void;
  onConfirm: (poId: string) => void;
  onCancel: (poId: string, reason: string) => void;
  onPrint: (po: PurchaseOrderRecord) => void;
}

const STATUS_META: Record<
  PurchaseOrderStatus,
  { label: string; className: string }
> = {
  draft: {
    label: 'Chờ xác nhận',
    className:
      'text-amber-800 bg-amber-50 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/50 dark:border-amber-800/60',
  },
  confirmed: {
    label: 'Đã nhập kho',
    className:
      'text-[#3D4F2E] bg-[#EEF2E8] border border-[#CAD5BC] dark:text-[#C9D8B8] dark:bg-[#2B3422] dark:border-[#49573A]',
  },
  cancelled: {
    label: 'Đã hủy',
    className:
      'text-red-800 bg-red-50 border border-red-200 dark:text-red-200 dark:bg-red-950/50 dark:border-red-900/60',
  },
};

export function PurchaseOrderDetailDrawer({
  purchaseOrder,
  onClose,
  onEdit,
  onConfirm,
  onCancel,
  onPrint,
}: PurchaseOrderDetailDrawerProps) {
  const [confirmStep, setConfirmStep] = useState(false);
  const [cancelMode, setCancelMode] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    setConfirmStep(false);
    setCancelMode(false);
    setCancelReason('');
    setCancelError('');
  }, [purchaseOrder?.id, purchaseOrder?.status]);

  if (!purchaseOrder) return null;

  const isDraft = purchaseOrder.status === 'draft';
  const isConfirmed = purchaseOrder.status === 'confirmed';
  const isCancelled = purchaseOrder.status === 'cancelled';
  const statusInfo = STATUS_META[purchaseOrder.status];
  const history = [...(purchaseOrder.history ?? [])].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const handleConfirmImport = () => {
    if (!isDraft || purchaseOrder.stockApplied) return;
    onConfirm(purchaseOrder.id);
    setConfirmStep(false);
  };

  const handleSubmitCancel = () => {
    const clean = cancelReason.trim();
    if (!clean) {
      setCancelError('Vui lòng nhập lý do hủy phiếu nhập.');
      return;
    }
    onCancel(purchaseOrder.id, clean);
    setCancelMode(false);
    setCancelReason('');
    setCancelError('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1B1310]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="po-drawer-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#261B18] border-l border-[#E6DDD0] dark:border-[#42322C] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="po-drawer-title"
                className="text-lg font-bold font-mono text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {purchaseOrder.code}
              </h2>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
              Ngày nhập: {formatFullDateTime(purchaseOrder.importDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {isConfirmed && (
            <div className="rounded-xl bg-[#EEF2E8] dark:bg-[#283020] border border-[#CAD5BC] dark:border-[#455437] p-3.5 flex items-start gap-2.5 text-xs text-[#3D4F2E] dark:text-[#C9D8B8]">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Phiếu đã xác nhận và khóa chỉnh sửa
                </p>
                <p className="opacity-90">
                  Tồn kho và giá nhập đã được ghi nhận một lần duy nhất
                  {purchaseOrder.confirmedAt
                    ? ` vào lúc ${formatFullDateTime(purchaseOrder.confirmedAt)}`
                    : ''}
                  {purchaseOrder.confirmedBy
                    ? ` bởi ${purchaseOrder.confirmedBy}`
                    : ''}
                  . Nếu cần điều chỉnh, hãy thực hiện hủy phiếu theo quy trình.
                </p>
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/50 p-3.5 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200">
              <Ban className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">Phiếu nhập đã bị hủy</p>
                <p>
                  Lý do: {purchaseOrder.cancelReason || 'Không ghi nhận lý do'}
                </p>
              </div>
            </div>
          )}

          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] p-4 text-sm">
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Nhà cung cấp
              </p>
              <p className="font-semibold text-[#2E201C] dark:text-[#F5F0E8] mt-0.5">
                {purchaseOrder.supplierName}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Người nhập
              </p>
              <p className="font-medium text-[#2E201C] dark:text-[#F5F0E8] mt-0.5">
                {purchaseOrder.importerName}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Số mặt hàng
              </p>
              <p className="font-medium tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-0.5">
                {purchaseOrder.items.length} nguyên liệu
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Tổng tiền
              </p>
              <p className="font-bold tabular-nums text-[#3B2924] dark:text-[#F5F0E8] mt-0.5">
                {formatVND(purchaseOrder.totalAmount)}
              </p>
            </div>
            {purchaseOrder.note && (
              <div className="col-span-2 pt-2 border-t border-[#E6DDD0] dark:border-[#42322C]">
                <p className="text-[11px] uppercase tracking-wide font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                  Ghi chú
                </p>
                <p className="text-xs text-[#4A3B35] dark:text-[#D9CCC3] mt-0.5">
                  {purchaseOrder.note}
                </p>
              </div>
            )}
          </div>

          {/* Items table */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7D6B62] dark:text-[#B9AAA1]">
              Chi tiết nguyên liệu nhập
            </h3>
            <div className="rounded-xl border border-[#E6DDD0] dark:border-[#42322C] overflow-x-auto">
              <table className="w-full text-xs min-w-[440px]">
                <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
                  <tr>
                    <th className="py-2 px-3 text-left font-semibold">
                      Nguyên liệu
                    </th>
                    <th className="py-2 px-2.5 text-right font-semibold">SL</th>
                    <th className="py-2 px-2.5 text-right font-semibold">
                      Đơn giá
                    </th>
                    <th className="py-2 px-3 text-right font-semibold">
                      Thành tiền
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
                  {purchaseOrder.items.map((item, idx) => (
                    <tr
                      key={`${item.ingredientId}-${idx}`}
                      className="bg-white dark:bg-[#261B18]"
                    >
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                          {item.ingredientName}
                        </p>
                        <p className="text-[11px] font-mono text-[#8B786E] dark:text-[#A99A90]">
                          {item.sku}
                        </p>
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                        {formatDecimal(item.quantity, 2)} {item.unit}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums text-[#5A4942] dark:text-[#D9CCC3]">
                        {formatVND(item.unitCost)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                        {formatVND(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#FAF7F2] dark:bg-[#2E211D] border-t border-[#E6DDD0] dark:border-[#42322C]">
                  <tr>
                    <td
                      colSpan={3}
                      className="py-2.5 px-3 text-right font-semibold text-[#5A4942] dark:text-[#D9CCC3]"
                    >
                      Tổng cộng
                    </td>
                    <td className="py-2.5 px-3 text-right text-sm font-bold tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                      {formatVND(purchaseOrder.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* 2-step inline Confirm panel */}
          {confirmStep && isDraft && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Xác nhận nhập kho phiếu {purchaseOrder.code}?
                  </p>
                  <p>
                    Hệ thống sẽ cộng tồn kho, cập nhật giá nhập mới nhất và ghi
                    nhận lịch sử giao dịch kho. Phiếu sau khi xác nhận sẽ không
                    thể sửa trực tiếp.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmStep(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-white/70 dark:hover:bg-[#332520]"
                >
                  Xem lại
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#7B8B68] text-white hover:bg-[#6B7A5A] transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Xác nhận ngay
                </button>
              </div>
            </div>
          )}

          {/* Cancel panel with mandatory reason */}
          {cancelMode && !isCancelled && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/50 p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-red-800 dark:text-red-200">
                  {isConfirmed
                    ? 'Hủy phiếu đã nhập kho (sẽ ghi nhận hoàn tồn kho)'
                    : 'Hủy phiếu nhập nháp'}
                </p>
                <p className="text-[11px] text-red-700/90 dark:text-red-300/90">
                  {isConfirmed
                    ? 'Hệ thống sẽ tự động tạo bút toán điều chỉnh hoàn lại số lượng tồn đã nhập của phiếu này và lưu vào lịch sử.'
                    : 'Phiếu bị hủy sẽ không còn cộng kho và vẫn lưu lại để tra cứu.'}
                </p>
              </div>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => {
                  setCancelReason(e.target.value);
                  if (cancelError) setCancelError('');
                }}
                placeholder="Nhập lý do hủy phiếu (bắt buộc)..."
                className="w-full px-3 py-2 rounded-lg border border-red-200 dark:border-red-800/70 bg-white dark:bg-[#1E1512] text-xs text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-red-400/40 resize-none"
              />
              {cancelError && (
                <p className="text-[11px] font-medium text-red-700 dark:text-red-300">
                  {cancelError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCancelMode(false);
                    setCancelError('');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-white/70 dark:hover:bg-[#332520]"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleSubmitCancel}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors"
                >
                  Xác nhận hủy phiếu
                </button>
              </div>
            </div>
          )}

          {/* Audit history */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7D6B62] dark:text-[#B9AAA1]">
              Lịch sử xử lý ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[#8B786E] dark:text-[#A99A90]">
                Chưa có nhật ký thay đổi.
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#EFE8DC] dark:border-[#3A2B25] px-3 py-2.5 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                        {entry.detail}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatFullDateTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1]">
                      Thực hiện bởi: {entry.actor}
                    </p>
                    {entry.reason && (
                      <p className="text-[11px] font-medium text-red-700 dark:text-red-300">
                        Lý do: {entry.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#EFE8DC] dark:border-[#3A2B25] bg-[#FAF7F2]/60 dark:bg-[#221815] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPrint(purchaseOrder)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#2E211D] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#3A2B25] transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              In phiếu nhập
            </button>
            {!isCancelled && (
              <button
                type="button"
                onClick={() => {
                  setConfirmStep(false);
                  setCancelMode(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                Hủy phiếu
              </button>
            )}
          </div>

          {isDraft && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(purchaseOrder)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#2E211D] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#3A2B25] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Sửa phiếu
              </button>
              <button
                type="button"
                onClick={() => {
                  setCancelMode(false);
                  setConfirmStep(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#7B8B68] text-white hover:bg-[#6B7A5A] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Xác nhận nhập kho
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
