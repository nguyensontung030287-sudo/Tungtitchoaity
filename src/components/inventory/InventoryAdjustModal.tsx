import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { InventoryItem } from '../../types';
import { formatDecimal } from '../../utils/format';

export type StockOperationMode = 'import' | 'export' | 'stocktake' | 'adjust';

interface InventoryAdjustModalProps {
  open: boolean;
  item: InventoryItem | null;
  initialMode: StockOperationMode;
  onClose: () => void;
  onConfirm: (payload: {
    itemId: string;
    mode: StockOperationMode;
    quantity: number;
    unitCost?: number;
    supplier?: string;
    note: string;
  }) => void;
}

const MODE_META: Record<
  StockOperationMode,
  { title: string; buttonLabel: string; buttonBg: string; hint: string }
> = {
  import: {
    title: 'Nhập kho nguyên liệu',
    buttonLabel: 'Xác nhận nhập kho',
    buttonBg: 'bg-[#7B8B68]',
    hint: 'Cộng thêm số lượng nhập vào tồn kho hiện tại và ghi nhận lịch sử.',
  },
  export: {
    title: 'Xuất kho nguyên liệu',
    buttonLabel: 'Xác nhận xuất kho',
    buttonBg: 'bg-[#A87952]',
    hint: 'Trừ số lượng xuất pha chế, hư hỏng hoặc chuyển nội bộ khỏi tồn kho.',
  },
  stocktake: {
    title: 'Kiểm kê thực tế',
    buttonLabel: 'Lưu kết quả kiểm kê',
    buttonBg: 'bg-[#3B2924] dark:bg-[#A87952]',
    hint: 'Nhập số lượng đếm được thực tế. Hệ thống tự tính chênh lệch và cập nhật tồn kho.',
  },
  adjust: {
    title: 'Điều chỉnh tồn kho',
    buttonLabel: 'Xác nhận điều chỉnh',
    buttonBg: 'bg-[#2563EB]',
    hint: 'Nhập số dương để cộng thêm hoặc số âm để giảm bớt (vd: -50 hoặc +100).',
  },
};

