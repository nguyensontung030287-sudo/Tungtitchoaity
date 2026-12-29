import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { InventoryItem } from '../../types';

const INGREDIENT_CATEGORIES = [
  'Cà phê & Trà',
  'Sữa & Kem',
  'Topping & Syrup',
  'Trái cây',
  'Bao bì',
  'Khác',
];

const COMMON_UNITS = ['g', 'kg', 'ml', 'lít', 'cái', 'hộp', 'chai', 'gói', 'lốc'];

interface InventoryItemModalProps {
  open: boolean;
  editingItem: InventoryItem | null;
  existingSkus: Set<string>;
  onClose: () => void;
  onSave: (item: InventoryItem) => void;
}

export function InventoryItemModal({
  open,
  editingItem,
  existingSkus,
  onClose,
  onSave,
}: InventoryItemModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cà phê & Trà');
  const [unit, setUnit] = useState('g');
  const [stockQty, setStockQty] = useState('0');
  const [minThreshold, setMinThreshold] = useState('500');
  const [unitCost, setUnitCost] = useState('0');
  const [supplier, setSupplier] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setSku(editingItem.sku);
      setName(editingItem.name);
      setCategory(editingItem.category);
      setUnit(editingItem.unit);
      setStockQty(String(editingItem.stockQty));
      setMinThreshold(String(editingItem.minThreshold));
      setUnitCost(String(editingItem.unitCost));
      setSupplier(editingItem.supplier ?? '');
    } else {
      setSku(`NL-${String(existingSkus.size + 1).padStart(2, '0')}`);
      setName('');
      setCategory('Cà phê & Trà');
      setUnit('g');
      setStockQty('0');
      setMinThreshold('500');
      setUnitCost('0');
      setSupplier('');
    }
    setError(null);
  }, [open, editingItem, existingSkus.size]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanUnit = unit.trim();

    if (!cleanSku || !cleanName || !cleanUnit) {
      setError('Vui lòng nhập đầy đủ mã, tên và đơn vị tính.');
      return;
    }

    const skuConflict =
      existingSkus.has(cleanSku) && editingItem?.sku.toUpperCase() !== cleanSku;
    if (skuConflict) {
      setError(`Mã nguyên liệu "${cleanSku}" đã tồn tại.`);
      return;
    }

    const nextStock = Number(stockQty);
    const nextMin = Number(minThreshold);
    const nextCost = Number(unitCost);
    if (
      !Number.isFinite(nextStock) ||
      nextStock < 0 ||
      !Number.isFinite(nextMin) ||
      nextMin < 0 ||
      !Number.isFinite(nextCost) ||
      nextCost < 0
    ) {
      setError('Số lượng tồn, tồn tối thiểu và giá nhập phải là số không âm.');
      return;
    }

    onSave({
      id: editingItem?.id ?? `inv-live-${Date.now()}`,
      sku: cleanSku,
      name: cleanName,
      category,
      unit: cleanUnit,
      stockQty: Number(nextStock.toFixed(3)),
      minThreshold: Number(nextMin.toFixed(3)),
      unitCost: Math.round(nextCost),
      supplier: supplier.trim() || undefined,
      updatedAt: new Date().toISOString(),
      source: 'live',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inv-item-modal-title"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between">
          <h2
            id="inv-item-modal-title"
            className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
          >
            {editingItem ? `Sửa nguyên liệu · ${editingItem.name}` : 'Thêm nguyên liệu mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#B5473C]/10 border border-[#B5473C]/30 px-3.5 py-2 text-xs text-[#B5473C] dark:text-[#E58A80]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Mã nguyên liệu
              </span>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Nhóm nguyên liệu
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                {INGREDIENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Tên nguyên liệu
              </span>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Sữa tươi không đường..."
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Đơn vị tính
              </span>
              <input
                type="text"
                list="drip-units-list"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
              <datalist id="drip-units-list">
                {COMMON_UNITS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Giá nhập (VNĐ / {unit || 'đv'})
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Số lượng tồn hiện tại
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Tồn tối thiểu (cảnh báo)
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={minThreshold}
                onChange={(e) => setMinThreshold(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Nhà cung cấp
              </span>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Ví dụ: Xưởng rang Cầu Đất, Dalatmilk..."
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>
          </div>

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
              className="px-5 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              {editingItem ? 'Lưu thay đổi' : 'Thêm nguyên liệu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
