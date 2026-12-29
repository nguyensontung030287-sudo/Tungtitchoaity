import { FormEvent, useEffect, useState } from 'react';
import { Building2, X } from 'lucide-react';
import { SupplierRecord } from '../../types';

interface SupplierModalProps {
  open: boolean;
  supplier: SupplierRecord | null;
  existingSuppliers: SupplierRecord[];
  onClose: () => void;
  onSave: (supplier: SupplierRecord) => void;
}

function generateNextSupplierCode(existing: SupplierRecord[]): string {
  const nums = existing
    .map((s) => {
      const m = /^NCC-(\d+)$/i.exec(s.code.trim());
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => n > 0);
  const next = (nums.length > 0 ? Math.max(...nums) : existing.length) + 1;
  return `NCC-${String(next).padStart(2, '0')}`;
}

export function SupplierModal({
  open,
  supplier,
  existingSuppliers,
  onClose,
  onSave,
}: SupplierModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (supplier) {
      setCode(supplier.code);
      setName(supplier.name);
      setPhone(supplier.phone);
      setAddress(supplier.address);
      setContactPerson(supplier.contactPerson);
      setNote(supplier.note ?? '');
    } else {
      setCode(generateNextSupplierCode(existingSuppliers));
      setName('');
      setPhone('');
      setAddress('');
      setContactPerson('');
      setNote('');
    }
  }, [open, supplier, existingSuppliers]);

  if (!open) return null;

  const isEditing = Boolean(supplier);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanContact = contactPerson.trim();

    if (!cleanCode) {
      setError('Vui lòng nhập mã nhà cung cấp.');
      return;
    }
    if (!cleanName) {
      setError('Vui lòng nhập tên nhà cung cấp.');
      return;
    }
    const duplicateCode = existingSuppliers.some(
      (s) => s.code.toUpperCase() === cleanCode && s.id !== supplier?.id
    );
    if (duplicateCode) {
      setError(`Mã nhà cung cấp "${cleanCode}" đã tồn tại.`);
      return;
    }

    const nowIso = new Date().toISOString();
    onSave({
      id: supplier?.id ?? `sup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      name: cleanName,
      phone: cleanPhone,
      address: cleanAddress,
      contactPerson: cleanContact,
      note: note.trim() || undefined,
      createdAt: supplier?.createdAt ?? nowIso,
      updatedAt: nowIso,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="supplier-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
              <Building2 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="supplier-modal-title"
                className="text-base font-semibold text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {isEditing ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp mới'}
              </h2>
              <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                Thông tin đối tác cung ứng nguyên liệu quán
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Mã NCC <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="NCC-01"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Tên nhà cung cấp <span className="text-red-600">*</span>
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Xưởng rang Cầu Đất"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Người liên hệ
              </span>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Anh Minh / Chị Lan"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Số điện thoại
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901 234 567"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
              Địa chỉ
            </span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
              className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
              Ghi chú
            </span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lịch giao hàng, điều kiện thanh toán, mặt hàng thế mạnh..."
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
              {isEditing ? 'Lưu thay đổi' : 'Thêm nhà cung cấp'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
