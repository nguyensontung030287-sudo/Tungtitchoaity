import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { MenuCategory, MenuProduct, MenuTopping } from '../../types';
import { formatVND } from '../../utils/format';
import { exportMenuProductsCSV } from '../../utils/menuCsv';
import { CategoryManagerPanel } from './CategoryManagerPanel';
import { ProductFormModal } from './ProductFormModal';
import { ProductThumbnail } from './ProductThumbnail';
import { QuickPriceModal } from './QuickPriceModal';
import { ToppingManagerPanel } from './ToppingManagerPanel';

interface MenuPageProps {
  categories: MenuCategory[];
  products: MenuProduct[];
  toppings: MenuTopping[];
  onUpsertProduct: (product: MenuProduct) => void;
  onDeleteProduct: (productId: string) => void;
  onToggleHidden: (productId: string) => void;
  onUpdatePrice: (
    productId: string,
    patch: { price?: number; priceM?: number; priceL?: number }
  ) => void;
  onAddCategory: (category: MenuCategory) => void;
  onUpdateCategory: (
    categoryId: string,
    patch: { name: string; description?: string }
  ) => void;
  onDeleteCategory: (categoryId: string) => void;
  onUpsertTopping: (topping: MenuTopping) => void;
  onToggleToppingAvailable: (toppingId: string) => void;
  onDeleteTopping: (toppingId: string) => void;
}

type ActiveTab = 'products' | 'categories' | 'toppings';
type ViewMode = 'grid' | 'table';
type VisibilityFilter = 'all' | 'visible' | 'hidden';

