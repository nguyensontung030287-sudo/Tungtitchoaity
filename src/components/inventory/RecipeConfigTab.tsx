import { useEffect, useMemo, useState } from 'react';
import { Check, Info, Plus, Search, Trash2 } from 'lucide-react';
import {
  InventoryItem,
  MenuCategory,
  MenuProduct,
  ProductRecipe,
  ProductRecipeIngredient,
} from '../../types';
import { formatVND } from '../../utils/format';

interface RecipeConfigTabProps {
  categories: MenuCategory[];
  products: MenuProduct[];
  inventory: InventoryItem[];
  recipes: ProductRecipe[];
  onSaveRecipe: (recipe: ProductRecipe) => void;
  onDeleteRecipe: (productId: string) => void;
  onNotify: (msg: string) => void;
}

export function RecipeConfigTab({
  categories,
  products,
  inventory,
  recipes,
  onSaveRecipe,
  onDeleteRecipe,
  onNotify,
}: RecipeConfigTabProps) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id ?? ''
  );
  const [draftLines, setDraftLines] = useState<ProductRecipeIngredient[]>([]);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const recipeMap = useMemo(
    () => new Map(recipes.map((r) => [r.productId, r])),
    [recipes]
  );

  const invMap = useMemo(
    () => new Map(inventory.map((i) => [i.id, i])),
    [inventory]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
      );
    });
  }, [products, categoryId, search]);

  const selectedProduct =
    products.find((p) => p.id === selectedProductId) ?? null;

  useEffect(() => {
    if (!selectedProductId) {
      setDraftLines([]);
      return;
    }
    const existing = recipeMap.get(selectedProductId);
    setDraftLines(
      existing ? existing.ingredients.map((l) => ({ ...l })) : []
    );
    setConfirmClearOpen(false);
  }, [selectedProductId, recipeMap]);

  const handleAddLine = () => {
    const firstInv = inventory[0];
    if (!firstInv) return;
    setDraftLines((prev) => [
      ...prev,
      {
        ingredientId: firstInv.id,
        qtyPerUnit: 0,
        sizeLabel: 'all',
      },
    ]);
  };

  const handleUpdateLine = (
    idx: number,
    patch: Partial<ProductRecipeIngredient>
  ) => {
    setDraftLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, ...patch } : line))
    );
  };

  const handleRemoveLine = (idx: number) => {
    setDraftLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const estimatedCost = useMemo(() => {
    return draftLines.reduce((sum, line) => {
      const inv = invMap.get(line.ingredientId);
      if (!inv || !Number.isFinite(line.qtyPerUnit) || line.qtyPerUnit <= 0) {
        return sum;
      }
      return sum + inv.unitCost * line.qtyPerUnit;
    }, 0);
  }, [draftLines, invMap]);

  const handleSave = () => {
    if (!selectedProduct) return;
    const cleaned = draftLines.filter(
      (l) => l.ingredientId && Number.isFinite(l.qtyPerUnit) && l.qtyPerUnit > 0
    );
    onSaveRecipe({
      productId: selectedProduct.id,
      ingredients: cleaned,
      updatedAt: new Date().toISOString(),
    });
    onNotify(
      cleaned.length > 0
        ? `Đã lưu định mức cho ${selectedProduct.name} (${cleaned.length} nguyên liệu).`
        : `Đã xóa định mức của ${selectedProduct.name}.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Strict Zero-Guessing Policy Banner */}
      <div className="rounded-xl bg-[#A87952]/10 dark:bg-[#C49368]/12 border border-[#A87952]/30 px-4 py-3 flex items-start gap-2.5 text-xs text-[#3B2924] dark:text-[#F5F0E8]">
        <Info className="w-4 h-4 text-[#A87952] dark:text-[#C49368] shrink-0 mt-0.5" />
        <span>
          <strong>Nguyên tắc minh bạch:</strong> Hệ thống{' '}
          <strong>không tự suy đoán định mức</strong>. Chỉ khi bạn tự nhập và lưu
          định mức cho từng món tại đây, kho mới tự động trừ đúng một lần mỗi khi
          đơn hàng được thanh toán.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
        {/* Left Pane: Product Selector */}
        <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden flex flex-col max-h-[640px]">
          <div className="p-3.5 border-b border-[#E4DBD0] dark:border-[#362B26] space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sản phẩm..."
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Lọc danh mục thực đơn"
              className="w-full h-8 px-2.5 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
            >
              <option value="all">Tất cả danh mục ({products.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E4DBD0]/60 dark:divide-[#362B26]">
            {filteredProducts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Không tìm thấy sản phẩm phù hợp.
              </div>
            ) : (
              filteredProducts.map((prd) => {
                const rcp = recipeMap.get(prd.id);
                const count = rcp?.ingredients.length ?? 0;
                const active = prd.id === selectedProductId;

                return (
                  <button
                    key={prd.id}
                    type="button"
                    onClick={() => setSelectedProductId(prd.id)}
                    className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#A87952]/12 dark:bg-[#A87952]/18'
                        : 'hover:bg-[#F5F0E8]/55 dark:hover:bg-[#2D2420]/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                          {prd.name}
                        </div>
                        <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                          {categoryMap.get(prd.categoryId) ?? 'Khác'}
                          {prd.hasSizes ? ' · Size M/L' : ''}
                        </div>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold shrink-0 whitespace-nowrap ${
                          count > 0
                            ? 'text-[#5A6B49] dark:text-[#9CB086]'
                            : 'text-[#68554D] dark:text-[#B9ACA1]'
                        }`}
                      >
                        {count > 0 ? `${count} NL` : 'Chưa đặt'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Pane: Recipe Editor */}
        <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 flex flex-col gap-4">
          {!selectedProduct ? (
            <div className="py-16 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]">
              Chọn một sản phẩm ở cột bên trái để cấu hình định mức nguyên liệu.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E4DBD0] dark:border-[#362B26]">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                    {selectedProduct.name}
                  </h3>
                  <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                    {categoryMap.get(selectedProduct.categoryId) ?? 'Khác'} ·{' '}
                    {selectedProduct.hasSizes
                      ? `Size M: ${formatVND(selectedProduct.priceM ?? 0)} / Size L: ${formatVND(selectedProduct.priceL ?? 0)}`
                      : `Giá bán: ${formatVND(selectedProduct.price ?? 0)}`}
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                    Giá vốn nguyên liệu ước tính
                  </div>
                  <div className="text-lg font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                    {formatVND(estimatedCost)}
                  </div>
                </div>
              </div>

              {/* Ingredient Rows */}
              <div className="space-y-2.5 flex-1">
                {draftLines.length === 0 ? (
                  <div className="rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420]/60 p-8 text-center space-y-2">
                    <div className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                      Chưa cấu hình định mức cho món này
                    </div>
                    <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                      Ví dụ: 1 ly Cà phê sữa = 25 g Cà phê + 30 ml Sữa đặc + 1 Ly nhựa + 1 Nắp ly + 1 Ống hút.
                    </p>
                  </div>
                ) : (
                  draftLines.map((line, idx) => {
                    const inv = invMap.get(line.ingredientId);
                    const lineCost =
                      inv && line.qtyPerUnit > 0
                        ? inv.unitCost * line.qtyPerUnit
                        : 0;

                    return (
                      <div
                        key={`rcp-line-${idx}`}
                        className={`grid grid-cols-1 gap-2.5 p-3 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] items-center ${
                          selectedProduct.hasSizes
                            ? 'sm:grid-cols-[1.5fr_110px_110px_90px_36px]'
                            : 'sm:grid-cols-[1.6fr_130px_100px_36px]'
                        }`}
                      >
                        <select
                          aria-label="Chọn nguyên liệu"
                          value={line.ingredientId}
                          onChange={(e) =>
                            handleUpdateLine(idx, {
                              ingredientId: e.target.value,
                            })
                          }
                          className="h-9 px-2.5 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                        >
                          {inventory.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name} ({i.unit})
                            </option>
                          ))}
                        </select>

                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.qtyPerUnit || ''}
                            onChange={(e) =>
                              handleUpdateLine(idx, {
                                qtyPerUnit: Number(e.target.value) || 0,
                              })
                            }
                            placeholder="SL"
                            className="w-full h-9 pl-2.5 pr-9 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] text-[#68554D] dark:text-[#B9ACA1]">
                            {inv?.unit ?? ''}
                          </span>
                        </div>

                        {selectedProduct.hasSizes && (
                          <select
                            aria-label="Áp dụng cho size"
                            value={line.sizeLabel ?? 'all'}
                            onChange={(e) =>
                              handleUpdateLine(idx, {
                                sizeLabel: e.target.value as 'all' | 'M' | 'L',
                              })
                            }
                            className="h-9 px-2 rounded-lg bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                          >
                            <option value="all">Mọi size</option>
                            <option value="M">Chỉ Size M</option>
                            <option value="L">Chỉ Size L</option>
                          </select>
                        )}

                        <div className="text-right font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                          {formatVND(lineCost)}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          aria-label="Xóa dòng nguyên liệu"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  disabled={inventory.length === 0}
                  onClick={handleAddLine}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-[#A87952]/60 text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:bg-[#A87952]/8 cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm nguyên liệu vào định mức</span>
                </button>
              </div>

              {/* Footer Save / Clear Controls */}
              <div className="pt-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex flex-wrap items-center justify-between gap-2">
                {recipeMap.has(selectedProduct.id) ? (
                  confirmClearOpen ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#B5473C] dark:text-[#E58A80]">
                        Xóa toàn bộ định mức món này?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRecipe(selectedProduct.id);
                          setDraftLines([]);
                          setConfirmClearOpen(false);
                          onNotify(`Đã xóa định mức của ${selectedProduct.name}.`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#B5473C] text-white font-medium cursor-pointer"
                      >
                        Xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(false)}
                        className="px-2 py-1 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="text-xs font-medium text-[#B5473C] dark:text-[#E58A80] hover:underline cursor-pointer"
                    >
                      Xóa định mức
                    </button>
                  )
                ) : (
                  <div />
                )}

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Lưu định mức</span>
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
