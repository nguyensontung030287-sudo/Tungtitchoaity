import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  CalendarClock,
  Check,
  CreditCard,
  GitMerge,
  Pencil,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { OrderRecord, TableRecord, TableStatus } from '../../types';
import { formatRelativeTime, formatVND } from '../../utils/format';

export const TABLE_STATUS_META: Record<
  TableStatus,
  {
    label: string;
    cardBorder: string;
    accentBg: string;
    textColor: string;
    swatchColor: string;
  }
> = {
  available: {
    label: 'Bàn trống',
    cardBorder: 'border-[#7B8B68]/45 dark:border-[#93A47E]/45',
    accentBg: 'bg-[#7B8B68]/10 dark:bg-[#93A47E]/12',
    textColor: 'text-[#4F613E] dark:text-[#A4B88E]',
    swatchColor: 'bg-[#7B8B68] dark:bg-[#93A47E]',
  },
  occupied: {
    label: 'Đang phục vụ',
    cardBorder: 'border-[#D97706]/50 dark:border-[#F59E0B]/45',
    accentBg: 'bg-[#D97706]/10 dark:bg-[#F59E0B]/12',
    textColor: 'text-[#B45309] dark:text-[#FBBF24]',
    swatchColor: 'bg-[#D97706] dark:bg-[#F59E0B]',
  },
  reserved: {
    label: 'Đặt trước',
    cardBorder: 'border-[#2563EB]/45 dark:border-[#60A5FA]/45',
    accentBg: 'bg-[#2563EB]/10 dark:bg-[#60A5FA]/12',
    textColor: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    swatchColor: 'bg-[#2563EB] dark:bg-[#60A5FA]',
  },
  awaiting_payment: {
    label: 'Chờ thanh toán',
    cardBorder: 'border-[#DC2626]/50 dark:border-[#F87171]/45',
    accentBg: 'bg-[#DC2626]/10 dark:bg-[#F87171]/12',
    textColor: 'text-[#B91C1C] dark:text-[#FCA5A5]',
    swatchColor: 'bg-[#DC2626] dark:bg-[#F87171]',
  },
};

interface TableDetailDrawerProps {
  table: TableRecord | null;
  allTables: TableRecord[];
  activeOrder: OrderRecord | null;
  onClose: () => void;
  onRenameTable: (
    tableId: string,
    patch: {
      name: string;
      area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
      capacity: number;
    }
  ) => void;
  onDeleteTable: (tableId: string) => void;
  onSetStatus: (tableId: string, status: TableStatus) => void;
  onOpenAddItem: () => void;
  onRemoveItem: (itemIndex: number) => void;
  onOpenInPos: (tableId: string) => void;
  onTransferTable: (sourceId: string, targetId: string) => void;
  onMergeTables: (primaryId: string, secondaryId: string) => void;
  onPayTable: () => void;
  onCloseTable: (tableId: string) => void;
  onPrintOrder?: (order: OrderRecord) => void;
}

