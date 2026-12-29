import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  MenuCategory,
  MenuProduct,
  MenuTopping,
  OrderItem,
} from '../../types';
import { formatVND } from '../../utils/format';
import { ProductThumbnail } from '../menu/ProductThumbnail';
import { PosItemModal } from '../pos/PosItemModal';

interface TableOrderAddModalProps {
  open: boolean;
  tableName: string;
  categories: MenuCategory[];
  products: MenuProduct[];
  toppings: MenuTopping[];
  onClose: () => void;
  onAddItem: (item: OrderItem) => void;
}

export function TableOrderAddModal({
  open,
  tableName,
  categories,
  products,
  toppings,
  onClose,
  onAddItem,
}: TableOrderAddModalProps) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [query, setQuery] = useState('');
  const [customizingProduct, setCustomizingProduct] =
    useState<MenuProduct | null>(null);

  const visibleProducts = useMemo(
    () => products.filter((p) => !p.isHidden),
    [products]
  );

  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (catMap.get(p.categoryId) ?? '').toLowerCase().includes(q)
      );
    });
  }, [visibleProducts, selectedCat, query, catMap]);

  if (!open) return null;

  const handleQuickClick = (product: MenuProduct) => {
    const hasToppings = product.toppingIds.some((id) =>
      toppings.some((t) => t.id === id && t.isAvailable)
    );
    if (product.hasSizes || hasToppings) {
      setCustomizingProduct(product);
      return;
    }
    onAddItem({
      productId: product.id,
      productName: product.name,
      category: catMap.get(product.categoryId) ?? 'Khác',
      quantity: 1,
      unitPrice: product.price ?? 0,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tbl-add-item-title"
      >
        <div className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2
                id="tbl-add-item-title"
                className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
              >
                Thêm món vào {tableName}
              </h2>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                Lấy trực tiếp từ thực đơn đang bán · Nhấn món để thêm ngay.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search & Category */}
          <div className="p-4 border-b border-[#E4DBD0] dark:border-[#362B26] space-y-3 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm nhanh món..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  selectedCat === 'all'
                    ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                    : 'bg-[#F5F0E8] dark:bg-[#2D2420] text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                Tất cả
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    selectedCat === cat.id
                      ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                      : 'bg-[#F5F0E8] dark:bg-[#2D2420] text-[#68554D] dark:text-[#B9ACA1]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered.map((prod) => {
              const catName = catMap.get(prod.categoryId) ?? 'Khác';
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => handleQuickClick(prod)}
                  className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] p-2.5 flex items-center gap-2.5 text-left hover:border-[#A87952] hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/50 transition-colors cursor-pointer"
                >
                  <ProductThumbnail
                    src={prod.imageUrl}
                    name={prod.name}
                    categoryName={catName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate">
                      {prod.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#A87952] dark:text-[#C49368] tabular-nums mt-0.5">
                      {prod.hasSizes
                        ? `M ${formatVND(prod.priceM ?? 0)} / L ${formatVND(
                            prod.priceL ?? 0
                          )}`
                        : formatVND(prod.price ?? 0)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <PosItemModal
        product={customizingProduct}
        categoryName={
          customizingProduct
            ? catMap.get(customizingProduct.categoryId) ?? 'Khác'
            : ''
        }
        toppings={toppings}
        onClose={() => setCustomizingProduct(null)}
        onConfirmAdd={(payload) => {
          const toppingSum = payload.selectedToppings.reduce(
            (s, t) => s + t.price,
            0
          );
          onAddItem({
            productId: payload.product.id,
            productName: payload.product.name,
            category: payload.categoryName,
            sizeLabel: payload.sizeLabel,
            toppings: payload.selectedToppings.map((t) => ({
              name: t.name,
              price: t.price,
            })),
            note: payload.note || undefined,
            quantity: payload.quantity,
            unitPrice: payload.basePrice + toppingSum,
          });
        }}
      />
    </>
  );
}
