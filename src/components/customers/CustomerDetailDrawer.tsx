import { FormEvent, useState } from 'react';
import {
  Award,
  Cake,
  Coins,
  Pencil,
  Phone,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomerRecord,
  MembershipTierConfig,
  OrderRecord,
} from '../../types';
import { computeCustomerStats } from '../../utils/customers';
import { formatFullDateTime, formatVND } from '../../utils/format';

interface CustomerDetailDrawerProps {
  customer: CustomerRecord | null;
  orders: OrderRecord[];
  tiers: MembershipTierConfig[];
  onClose: () => void;
  onEdit: (customer: CustomerRecord) => void;
  onDelete: (customerId: string) => void;
  onAdjustPoints: (customerId: string, delta: number, reason: string) => void;
}

export function CustomerDetailDrawer({
  customer,
  orders,
  tiers,
  onClose,
  onEdit,
  onDelete,
  onAdjustPoints,
}: CustomerDetailDrawerProps) {
  const [deltaMode, setDeltaMode] = useState<'add' | 'redeem'>('add');
  const [deltaAmountRaw, setDeltaAmountRaw] = useState('10');
  const [reason, setReason] = useState('');
  const [pointError, setPointError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!customer) return null;

  const stats = computeCustomerStats(customer, orders, tiers);
  const progressPct = stats.nextTier
    ? Math.min(
        100,
        Math.round(
          ((stats.totalSpent - stats.tier.minSpend) /
            Math.max(1, stats.nextTier.minSpend - stats.tier.minSpend)) *
            100
        )
      )
    : 100;

  const sortedOrders = [...stats.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault();
    const qty = Math.floor(Number(deltaAmountRaw) || 0);
    if (qty <= 0) {
      setPointError('Vui lòng nhập số điểm lớn hơn 0.');
      return;
    }
    if (deltaMode === 'redeem' && qty > customer.points) {
      setPointError(`Khách hàng chỉ có ${customer.points} điểm để đổi.`);
      return;
    }
    if (!reason.trim()) {
      setPointError('Vui lòng nhập lý do cộng / đổi điểm.');
      return;
    }
    onAdjustPoints(
      customer.id,
      deltaMode === 'add' ? qty : -qty,
      reason.trim()
    );
    setReason('');
    setPointError('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1B1310]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-drawer-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#261B18] border-l border-[#E6DDD0] dark:border-[#42322C] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="customer-drawer-title"
                className="text-lg font-bold text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {customer.name}
              </h2>
              <span className="font-mono text-xs font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                {customer.code}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6F5D54] dark:text-[#C9B9AF]">
              {customer.phone && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Phone className="w-3.5 h-3.5" />
                  {customer.phone}
                </span>
              )}
              {customer.birthDate && (
                <span className="inline-flex items-center gap-1">
                  <Cake className="w-3.5 h-3.5" />
                  {customer.birthDate.split('-').reverse().join('/')}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520]"
            aria-label="Đóng"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] p-3">
              <p className="text-[11px] font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
                Lượt mua
              </p>
              <p className="text-lg font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-0.5">
                {stats.orderCount}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] p-3">
              <p className="text-[11px] font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
                Tổng đã chi
              </p>
              <p className="text-lg font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-0.5">
                {formatVND(stats.totalSpent)}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] p-3">
              <p className="text-[11px] font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
                Điểm tích lũy
              </p>
              <p className="text-lg font-bold tabular-nums text-[#A87952] mt-0.5">
                {customer.points}
              </p>
            </div>
          </div>

          {/* Membership Tier Progress */}
          <div className="rounded-xl border border-[#E6DDD0] dark:border-[#42322C] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#A87952]" />
                <span className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                  Hạng {stats.tier.name}
                </span>
              </div>
              <span className="text-xs text-[#6F5D54] dark:text-[#C9B9AF]">
                {stats.tier.pointsPer10k} điểm / 10.000 ₫ · Giảm {stats.tier.defaultDiscountPercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#EFE8DC] dark:bg-[#3A2B25] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#A87952] transition-all"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
            <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1]">
              {stats.nextTier
                ? `Cần chi tiêu thêm ${formatVND(
                    Math.max(0, stats.nextTier.minSpend - stats.totalSpent)
                  )} để lên hạng ${stats.nextTier.name}.`
                : 'Khách hàng đã đạt hạng thành viên cao nhất.'}
            </p>
            {customer.note && (
              <p className="text-xs pt-2 border-t border-[#EFE8DC] dark:border-[#3A2B25] text-[#5A4942] dark:text-[#D9CCC3]">
                Ghi chú: {customer.note}
              </p>
            )}
          </div>

          {/* Manual Points Form */}
          <form
            onSubmit={handleAdjustSubmit}
            className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                <Coins className="w-3.5 h-3.5 text-[#A87952]" />
                Tích / đổi điểm thủ công
              </span>
              <div className="inline-flex rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] p-0.5 bg-white dark:bg-[#1E1512]">
                <button
                  type="button"
                  onClick={() => setDeltaMode('add')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                    deltaMode === 'add'
                      ? 'bg-[#7B8B68] text-white'
                      : 'text-[#6F5D54] dark:text-[#B9AAA1]'
                  }`}
                >
                  Cộng điểm
                </button>
                <button
                  type="button"
                  onClick={() => setDeltaMode('redeem')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                    deltaMode === 'redeem'
                      ? 'bg-[#3B2924] text-white dark:bg-[#A87952] dark:text-[#1E1512]'
                      : 'text-[#6F5D54] dark:text-[#B9AAA1]'
                  }`}
                >
                  Đổi điểm
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                step="1"
                value={deltaAmountRaw}
                onChange={(e) => setDeltaAmountRaw(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm tabular-nums text-[#2E201C] dark:text-[#F5F0E8]"
                placeholder="Số điểm"
              />
              <input
                type="text"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (pointError) setPointError('');
                }}
                placeholder="Lý do (VD: Đổi voucher ly M)"
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-xs text-[#2E201C] dark:text-[#F5F0E8]"
              />
            </div>
            {pointError && (
              <p className="text-[11px] font-medium text-red-700 dark:text-red-300">
                {pointError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512]"
              >
                {deltaMode === 'add' ? 'Cộng điểm' : 'Xác nhận đổi điểm'}
              </button>
            </div>
          </form>

          {/* Purchase History */}
          <div className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#7D6B62] dark:text-[#B9AAA1]">
              <ShoppingBag className="w-3.5 h-3.5" />
              Lịch sử mua hàng ({sortedOrders.length})
            </h3>
            {sortedOrders.length === 0 ? (
              <p className="text-xs text-[#8B786E] dark:text-[#A99A90]">
                Khách hàng chưa có đơn hàng nào được liên kết.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {sortedOrders.slice(0, 20).map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-lg border border-[#EFE8DC] dark:border-[#3A2B25] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                        <span className="font-mono">{ord.code}</span> · {ord.tableLabel}
                      </p>
                      <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1]">
                        {formatFullDateTime(ord.createdAt)} · {ord.items.length} món
                        {ord.pointsEarned ? ` · +${ord.pointsEarned} điểm` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                        {formatVND(ord.totalAmount)}
                      </p>
                      <p className="text-[10px] text-[#7D6B62] dark:text-[#B9AAA1]">
                        {ord.status === 'completed'
                          ? 'Hoàn tất'
                          : ord.status === 'preparing'
                          ? 'Đang phục vụ'
                          : ord.status === 'refunded'
                          ? 'Hoàn tiền'
                          : 'Đã hủy'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Points History */}
          {(customer.pointHistory?.length ?? 0) > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7D6B62] dark:text-[#B9AAA1]">
                Nhật ký điểm tích lũy
              </h3>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {customer.pointHistory!.slice(0, 15).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#2E211D]"
                  >
                    <div>
                      <p className="text-[#2E201C] dark:text-[#F5F0E8] font-medium">
                        {entry.reason}
                      </p>
                      <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1]">
                        {formatFullDateTime(entry.createdAt)} · {entry.actor}
                      </p>
                    </div>
                    <span
                      className={`font-bold tabular-nums ${
                        entry.delta >= 0
                          ? 'text-[#4E613B] dark:text-[#B6C8A3]'
                          : 'text-red-700 dark:text-red-300'
                      }`}
                    >
                      {entry.delta >= 0 ? '+' : ''}
                      {entry.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#EFE8DC] dark:border-[#3A2B25] bg-[#FAF7F2]/60 dark:bg-[#221815] flex items-center justify-between gap-2">
          {confirmDelete ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-red-700 dark:text-red-300 font-medium">
                Xác nhận xóa khách hàng này?
              </span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 rounded text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#EFE8DC]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(customer.id);
                  setConfirmDelete(false);
                  onClose();
                }}
                className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold hover:bg-red-700"
              >
                Xóa
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa khách hàng
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512]"
          >
            <Pencil className="w-3.5 h-3.5" />
            Sửa thông tin
          </button>
        </div>
      </div>
    </div>
  );
}
