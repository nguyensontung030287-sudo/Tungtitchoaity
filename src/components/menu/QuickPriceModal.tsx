import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MenuProduct } from '../../types';

interface QuickPriceModalProps {
  product: MenuProduct | null;
  onClose: () => void;
  onSavePrice: (
    productId: string,
    patch: { price?: number; priceM?: number; priceL?: number }
  ) => void;
}

export function QuickPriceModal({
  product,
  onClose,
  onSavePrice,
}: QuickPriceModalProps) {
  const [price, setPrice] = useState('');
  const [priceM, setPriceM] = useState('');
  const [priceL, setPriceL] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setError(null);
    setPrice(product.price ? String(product.price) : '');
    setPriceM(product.priceM ? String(product.priceM) : '');
    setPriceL(product.priceL ? String(product.priceL) : '');
  }, [product]);

  if (!product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (product.hasSizes) {
      const m = Number(priceM);
      const l = Number(priceL);
      if (!Number.isFinite(m) || m <= 0 || !Number.isFinite(l) || l <= 0) {
        setError('Vui lòng nhập giá hợp lệ (> 0) cho cả Size M và Size L.');
        return;
      }
      onSavePrice(product.id, { priceM: Math.round(m), priceL: Math.round(l) });
    } else {
      const p = Number(price);
      if (!Number.isFinite(p) || p <= 0) {
        setError('Vui lòng nhập giá bán hợp lệ (> 0).');
        return;
      }
      onSavePrice(product.id, { price: Math.round(p) });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-price-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="quick-price-title"
              className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate"
            >
              Đổi giá nhanh
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] truncate mt-0.5">
              {product.name}
            </p>
          </div>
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
            <div className="rounded-lg bg-[#B5473C]/10 border border-[#B5473C]/30 px-3 py-2 text-xs text-[#B5473C] dark:text-[#E58A80]">
              {error}
            </div>
          )}

          {!product.hasSizes ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Giá tiêu chuẩn (VNĐ)
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                autoFocus
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Giá Size M
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  autoFocus
                  value={priceM}
                  onChange={(e) => setPriceM(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Giá Size L
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={priceL}
                  onChange={(e) => setPriceL(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              Cập nhật giá
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
