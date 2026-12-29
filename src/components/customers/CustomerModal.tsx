import { FormEvent, useEffect, useState } from 'react';
import { UserRound, X } from 'lucide-react';
import { CustomerRecord } from '../../types';
import { generateNextCustomerCode } from '../../utils/customers';

interface CustomerModalProps {
  open: boolean;
  customer: CustomerRecord | null;
  existingCustomers: CustomerRecord[];
  onClose: () => void;
  onSave: (customer: CustomerRecord) => void;
}

export function CustomerModal({
  open,
  customer,
  existingCustomers,
  onClose,
  onSave,
}: CustomerModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [pointsRaw, setPointsRaw] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (customer) {
      setCode(customer.code);
      setName(customer.name);
      setPhone(customer.phone);
      setBirthDate(customer.birthDate ?? '');
      setPointsRaw(String(customer.points));
      setNote(customer.note ?? '');
    } else {
      setCode(generateNextCustomerCode(existingCustomers));
      setName('');
      setPhone('');
      setBirthDate('');
      setPointsRaw('0');
      setNote('');
    }
  }, [open, customer, existingCustomers]);

  if (!open) return null;

  const isEditing = Boolean(customer);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanCode) {
      setError('Vui lòng nhập mã khách hàng.');
      return;
    }
    if (!cleanName) {
      setError('Vui lòng nhập họ tên khách hàng.');
      return;
    }
    const duplicateCode = existingCustomers.some(
      (c) => c.code.toUpperCase() === cleanCode && c.id !== customer?.id
    );
    if (duplicateCode) {
      setError(`Mã khách hàng "${cleanCode}" đã tồn tại.`);
      return;
    }
    const normalizedPhone = cleanPhone.replace(/\s+/g, '');
    if (
      normalizedPhone &&
      existingCustomers.some(
        (c) =>
          c.id !== customer?.id &&
          c.phone.replace(/\s+/g, '') === normalizedPhone
      )
    ) {
      setError(`Số điện thoại "${cleanPhone}" đã được đăng ký.`);
      return;
    }

    const nowIso = new Date().toISOString();
    const points = isEditing
      ? customer!.points
      : Math.max(0, Math.floor(Number(pointsRaw) || 0));

    onSave({
      id:
        customer?.id ??
        `cus-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      name: cleanName,
      phone: cleanPhone,
      birthDate: birthDate || undefined,
      note: note.trim() || undefined,
      points,
      pointHistory: customer?.pointHistory ?? [],
      createdAt: customer?.createdAt ?? nowIso,
      updatedAt: nowIso,
      source: customer?.source ?? 'live',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
              <UserRound className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="customer-modal-title"
                className="text-base font-semibold text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {isEditing ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới'}
              </h2>
              <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                Lưu thông tin thành viên để tích điểm & áp dụng ưu đãi tại POS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520]"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Mã KH <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm font-mono uppercase text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Họ tên <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Số điện thoại
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901 234 567"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm tabular-nums text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Ngày sinh
              </span>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          {!isEditing && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Điểm tích lũy ban đầu
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={pointsRaw}
                onChange={(e) => setPointsRaw(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm tabular-nums text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
              Ghi chú / sở thích đồ uống
            </span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ít đường, thích ngồi ban công, dị ứng sữa..."
              className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952] resize-none"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFE8DC] dark:border-[#3A2B25]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#F5F0E8] dark:hover:bg-[#332520]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961]"
            >
              {isEditing ? 'Lưu thay đổi' : 'Thêm khách hàng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