export function InventoryAdjustModal({
  open,
  item,
  initialMode,
  onClose,
  onConfirm,
}: InventoryAdjustModalProps) {
  const [mode, setMode] = useState<StockOperationMode>(initialMode);
  const [qtyInput, setQtyInput] = useState('');
  const [unitCostInput, setUnitCostInput] = useState('');
  const [supplierInput, setSupplierInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !item) return;
    setMode(initialMode);
    setQtyInput(initialMode === 'stocktake' ? String(item.stockQty) : '');
    setUnitCostInput(String(item.unitCost));
    setSupplierInput(item.supplier ?? '');
    setNote('');
    setError(null);
  }, [open, item, initialMode]);

  if (!open || !item) return null;

  const meta = MODE_META[mode];
  const parsedQty = Number(qtyInput);
  let previewNext = item.stockQty;
  let previewDelta = 0;

  if (Number.isFinite(parsedQty)) {
    if (mode === 'import') {
      previewDelta = Math.max(0, parsedQty);
      previewNext = Number((item.stockQty + previewDelta).toFixed(3));
    } else if (mode === 'export') {
      previewNext = Math.max(0, Number((item.stockQty - Math.max(0, parsedQty)).toFixed(3)));
      previewDelta = Number((previewNext - item.stockQty).toFixed(3));
    } else if (mode === 'stocktake') {
      previewNext = Math.max(0, Number(parsedQty.toFixed(3)));
      previewDelta = Number((previewNext - item.stockQty).toFixed(3));
    } else {
      previewNext = Math.max(0, Number((item.stockQty + parsedQty).toFixed(3)));
      previewDelta = Number((previewNext - item.stockQty).toFixed(3));
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyInput.trim() || !Number.isFinite(parsedQty)) {
      setError('Vui lòng nhập số lượng hợp lệ.');
      return;
    }
    if ((mode === 'import' || mode === 'export') && parsedQty <= 0) {
      setError('Số lượng phải lớn hơn 0.');
      return;
    }
    if (mode === 'stocktake' && parsedQty < 0) {
      setError('Số lượng kiểm kê thực tế không thể nhỏ hơn 0.');
      return;
    }
    if (mode === 'adjust' && parsedQty === 0) {
      setError('Vui lòng nhập chênh lệch khác 0 (ví dụ +100 hoặc -50).');
      return;
    }
    if (mode === 'adjust' && note.trim().length < 3) {
      setError('Vui lòng ghi rõ lý do điều chỉnh tồn kho.');
      return;
    }

    onConfirm({
      itemId: item.id,
      mode,
      quantity: parsedQty,
      unitCost: mode === 'import' ? Number(unitCostInput) || undefined : undefined,
      supplier: mode === 'import' ? supplierInput.trim() || undefined : undefined,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inv-adjust-title"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="inv-adjust-title"
              className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate"
            >
              {meta.title}
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 truncate">
              <span className="font-mono">{item.sku}</span> · {item.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Operation Mode Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EDE6DA] dark:bg-[#2D2420]">
            {(
              [
                { id: 'import', label: 'Nhập' },
                { id: 'export', label: 'Xuất' },
                { id: 'stocktake', label: 'Kiểm kê' },
                { id: 'adjust', label: 'Điều chỉnh' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id);
                  setQtyInput(t.id === 'stocktake' ? String(item.stockQty) : '');
                  setError(null);
                }}
                className={`py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                  mode === t.id
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">{meta.hint}</p>

          {error && (
            <div className="rounded-xl bg-[#B5473C]/10 border border-[#B5473C]/30 px-3.5 py-2 text-xs text-[#B5473C] dark:text-[#E58A80]">
              {error}
            </div>
          )}

          {/* Current vs Preview Strip */}
          <div className="rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] p-3 flex items-center justify-between text-xs tabular-nums">
            <div>
              <div className="text-[#68554D] dark:text-[#B9ACA1]">Tồn hiện tại</div>
              <div className="font-mono text-sm font-semibold mt-0.5">
                {formatDecimal(item.stockQty, 3)} {item.unit}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[#68554D] dark:text-[#B9ACA1]">Thay đổi</div>
              <div
                className={`font-mono text-sm font-semibold mt-0.5 ${
                  previewDelta > 0
                    ? 'text-[#5A6B49] dark:text-[#9CB086]'
                    : previewDelta < 0
                    ? 'text-[#B5473C] dark:text-[#E58A80]'
                    : ''
                }`}
              >
                {previewDelta > 0 ? '+' : ''}
                {formatDecimal(previewDelta, 3)} {item.unit}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[#68554D] dark:text-[#B9ACA1]">Tồn sau lưu</div>
              <div className="font-mono text-sm font-semibold mt-0.5">
                {formatDecimal(previewNext, 3)} {item.unit}
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
              {mode === 'stocktake'
                ? `Số lượng thực tế kiểm kê (${item.unit})`
                : mode === 'adjust'
                ? `Số lượng chênh lệch +/- (${item.unit})`
                : `Số lượng ${mode === 'import' ? 'nhập' : 'xuất'} (${item.unit})`}
            </span>
            <input
              type="number"
              step="any"
              autoFocus
              value={qtyInput}
              onChange={(e) => {
                setQtyInput(e.target.value);
                setError(null);
              }}
              placeholder={mode === 'adjust' ? 'Ví dụ: -50 hoặc 100' : '0'}
              className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>

          {mode === 'import' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Giá nhập / {item.unit}
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={unitCostInput}
                  onChange={(e) => setUnitCostInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Nhà cung cấp
                </span>
                <input
                  type="text"
                  value={supplierInput}
                  onChange={(e) => setSupplierInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                />
              </label>
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
              Ghi chú / Lý do {mode === 'adjust' ? '(bắt buộc)' : '(tùy chọn)'}
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError(null);
              }}
              placeholder={
                mode === 'import'
                  ? 'Ví dụ: Nhập theo hóa đơn NCC đợt 2...'
                  : mode === 'stocktake'
                  ? 'Ví dụ: Kiểm kê cuối ca tối...'
                  : mode === 'adjust'
                  ? 'Ví dụ: Hao hụt do rơi vỡ...'
                  : 'Ví dụ: Xuất pha chế ca sáng...'
              }
              className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-90 cursor-pointer ${meta.buttonBg}`}
            >
              {meta.buttonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
