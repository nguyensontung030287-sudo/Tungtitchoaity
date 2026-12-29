import React, { useEffect, useRef, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import { MenuCategory, MenuProduct, MenuTopping } from '../../types';
import { formatVND } from '../../utils/format';
import { ProductThumbnail } from './ProductThumbnail';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: MenuProduct | null;
  defaultCategoryId?: string;
  categories: MenuCategory[];
  toppings: MenuTopping[];
  existingCount: number;
  onClose: () => void;
  onSave: (product: MenuProduct) => void;
}

/**
 * Resize uploaded image to max 480px JPEG so it stores cleanly inside LocalStorage.
 */
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Không thể đọc hình ảnh'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Không thể tải file'));
    reader.readAsDataURL(file);
  });
}

export function ProductFormModal({
  open,
  editingProduct,
  defaultCategoryId,
  categories,
  toppings,
  existingCount,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [hasSizes, setHasSizes] = useState(false);
  const [price, setPrice] = useState('');
  const [priceM, setPriceM] = useState('');
  const [priceL, setPriceL] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isHidden, setIsHidden] = useState(false);
  const [toppingIds, setToppingIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCode(editingProduct.code);
      setCategoryId(editingProduct.categoryId);
      setHasSizes(editingProduct.hasSizes);
      setPrice(editingProduct.price ? String(editingProduct.price) : '');
      setPriceM(editingProduct.priceM ? String(editingProduct.priceM) : '');
      setPriceL(editingProduct.priceL ? String(editingProduct.priceL) : '');
      setImageUrl(editingProduct.imageUrl ?? '');
      setDescription(editingProduct.description ?? '');
      setIsHidden(editingProduct.isHidden);
      setToppingIds(editingProduct.toppingIds ?? []);
    } else {
      const initialCat =
        defaultCategoryId && categories.some((c) => c.id === defaultCategoryId)
          ? defaultCategoryId
          : categories[0]?.id ?? '';
      setName('');
      setCode(`SP-${String(existingCount + 1).padStart(2, '0')}`);
      setCategoryId(initialCat);
      setHasSizes(false);
      setPrice('');
      setPriceM('');
      setPriceL('');
      setImageUrl('');
      setDescription('');
      setIsHidden(false);
      setToppingIds([]);
    }
  }, [open, editingProduct, defaultCategoryId, categories, existingCount]);

  if (!open) return null;

  const selectedCategoryName =
    categories.find((c) => c.id === categoryId)?.name ?? 'DRIP COFFEE';

  const toggleTopping = (id: string) => {
    setToppingIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
      return;
    }
    try {
      setUploading(true);
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
      setError(null);
    } catch {
      setError('Không thể xử lý ảnh. Vui lòng thử ảnh khác.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Vui lòng nhập tên sản phẩm.');
      return;
    }
    if (!categoryId) {
      setError('Vui lòng chọn danh mục.');
      return;
    }

    if (hasSizes) {
      const m = Number(priceM);
      const l = Number(priceL);
      if (!Number.isFinite(m) || m <= 0 || !Number.isFinite(l) || l <= 0) {
        setError('Vui lòng nhập giá hợp lệ (> 0) cho cả Size M và Size L.');
        return;
      }
      onSave({
        id: editingProduct?.id ?? `prd-${Date.now()}`,
        code: code.trim() || `SP-${Date.now().toString().slice(-4)}`,
        name: trimmedName,
        categoryId,
        hasSizes: true,
        priceM: Math.round(m),
        priceL: Math.round(l),
        imageUrl: imageUrl.trim() || undefined,
        description: description.trim() || undefined,
        isHidden,
        toppingIds,
        updatedAt: new Date().toISOString(),
      });
    } else {
      const p = Number(price);
      if (!Number.isFinite(p) || p <= 0) {
        setError('Vui lòng nhập giá bán hợp lệ (> 0).');
        return;
      }
      onSave({
        id: editingProduct?.id ?? `prd-${Date.now()}`,
        code: code.trim() || `SP-${Date.now().toString().slice(-4)}`,
        name: trimmedName,
        categoryId,
        hasSizes: false,
        price: Math.round(p),
        imageUrl: imageUrl.trim() || undefined,
        description: description.trim() || undefined,
        isHidden,
        toppingIds,
        updatedAt: new Date().toISOString(),
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="product-modal-title"
              className="text-[16px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
            >
              {editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
              Thông tin sẽ được lưu trực tiếp vào LocalStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
        >
          {error && (
            <div className="rounded-xl bg-[#B5473C]/10 border border-[#B5473C]/30 px-4 py-2.5 text-xs text-[#B5473C] dark:text-[#E58A80]">
              {error}
            </div>
          )}

          {/* Image Row */}
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <ProductThumbnail
              src={imageUrl}
              name={name || 'Sản phẩm'}
              categoryName={selectedCategoryName}
              size="lg"
            />
            <div className="flex-1 min-w-0 space-y-2.5 w-full">
              <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Hình ảnh sản phẩm (không bắt buộc)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa ảnh</span>
                  </button>
                )}
              </div>
              <input
                type="url"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Hoặc dán đường dẫn hình ảnh (https://...)"
                className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          {/* Core Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block sm:col-span-2 space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Tên sản phẩm *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Cà phê sữa đá Sài Gòn"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Mã món
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Danh mục *
              </span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] block">
                Kiểu định giá / Size
              </span>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] h-10">
                <button
                  type="button"
                  onClick={() => setHasSizes(false)}
                  className={`text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    !hasSizes
                      ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                      : 'text-[#68554D] dark:text-[#B9ACA1]'
                  }`}
                >
                  Giá tiêu chuẩn
                </button>
                <button
                  type="button"
                  onClick={() => setHasSizes(true)}
                  className={`text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    hasSizes
                      ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                      : 'text-[#68554D] dark:text-[#B9ACA1]'
                  }`}
                >
                  Size M / L
                </button>
              </div>
            </div>
          </div>

          {/* Price Inputs */}
          {!hasSizes ? (
            <label className="block space-y-1.5 max-w-xs">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Giá bán (VNĐ) *
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ví dụ: 20000"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Giá Size M (VNĐ) *
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={priceM}
                  onChange={(e) => setPriceM(e.target.value)}
                  placeholder="Ví dụ: 20000"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Giá Size L (VNĐ) *
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={priceL}
                  onChange={(e) => setPriceL(e.target.value)}
                  placeholder="Ví dụ: 25000"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </label>
            </div>
          )}

          {/* Description */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
              Mô tả / Ghi chú pha chế
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú ngắn về hương vị hoặc nguyên liệu..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>

          {/* Topping Selection */}
          {toppings.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] block">
                Topping áp dụng
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {toppings.map((top) => {
                  const checked = toppingIds.includes(top.id);
                  return (
                    <label
                      key={top.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#A87952] bg-[#A87952]/8 text-[#3B2924] dark:text-[#F5F0E8]'
                          : 'border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopping(top.id)}
                          className="accent-[#A87952]"
                        />
                        <span className="truncate font-medium">{top.name}</span>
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

          {/* Visibility Switch */}
          <div className="pt-2 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                Ẩn sản phẩm khỏi thực đơn bán hàng
              </div>
              <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Sản phẩm bị ẩn vẫn được giữ lại để bật lại khi có nguyên liệu.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isHidden}
              onClick={() => setIsHidden((prev) => !prev)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                isHidden ? 'bg-[#A87952]' : 'bg-[#D6C6B8] dark:bg-[#3A302B]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  isHidden ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              {editingProduct ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