export function TableDetailDrawer({
  table,
  allTables,
  activeOrder,
  onClose,
  onRenameTable,
  onDeleteTable,
  onSetStatus,
  onOpenAddItem,
  onRemoveItem,
  onOpenInPos,
  onTransferTable,
  onMergeTables,
  onPayTable,
  onCloseTable,
  onPrintOrder,
}: TableDetailDrawerProps) {
  const [editingInfo, setEditingInfo] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [areaInput, setAreaInput] = useState<
    'Tầng trệt' | 'Ban công' | 'Sân vườn'
  >('Tầng trệt');
  const [capacityInput, setCapacityInput] = useState(4);

  const [transferTarget, setTransferTarget] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!table) return;
    setEditingInfo(false);
    setNameInput(table.name);
    setAreaInput(table.area);
    setCapacityInput(table.capacity);
    setTransferTarget('');
    setMergeTarget('');
    setConfirmCloseOpen(false);
    setConfirmDeleteOpen(false);
  }, [table]);

  if (!table) return null;

  const meta = TABLE_STATUS_META[table.status];
  const isBusy =
    table.status === 'occupied' || table.status === 'awaiting_payment';
  const availableTargets = allTables.filter(
    (t) => t.id !== table.id && t.status === 'available'
  );
  const mergeTargets = allTables.filter(
    (t) =>
      t.id !== table.id &&
      (t.status === 'occupied' || t.status === 'awaiting_payment')
  );

  const handleSaveRename = () => {
    if (!nameInput.trim()) return;
    onRenameTable(table.id, {
      name: nameInput.trim(),
      area: areaInput,
      capacity: Math.max(1, capacityInput),
    });
    setEditingInfo(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1B1310]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết ${table.name}`}
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-[440px] h-full bg-white dark:bg-[#221B18] border-l border-[#E4DBD0] dark:border-[#362B26] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 flex-1">
            {editingInfo ? (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={areaInput}
                    onChange={(e) =>
                      setAreaInput(
                        e.target.value as 'Tầng trệt' | 'Ban công' | 'Sân vườn'
                      )
                    }
                    className="h-9 px-2.5 rounded-lg bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                  >
                    <option value="Tầng trệt">Tầng trệt</option>
                    <option value="Ban công">Ban công</option>
                    <option value="Sân vườn">Sân vườn</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={capacityInput}
                    onChange={(e) => setCapacityInput(Number(e.target.value) || 2)}
                    className="h-9 px-2.5 rounded-lg bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveRename}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7B8B68] text-white text-xs font-medium cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Lưu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingInfo(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate">
                    {table.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingInfo(true)}
                    title="Đổi tên bàn"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span>{table.area}</span>
                  <span aria-hidden="true">·</span>
                  <span>{table.capacity} ghế</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${meta.textColor}`}>
                    {meta.label}
                  </span>
                </div>
                {table.occupiedSince && isBusy && (
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                    Mở bàn: {formatRelativeTime(table.occupiedSince)}
                  </div>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Quick Order Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenAddItem}
              className="h-10 px-3 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{activeOrder ? 'Thêm món' : 'Tạo đơn & gọi món'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInPos(table.id)}
              className="h-10 px-3 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] inline-flex items-center justify-center gap-1.5 hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Mở trên POS</span>
            </button>
          </div>

          {/* Active Order Items */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#68554D] dark:text-[#B9ACA1]">
                Các món đã gọi
                {activeOrder ? ` (${activeOrder.code})` : ''}
              </h3>
              {activeOrder && activeOrder.items.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onPrintOrder ? onPrintOrder(activeOrder) : window.print()
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A87952] dark:text-[#C49368] hover:underline cursor-pointer"
                >
                  <Printer className="w-3 h-3" />
                  <span>In hóa đơn</span>
                </button>
              )}
            </div>

            {!activeOrder || activeOrder.items.length === 0 ? (
              <div className="rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420]/60 p-5 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Bàn chưa có món nào. Nhấn <strong>Thêm món</strong> hoặc{' '}
                <strong>Mở trên POS</strong> để bắt đầu gọi món.
              </div>
            ) : (
              <div className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
                {activeOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productName}-${idx}`}
                    className="p-3 flex items-start justify-between gap-2.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                        {item.quantity}x {item.productName}
                        {item.sizeLabel ? ` (${item.sizeLabel})` : ''}
                      </div>
                      {item.toppings && item.toppings.length > 0 && (
                        <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                          + {item.toppings.map((t) => t.name).join(', ')}
                        </div>
                      )}
                      {item.note && (
                        <div className="text-[11px] italic text-[#A87952] dark:text-[#C49368]">
                          Ghi chú: {item.note}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {formatVND(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        title="Xóa món khỏi đơn chưa hoàn tất"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="p-3.5 bg-[#F5F0E8]/45 dark:bg-[#2D2420]/45 flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                    Tổng tạm tính
                  </span>
                  <span className="text-lg font-mono font-bold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                    {formatVND(activeOrder.totalAmount)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Status Controls */}
          <section className="space-y-2.5 pt-2 border-t border-[#E4DBD0] dark:border-[#362B26]">
            <h3 className="text-xs font-semibold text-[#68554D] dark:text-[#B9ACA1]">
              Cập nhật trạng thái bàn
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {table.status === 'available' && (
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'reserved')}
                  className="h-9 px-3 rounded-xl border border-[#2563EB]/40 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] inline-flex items-center justify-center gap-1.5 hover:bg-[#2563EB]/8 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Đặt trước bàn</span>
                </button>
              )}
              {table.status === 'reserved' && (
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'available')}
                  className="h-9 px-3 rounded-xl border border-[#7B8B68]/40 text-xs font-medium text-[#4F613E] dark:text-[#A4B88E] hover:bg-[#7B8B68]/10 cursor-pointer"
                >
                  Hủy đặt trước
                </button>
              )}
              {table.status === 'occupied' && (
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'awaiting_payment')}
                  className="h-9 px-3 rounded-xl border border-[#DC2626]/40 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#DC2626]/8 cursor-pointer"
                >
                  Báo chờ thanh toán
                </button>
              )}
              {table.status === 'awaiting_payment' && (
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'occupied')}
                  className="h-9 px-3 rounded-xl border border-[#D97706]/40 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] hover:bg-[#D97706]/8 cursor-pointer"
                >
                  Quay lại phục vụ
                </button>
              )}
            </div>
          </section>

          {/* Transfer & Merge */}
          {isBusy && (
            <section className="space-y-3 pt-2 border-t border-[#E4DBD0] dark:border-[#362B26]">
              {/* Transfer */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Chuyển sang bàn trống</span>
                </div>
                <div className="flex gap-2">
                  <select
                    value={transferTarget}
                    onChange={(e) => setTransferTarget(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                  >
                    <option value="">Chọn bàn trống...</option>
                    {availableTargets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.area})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!transferTarget}
                    onClick={() => {
                      if (!transferTarget) return;
                      onTransferTable(table.id, transferTarget);
                      setTransferTarget('');
                    }}
                    className="px-3.5 h-9 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer disabled:opacity-40"
                  >
                    Chuyển
                  </button>
                </div>
              </div>

              {/* Merge */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] flex items-center gap-1.5">
                  <GitMerge className="w-3.5 h-3.5" />
                  <span>Gộp thêm bàn khác vào {table.name}</span>
                </div>
                <div className="flex gap-2">
                  <select
                    value={mergeTarget}
                    onChange={(e) => setMergeTarget(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                  >
                    <option value="">Chọn bàn đang phục vụ...</option>
                    {mergeTargets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({TABLE_STATUS_META[t.status].label})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!mergeTarget}
                    onClick={() => {
                      if (!mergeTarget) return;
                      onMergeTables(table.id, mergeTarget);
                      setMergeTarget('');
                    }}
                    className="px-3.5 h-9 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer disabled:opacity-40"
                  >
                    Gộp
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Footer Primary Actions */}
        <div className="p-4 border-t border-[#E4DBD0] dark:border-[#362B26] space-y-2.5 shrink-0 bg-[#F5F0E8]/35 dark:bg-[#1E1714]/60">
          {activeOrder && activeOrder.items.length > 0 && (
            <button
              type="button"
              onClick={onPayTable}
              className="w-full h-11 rounded-xl bg-[#7B8B68] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>Thanh toán bàn · {formatVND(activeOrder.totalAmount)}</span>
            </button>
          )}

          <div className="flex items-center justify-between gap-2">
            {isBusy ? (
              confirmCloseOpen ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#B5473C] dark:text-[#E58A80]">
                    Đóng bàn &amp; hủy đơn chưa thu?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseTable(table.id);
                      setConfirmCloseOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#B5473C] text-white font-medium cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCloseOpen(false)}
                    className="px-2 py-1 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCloseOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                >
                  Đóng bàn
                </button>
              )
            ) : (
              <div />
            )}

            {!isBusy &&
              (confirmDeleteOpen ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#B5473C] dark:text-[#E58A80]">
                    Xóa {table.name}?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTable(table.id);
                      setConfirmDeleteOpen(false);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#B5473C] text-white font-medium cursor-pointer"
                  >
                    Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="px-2 py-1 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa bàn</span>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
