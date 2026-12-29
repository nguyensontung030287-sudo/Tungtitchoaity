import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { MenuProduct, MenuTopping } from '../../types';
import { formatVND } from '../../utils/format';
import { ProductThumbnail } from '../menu/ProductThumbnail';

interface PosItemModalProps {
  product: MenuProduct | null;
  categoryName: string;
  toppings: MenuTopping[];
  onClose: () => void;
  onConfirmAdd: (payload: {
    product: MenuProduct;
    categoryName: string;
    sizeLabel?: 'M' | 'L';
    basePrice: number;
    selectedToppings: MenuTopping[];
    note: string;
    quantity: number;
  }) => void;
}

export function PosItemModal({
  product,
  categoryName,
  toppings,
  onClose,
  onConfirmAdd,
}: PosItemModalProps) {
  const [sizeLabel, setSizeLabel] = useState<'M' | 'L'>('M');
  const [selectedToppingIds, setSelectedToppingIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    setSizeLabel('M');
    setSelectedToppingIds([]);
    setNote('');
    setQuantity(1);
  }, [product]);

  if (!product) return null;

  const availableToppings = toppings.filter(
    (t) =>
      t.isAvailable &&
      (product.toppingIds.length === 0 || product.toppingIds.includes(t.id))
  );

  const selectedToppings = availableToppings.filter((t) =>
    selectedToppingIds.includes(t.id)
  );

  const basePrice = product.hasSizes
    ? sizeLabel === 'L'
      ? product.priceL ?? 0
      : product.priceM ?? 0
    : product.price ?? 0;

  const toppingTotal = selectedToppings.reduce((sum, t) => sum + t.price, 0);
  const unitTotal = basePrice + toppingTotal;
  const lineTotal = unitTotal * quantity;

  const toggleTopping = (id: string) => {
    setSelectedToppingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmAdd({
      product,
      categoryName,
      sizeLabel: product.hasSizes ? sizeLabel : undefined,
      basePrice,
      selectedToppings,
      note: note.trim(),
      quantity,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pos-item-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ProductThumbnail
              src={product.imageUrl}
              name={product.name}
              categoryName={categoryName}
              size="sm"
            />
            <div className="min-w-0">
              <h2
                id="pos-item-modal-title"
                className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate"
              >
                {product.name}
              </h2>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                {categoryName} · <span className="font-mono">{product.code}</span>
              </p>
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

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
        >
          {/* Size M / L */}
          {product.hasSizes && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Chọn kích cỡ
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['M', 'L'] as const).map((sz) => {
                  const active = sizeLabel === sz;
                  const szPrice = sz === 'L' ? product.priceL ?? 0 : product.priceM ?? 0;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSizeLabel(sz)}
                      className={`h-12 px-4 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'border-[#A87952] bg-[#A87952]/12 text-[#3B2924] dark:text-[#F5F0E8]'
                          : 'border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8]/60 dark:hover:bg-[#2D2420]'
                      }`}
                    >
                      <span className="text-sm font-semibold">Size {sz}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {formatVND(szPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Toppings */}
          {availableToppings.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Chọn topping (tùy chọn)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {availableToppings.map((top) => {
                  const checked = selectedToppingIds.includes(top.id);
                  return (
                    <label
                      key={top.id}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#A87952] bg-[#A87952]/10 text-[#3B2924] dark:text-[#F5F0E8]'
                          : 'border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8]/60 dark:hover:bg-[#2D2420]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopping(top.id)}
                          className="accent-[#A87952]"
                        />
                        <span className="font-medium truncate">{top.name}</span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        +{formatVND(top.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Note */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
              Ghi chú pha chế
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Ít đá, 50% đường, không kem..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>

          {/* Quantity & Formula Breakdown */}
          <div className="pt-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Giảm số lượng"
                className="w-9 h-9 rounded-lg bg-white dark:bg-[#3B2924] flex items-center justify-center text-[#3B2924] dark:text-[#F5F0E8] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-9 text-center font-mono font-semibold text-sm tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tăng số lượng"
                className="w-9 h-9 rounded-lg bg-white dark:bg-[#3B2924] flex items-center justify-center text-[#3B2924] dark:text-[#F5F0E8] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] font-mono tabular-nums">
                ({formatVND(basePrice)} + {formatVND(toppingTotal)}) × {quantity}
              </div>
              <div className="text-lg font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                {formatVND(lineTotal)}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Thêm vào giỏ · {formatVND(lineTotal)}
          </button>
        </form>
      </div>
    </div>
  );
}
