import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  ClipboardCheck,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  InventoryItem,
  InventoryTransaction,
  MenuCategory,
  MenuProduct,
  ProductRecipe,
} from '../../types';
import {
  formatDecimal,
  formatFullDateTime,
  formatNumber,
  formatVND,
} from '../../utils/format';
import {
  InventoryAdjustModal,
  StockOperationMode,
} from './InventoryAdjustModal';
import { InventoryHistoryTab } from './InventoryHistoryTab';
import { InventoryItemModal } from './InventoryItemModal';
import { RecipeConfigTab } from './RecipeConfigTab';

interface InventoryPageProps {
  inventory: InventoryItem[];
  transactions: InventoryTransaction[];
  categories: MenuCategory[];
  products: MenuProduct[];
  recipes: ProductRecipe[];
  onUpsertItem: (item: InventoryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onAdjustStock: (payload: {
    itemId: string;
    mode: StockOperationMode;
    quantity: number;
    unitCost?: number;
    supplier?: string;
    note: string;
  }) => void;
  onSaveRecipe: (recipe: ProductRecipe) => void;
  onDeleteRecipe: (productId: string) => void;
}

type InventoryTab = 'stock' | 'recipes' | 'history';
type StockFilter = 'all' | 'ok' | 'low' | 'out';

export function InventoryPage({
  inventory,
  transactions,
  categories,
  products,
  recipes,
  onUpsertItem,
  onDeleteItem,
  onAdjustStock,
  onSaveRecipe,
  onDeleteRecipe,
}: InventoryPageProps) {
  const [activeTab, setActiveTab] = useState<InventoryTab>('stock');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustMode, setAdjustMode] = useState<StockOperationMode>('import');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    inventory.forEach((i) => set.add(i.category));
    return Array.from(set);
  }, [inventory]);

  const existingSkus = useMemo(
    () => new Set(inventory.map((i) => i.sku.toUpperCase())),
    [inventory]
  );

  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.stockQty <= i.minThreshold),
    [inventory]
  );

  const outOfStockCount = useMemo(
    () => inventory.filter((i) => i.stockQty <= 0).length,
    [inventory]
  );

  const totalInventoryValue = useMemo(
    () => inventory.reduce((sum, i) => sum + i.stockQty * i.unitCost, 0),
    [inventory]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (stockFilter === 'out' && item.stockQty > 0) return false;
      if (
        stockFilter === 'low' &&
        (item.stockQty <= 0 || item.stockQty > item.minThreshold)
      ) {
        return false;
      }
      if (stockFilter === 'ok' && item.stockQty <= item.minThreshold) {
        return false;
      }
      if (q) {
        const hay = [
          item.sku,
          item.name,
          item.category,
          item.supplier ?? '',
          item.unit,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inventory, search, categoryFilter, stockFilter]);

  const openAdjust = (item: InventoryItem, mode: StockOperationMode) => {
    setAdjustItem(item);
    setAdjustMode(mode);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
            Kho nguyên liệu
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Quản lý tồn kho, kiểm kê, lịch sử nhập xuất và cấu hình định mức trừ kho tự động theo đơn POS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setItemModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm nguyên liệu</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 border border-[#7B8B68]/30 px-4 py-2.5 text-[13px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Tổng mã nguyên liệu
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
            {formatNumber(inventory.length)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Tổng giá trị tồn kho
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
            {formatVND(totalInventoryValue)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveTab('stock');
            setStockFilter((prev) => (prev === 'low' ? 'all' : 'low'));
          }}
          className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 text-left hover:border-[#A87952]/50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Sắp hết / Hết hàng
          </div>
          <div
            className={`mt-1.5 text-2xl font-mono font-semibold tabular-nums ${
              lowStockItems.length > 0
                ? 'text-[#B5473C] dark:text-[#E58A80]'
                : 'text-[#5A6B49] dark:text-[#9CB086]'
            }`}
          >
            {lowStockItems.length}{' '}
            <span className="text-xs font-sans font-normal text-[#68554D] dark:text-[#B9ACA1]">
              ({outOfStockCount} hết hàng)
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('recipes')}
          className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 text-left hover:border-[#A87952]/50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Món đã cấu hình định mức
          </div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
            {recipes.length}{' '}
            <span className="text-xs font-sans font-normal text-[#68554D] dark:text-[#B9ACA1]">
              / {products.length} món
            </span>
          </div>
        </button>
      </section>

      {/* Low-stock Alert Banner */}
      {lowStockItems.length > 0 && activeTab === 'stock' && (
        <div className="rounded-2xl bg-[#B5473C]/8 dark:bg-[#E58A80]/10 border border-[#B5473C]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#3B2924] dark:text-[#F5F0E8]">
            <AlertTriangle className="w-4 h-4 text-[#B5473C] dark:text-[#E58A80] shrink-0 mt-0.5" />
            <div>
              <strong>Cảnh báo sắp hết hàng:</strong>{' '}
              {lowStockItems
                .slice(0, 5)
                .map(
                  (i) =>
                    `${i.name} (${formatDecimal(i.stockQty, 3)} ${i.unit})`
                )
                .join(', ')}
              {lowStockItems.length > 5
                ? ` và ${lowStockItems.length - 5} nguyên liệu khác.`
                : '.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setStockFilter((prev) => (prev === 'low' ? 'all' : 'low'))
            }
            className="text-xs font-medium text-[#B5473C] dark:text-[#E58A80] hover:underline cursor-pointer whitespace-nowrap"
          >
            {stockFilter === 'low' ? 'Xem tất cả' : 'Lọc hàng sắp hết'}
          </button>
        </div>
      )}

      {/* Module Tabs */}
      <div
        className="inline-flex items-center p-1 rounded-xl bg-[#EDE6DA] dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto"
        role="tablist"
        aria-label="Phân mục quản lý kho"
      >
        {(
          [
            { id: 'stock', label: `Tồn kho (${inventory.length})` },
            { id: 'recipes', label: `Định mức nguyên liệu (${recipes.length})` },
            { id: 'history', label: `Lịch sử nhập xuất (${transactions.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                : 'text-[#68554D] dark:text-[#B9ACA1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Stock Table */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã, tên nguyên liệu, nhà cung cấp..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Lọc nhóm nguyên liệu"
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
            >
              <option value="all">Nhóm: Tất cả</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              aria-label="Lọc trạng thái tồn kho"
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
            >
              <option value="all">Trạng thái: Tất cả</option>
              <option value="ok">Đủ hàng</option>
              <option value="low">Sắp hết</option>
              <option value="out">Hết hàng</option>
            </select>
          </div>

          {/* Inventory Table */}
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] bg-[#F5F0E8]/60 dark:bg-[#1E1714] text-[11.5px] font-semibold text-[#68554D] dark:text-[#B9ACA1]">
                    <th className="py-3 px-4 whitespace-nowrap">Mã NL</th>
                    <th className="py-3 px-3 whitespace-nowrap">Tên nguyên liệu</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap">Đơn vị</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Tồn kho</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Tồn tối thiểu</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Giá nhập</th>
                    <th className="py-3 px-3 whitespace-nowrap">Nhà cung cấp</th>
                    <th className="py-3 px-3 whitespace-nowrap">Cập nhật</th>
                    <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] text-[12.5px]">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="py-12 px-4 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]"
                      >
                        Không tìm thấy nguyên liệu phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const isOut = item.stockQty <= 0;
                      const isLow = !isOut && item.stockQty <= item.minThreshold;
                      const confirmDelete = confirmDeleteId === item.id;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-[#F5F0E8]/45 dark:hover:bg-[#2D2420]/45"
                        >
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                            {item.sku}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                              {item.category}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
                            {item.unit}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-[#3B2924] dark:text-[#F5F0E8]">
                            {formatDecimal(item.stockQty, 3)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                            {formatDecimal(item.minThreshold, 3)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                            {formatVND(item.unitCost)}
                          </td>
                          <td className="py-3 px-3 text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                            {item.supplier ?? '—'}
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                            {formatFullDateTime(item.updatedAt)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                isOut
                                  ? 'bg-[#B5473C]/12 border-[#B5473C]/35 text-[#B5473C] dark:text-[#E58A80]'
                                  : isLow
                                  ? 'bg-[#D97706]/10 border-[#D97706]/35 text-[#B45309] dark:text-[#FBBF24]'
                                  : 'bg-[#7B8B68]/12 border-[#7B8B68]/35 text-[#4F613E] dark:text-[#A4B88E]'
                              }`}
                            >
                              {isOut ? 'Hết hàng' : isLow ? 'Sắp hết' : 'Đủ hàng'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {confirmDelete ? (
                              <div className="inline-flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteItem(item.id);
                                    setConfirmDeleteId(null);
                                    flashNotice(`Đã xóa nguyên liệu ${item.name}.`);
                                  }}
                                  className="px-2 py-1 rounded-md bg-[#B5473C] text-white font-medium cursor-pointer"
                                >
                                  Xóa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-md border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => openAdjust(item, 'import')}
                                  title="Nhập kho"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5A6B49] dark:text-[#9CB086] hover:bg-[#7B8B68]/12 cursor-pointer"
                                >
                                  <ArrowDownToLine className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openAdjust(item, 'export')}
                                  title="Xuất kho"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#A87952] dark:text-[#C49368] hover:bg-[#A87952]/12 cursor-pointer"
                                >
                                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openAdjust(item, 'stocktake')}
                                  title="Kiểm kê / Điều chỉnh tồn"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#2563EB]/10 cursor-pointer"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItem(item);
                                    setItemModalOpen(true);
                                  }}
                                  title="Sửa thông tin"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#EDE6DA] dark:hover:bg-[#3A302B] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  title="Xóa nguyên liệu"
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Recipes (Định mức nguyên liệu) */}
      {activeTab === 'recipes' && (
        <RecipeConfigTab
          categories={categories}
          products={products}
          inventory={inventory}
          recipes={recipes}
          onSaveRecipe={onSaveRecipe}
          onDeleteRecipe={onDeleteRecipe}
          onNotify={flashNotice}
        />
      )}

      {/* TAB 3: History (Lịch sử nhập xuất) */}
      {activeTab === 'history' && (
        <InventoryHistoryTab transactions={transactions} />
      )}

      {/* Add / Edit Ingredient Modal */}
      <InventoryItemModal
        open={itemModalOpen}
        editingItem={editingItem}
        existingSkus={existingSkus}
        onClose={() => setItemModalOpen(false)}
        onSave={(item) => {
          onUpsertItem(item);
          flashNotice(
            editingItem
              ? `Đã cập nhật nguyên liệu ${item.name}.`
              : `Đã thêm nguyên liệu ${item.name}.`
          );
        }}
      />

      {/* Import / Export / Stocktake / Adjust Modal */}
      <InventoryAdjustModal
        open={Boolean(adjustItem)}
        item={adjustItem}
        initialMode={adjustMode}
        onClose={() => setAdjustItem(null)}
        onConfirm={(payload) => {
          onAdjustStock(payload);
          flashNotice('Đã cập nhật số lượng tồn kho và ghi nhận lịch sử.');
        }}
      />
    </div>
  );
}
