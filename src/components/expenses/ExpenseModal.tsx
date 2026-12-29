import { FormEvent, useEffect, useState } from 'react';
import { Receipt, X } from 'lucide-react';
import { ExpenseCategory, ExpenseRecord } from '../../types';
import { EXPENSE_CATEGORIES } from '../../utils/finance';

interface ExpenseModalProps {
  open: boolean;
  expense: ExpenseRecord | null;
  existingExpenses: ExpenseRecord[];
  defaultRecorderName: string;
  onClose: () => void;
  onSave: (expense: ExpenseRecord) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function generateNextExpenseCode(existing: ExpenseRecord[]): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `PC-${dd}${mm}-`;
  const maxSeq = existing.reduce((max, exp) => {
    const c = exp.code ?? '';
    if (!c.startsWith(prefix)) return max;
    const n = Number(c.slice(prefix.length));
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function ExpenseModal({
  open,
  expense,
  existingExpenses,
  defaultRecorderName,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const [code, setCode] = useState('');
  const [dateLocal, setDateLocal] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Tiền điện');
  const [amountRaw, setAmountRaw] = useState('');
  const [recordedBy, setRecordedBy] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [isCogsRecorded, setIsCogsRecorded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (expense) {
      setCode(expense.code ?? generateNextExpenseCode(existingExpenses));
      setDateLocal(toDatetimeLocalValue(expense.createdAt));
      setCategory(expense.category);
      setAmountRaw(String(expense.amount));
      setRecordedBy(expense.recordedBy ?? defaultRecorderName);
      setTitle(expense.title);
      setNote(expense.note ?? '');
      setIsCogsRecorded(Boolean(expense.isCogsRecorded));
    } else {
      setCode(generateNextExpenseCode(existingExpenses));
      setDateLocal(toDatetimeLocalValue(new Date().toISOString()));
      setCategory('Chi phí khác');
      setAmountRaw('');
      setRecordedBy(defaultRecorderName);
      setTitle('');
      setNote('');
      setIsCogsRecorded(false);
    }
  }, [open, expense, existingExpenses, defaultRecorderName]);

  if (!open) return null;

  const isEditing = Boolean(expense);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanTitle = title.trim();
    const amount = Math.round(Number(amountRaw) || 0);

    if (!cleanCode) {
      setError('Vui lòng nhập mã phiếu chi.');
      return;
    }
    if (!cleanTitle) {
      setError('Vui lòng nhập nội dung chi phí.');
      return;
    }
    if (amount <= 0) {
      setError('Số tiền chi phải lớn hơn 0.');
      return;
    }

    const createdAtIso = dateLocal
      ? new Date(dateLocal).toISOString()
      : new Date().toISOString();

    onSave({
      id: expense?.id ?? `live-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      title: cleanTitle,
      category,
      amount,
      recordedBy: recordedBy.trim() || defaultRecorderName,
      note: note.trim() || undefined,
      isCogsRecorded: category === 'Nguyên vật liệu' ? isCogsRecorded : false,
      linkedPurchaseOrderCode: expense?.linkedPurchaseOrderCode,
      createdAt: createdAtIso,
      source: expense?.source ?? 'live',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
              <Receipt className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="expense-modal-title"
                className="text-base font-semibold text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {isEditing ? `Sửa phiếu chi ${expense?.code ?? ''}` : 'Thêm phiếu chi mới'}
              </h2>
              <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                Ghi nhận chi phí vận hành để tính lợi nhuận tạm tính chính xác
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Mã phiếu chi <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm font-mono uppercase text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Ngày chi <span className="text-red-600">*</span>
              </span>
              <input
                type="datetime-local"
                value={dateLocal}
                onChange={(e) => setDateLocal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Danh mục <span className="text-red-600">*</span>
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Số tiền (₫) <span className="text-red-600">*</span>
              </span>
              <input
                type="number"
                min="1000"
                step="1000"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                placeholder="Ví dụ: 1500000"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-right tabular-nums text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Nội dung chi <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Thanh toán điện tháng 12"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Người ghi nhận
              </span>
              <input
                type="text"
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                placeholder="Tên nhân viên"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          {category === 'Nguyên vật liệu' && (
            <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isCogsRecorded}
                onChange={(e) => setIsCogsRecorded(e.target.checked)}
                className="mt-0.5 accent-[#A87952] w-4 h-4"
              />
              <div className="text-xs text-amber-900 dark:text-amber-200 space-y-0.5">
                <p className="font-semibold">
                  Đã ghi nhận qua giá vốn (không tính trùng vào lợi nhuận)
                </p>
                <p className="opacity-90">
                  Bật tùy chọn này nếu chi phí nguyên vật liệu đã được tính khi trừ kho theo định mức bán hàng.
                </p>
              </div>
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
              Ghi chú
            </span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Số hóa đơn đỏ, hình thức thanh toán, chứng từ kèm theo..."
              className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952] resize-none"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFE8DC] dark:border-[#3A2B25]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors"
            >
              {isEditing ? 'Lưu thay đổi' : 'Ghi nhận chi phí'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