export function MenuPage({
  categories,
  products,
  toppings,
  onUpsertProduct,
  onDeleteProduct,
  onToggleHidden,
  onUpdatePrice,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUpsertTopping,
  onToggleToppingAvailable,
  onDeleteTopping,
}: MenuPageProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('products');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<MenuProduct | null>(null);
  const [defaultCategoryForNew, setDefaultCategoryForNew] = useState<
    string | undefined
  >(undefined);
  const [quickPriceProduct, setQuickPriceProduct] =
    useState<MenuProduct | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (visibilityFilter === 'visible' && p.isHidden) return false;
      if (visibilityFilter === 'hidden' && !p.isHidden) return false;
      if (!q) return true;
      const catName = categoryMap.get(p.categoryId)?.name?.toLowerCase() ?? '';
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        catName.includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategoryId, visibilityFilter, searchQuery, categoryMap]);

  const hiddenCount = products.filter((p) => p.isHidden).length;
  const activeCount = products.length - hiddenCount;

  const openNewProductModal = (categoryId?: string) => {
    setEditingProduct(null);
    setDefaultCategoryForNew(
      categoryId ?? (selectedCategoryId !== 'all' ? selectedCategoryId : undefined)
    );
    setFormOpen(true);
  };

  const openEditProductModal = (product: MenuProduct) => {
    setEditingProduct(product);
    setDefaultCategoryForNew(undefined);
    setFormOpen(true);
  };

  const handleSaveProduct = (product: MenuProduct) => {
    const exists = products.some((p) => p.id === product.id);
    onUpsertProduct(product);
    flashNotice(
      exists
        ? `Đã cập nhật "${product.name}".`
        : `Đã thêm "${product.name}" vào thực đơn.`
    );
  };

  const handleExportCSV = () => {
    exportMenuProductsCSV(filteredProducts, categories, toppings);
    flashNotice(`Đã xuất ${filteredProducts.length} sản phẩm ra file CSV.`);
  };

  const selectedCategoryObj =
    selectedCategoryId !== 'all' ? categoryMap.get(selectedCategoryId) : undefined;

  const renderPriceText = (product: MenuProduct) => {
    if (product.hasSizes) {
      return (
        <span className="font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
          <span>M {formatVND(product.priceM ?? 0)}</span>
          <span className="text-[#68554D]/60 dark:text-[#B9ACA1]/50 mx-1.5">/</span>
          <span>L {formatVND(product.priceL ?? 0)}</span>
        </span>
      );
    }
    return (
      <span className="font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
        {formatVND(product.price ?? 0)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
            Quản lý thực đơn
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            {products.length} sản phẩm ({activeCount} đang bán · {hiddenCount} đang ẩn) ·{' '}
            {categories.length} danh mục · {toppings.length} topping
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredProducts.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] bg-white dark:bg-[#221B18] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất CSV</span>
          </button>

          <button
            type="button"
            onClick={() => openNewProductModal()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm sản phẩm</span>
          </button>
        </div>
      </div>

      {/* Inline Notification */}
      {notice && (
        <div
          role="status"
          className="rounded-xl bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 border border-[#7B8B68]/30 px-4 py-2.5 text-[13px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Primary Section Tabs */}
      <div
        className="inline-flex items-center p-1 rounded-xl bg-[#EDE6DA] dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26]"
        role="tablist"
        aria-label="Phân mục thực đơn"
      >
        {(
          [
            { id: 'products', label: `Sản phẩm (${products.length})` },
            { id: 'categories', label: `Danh mục (${categories.length})` },
            { id: 'toppings', label: `Topping (${toppings.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              activeTab === tab.id
                ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'categories' ? (
        <CategoryManagerPanel
          categories={categories}
          products={products}
          onAddCategory={(cat) => {
            onAddCategory(cat);
            flashNotice(`Đã thêm danh mục "${cat.name}".`);
          }}
          onUpdateCategory={(id, patch) => {
            onUpdateCategory(id, patch);
            flashNotice(`Đã cập nhật danh mục "${patch.name}".`);
          }}
          onDeleteCategory={(id) => {
            onDeleteCategory(id);
            flashNotice('Đã xóa danh mục.');
          }}
          onOpenAddProduct={(catId) => {
            setActiveTab('products');
            openNewProductModal(catId);
          }}
        />
      ) : activeTab === 'toppings' ? (
        <ToppingManagerPanel
          toppings={toppings}
          onUpsertTopping={(top) => {
            onUpsertTopping(top);
            flashNotice(`Đã lưu topping "${top.name}".`);
          }}
          onToggleAvailable={onToggleToppingAvailable}
          onDeleteTopping={(id) => {
            onDeleteTopping(id);
            flashNotice('Đã xóa topping.');
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Toolbar: Search + Visibility + View Mode */}
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-3.5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên sản phẩm, mã món hoặc danh mục..."
                  aria-label="Tìm kiếm sản phẩm"
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-[13px] text-[#3B2924] dark:text-[#F5F0E8] placeholder:text-[#68554D]/70 dark:placeholder:text-[#B9ACA1]/60 focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Visibility Filter */}
                <div
                  className="inline-flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420]"
                  role="group"
                  aria-label="Lọc trạng thái hiển thị"
                >
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'visible', label: 'Đang bán' },
                      { id: 'hidden', label: 'Đang ẩn' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisibilityFilter(opt.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        visibilityFilter === opt.id
                          ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                          : 'text-[#68554D] dark:text-[#B9ACA1]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Grid / Table Toggle */}
                <div
                  className="inline-flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420]"
                  role="group"
                  aria-label="Chế độ hiển thị"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Hiển thị dạng lưới"
                    className={`w-8 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                        : 'text-[#68554D] dark:text-[#B9ACA1]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    aria-label="Hiển thị dạng bảng"
                    className={`w-8 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                        : 'text-[#68554D] dark:text-[#B9ACA1]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Bar */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-[#E4DBD0]/80 dark:border-[#362B26]"
              role="group"
              aria-label="Lọc theo danh mục"
            >
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                  selectedCategoryId === 'all'
                    ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                    : 'bg-[#F5F0E8] dark:bg-[#2D2420] text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                Tất cả ({products.length})
              </button>
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                        : 'bg-[#F5F0E8] dark:bg-[#2D2420] text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Empty State */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] px-6 py-14 text-center">
              <p className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                {selectedCategoryObj &&
                products.filter((p) => p.categoryId === selectedCategoryObj.id)
                  .length === 0
                  ? `Danh mục "${selectedCategoryObj.name}" hiện chưa có sản phẩm`
                  : 'Không tìm thấy sản phẩm phù hợp'}
              </p>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1.5 max-w-md mx-auto leading-relaxed">
                {selectedCategoryObj?.name === 'LÀM TÍ'
                  ? 'Danh mục này được tạo sẵn để quản trị viên tự bổ sung món mới khi thông tin menu hoàn thiện.'
                  : 'Hãy thử đổi từ khóa tìm kiếm, chọn danh mục khác hoặc thêm sản phẩm mới.'}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openNewProductModal(selectedCategoryObj?.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {selectedCategoryObj
                      ? `Thêm sản phẩm vào ${selectedCategoryObj.name}`
                      : 'Thêm sản phẩm mới'}
                  </span>
                </button>
                {(searchQuery || visibilityFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibilityFilter('all');
                    }}
                    className="px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            /* Card Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const catName =
                  categoryMap.get(product.categoryId)?.name ?? 'Khác';
                const isConfirmingDelete = confirmDeleteId === product.id;

                return (
                  <article
                    key={product.id}
                    className={`rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 flex flex-col gap-3 transition-all ${
                      product.isHidden ? 'opacity-70' : ''
                    }`}
                  >
                    <ProductThumbnail
                      src={product.imageUrl}
                      name={product.name}
                      categoryName={catName}
                      size="md"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                        <span className="truncate font-medium">{catName}</span>
                        <span className="font-mono shrink-0">{product.code}</span>
                      </div>

                      <h3 className="text-[14.5px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] mt-1 leading-snug line-clamp-2">
                        {product.name}
                      </h3>

                      <button
                        type="button"
                        onClick={() => setQuickPriceProduct(product)}
                        title="Nhấn để đổi giá nhanh"
                        className="mt-2 text-[13.5px] font-semibold hover:text-[#A87952] dark:hover:text-[#C49368] text-left cursor-pointer"
                      >
                        {renderPriceText(product)}
                      </button>

                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                        <span
                          className={
                            product.isHidden
                              ? 'text-[#A87952] dark:text-[#C49368] font-medium'
                              : 'text-[#5A6B49] dark:text-[#9CB086] font-medium'
                          }
                        >
                          {product.isHidden ? 'Đang ẩn' : 'Đang bán'}
                        </span>
                        {product.toppingIds.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{product.toppingIds.length} topping</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Card Action Row */}
                    <div className="pt-3 border-t border-[#E4DBD0]/80 dark:border-[#362B26] flex items-center justify-between gap-1">
                      {isConfirmingDelete ? (
                        <div className="w-full flex items-center justify-between gap-2 text-xs">
                          <span className="text-[#B5473C] dark:text-[#E58A80] font-medium">
                            Xóa món này?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(product.id);
                                setConfirmDeleteId(null);
                                flashNotice(`Đã xóa "${product.name}".`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#B5473C] text-white font-medium cursor-pointer"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setQuickPriceProduct(product)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                            title="Đổi giá nhanh"
                          >
                            <Tag className="w-3.5 h-3.5" />
                            <span>Giá</span>
                          </button>

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onToggleHidden(product.id);
                                flashNotice(
                                  product.isHidden
                                    ? `Đã hiện lại "${product.name}".`
                                    : `Đã ẩn "${product.name}".`
                                );
                              }}
                              title={
                                product.isHidden
                                  ? 'Hiển thị lại sản phẩm'
                                  : 'Ẩn sản phẩm'
                              }
                              aria-label={
                                product.isHidden ? 'Hiển thị' : 'Ẩn sản phẩm'
                              }
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                            >
                              {product.isHidden ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProductModal(product)}
                              title="Chỉnh sửa sản phẩm"
                              aria-label={`Sửa ${product.name}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              title="Xóa sản phẩm"
                              aria-label={`Xóa ${product.name}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Dense Table View */
            <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[12px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
                      <th className="py-3 pl-5 pr-3">Sản phẩm</th>
                      <th className="py-3 px-3 whitespace-nowrap">Danh mục</th>
                      <th className="py-3 px-3 whitespace-nowrap">Kiểu size</th>
                      <th className="py-3 px-3 whitespace-nowrap">Giá bán</th>
                      <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                      <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 text-[13px]">
                    {filteredProducts.map((product) => {
                      const catName =
                        categoryMap.get(product.categoryId)?.name ?? 'Khác';
                      const isConfirming = confirmDeleteId === product.id;

                      return (
                        <tr
                          key={product.id}
                          className={`hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50 transition-colors ${
                            product.isHidden ? 'opacity-70' : ''
                          }`}
                        >
                          <td className="py-3 pl-5 pr-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <ProductThumbnail
                                src={product.imageUrl}
                                name={product.name}
                                categoryName={catName}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                                  {product.name}
                                </div>
                                <div className="text-[11px] font-mono text-[#68554D] dark:text-[#B9ACA1]">
                                  {product.code}
                                  {product.toppingIds.length > 0
                                    ? ` · ${product.toppingIds.length} topping`
                                    : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                            {catName}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-xs text-[#68554D] dark:text-[#B9ACA1]">
                            {product.hasSizes ? 'Size M / L' : 'Tiêu chuẩn'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-semibold">
                            <button
                              type="button"
                              onClick={() => setQuickPriceProduct(product)}
                              className="hover:text-[#A87952] dark:hover:text-[#C49368] cursor-pointer text-left"
                              title="Nhấn để đổi giá nhanh"
                            >
                              {renderPriceText(product)}
                            </button>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-xs font-medium">
                            <span
                              className={
                                product.isHidden
                                  ? 'text-[#A87952] dark:text-[#C49368]'
                                  : 'text-[#5A6B49] dark:text-[#9CB086]'
                              }
                            >
                              {product.isHidden ? 'Đang ẩn' : 'Đang bán'}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            {isConfirming ? (
                              <span className="inline-flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProduct(product.id);
                                    setConfirmDeleteId(null);
                                    flashNotice(`Đã xóa "${product.name}".`);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#B5473C] text-white font-medium cursor-pointer"
                                >
                                  Xác nhận
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setQuickPriceProduct(product)}
                                  title="Đổi giá nhanh"
                                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                                >
                                  <Tag className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleHidden(product.id)}
                                  title={
                                    product.isHidden ? 'Hiện sản phẩm' : 'Ẩn sản phẩm'
                                  }
                                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                                >
                                  {product.isHidden ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditProductModal(product)}
                                  title="Chỉnh sửa"
                                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  title="Xóa sản phẩm"
                                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <ProductFormModal
        open={formOpen}
        editingProduct={editingProduct}
        defaultCategoryId={defaultCategoryForNew}
        categories={categories}
        toppings={toppings}
        existingCount={products.length}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveProduct}
      />

      <QuickPriceModal
        product={quickPriceProduct}
        onClose={() => setQuickPriceProduct(null)}
        onSavePrice={(id, patch) => {
          onUpdatePrice(id, patch);
          flashNotice('Đã cập nhật giá bán mới vào LocalStorage.');
        }}
      />
    </div>
  );
}
