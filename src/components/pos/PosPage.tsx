import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  CartItem,
  CustomerPromotion,
  CustomerRecord,
  InventoryItem,
  MembershipTierConfig,
  MenuCategory,
  MenuPageId,
  MenuProduct,
  MenuTopping,
  OrderRecord,
  OrderType,
  ProductRecipe,
  TableRecord,
} from '../../types';
import {
  calculatePromotionDiscount,
  computeCustomerStats,
  isPromotionEligible,
} from '../../utils/customers';
import { formatVND } from '../../utils/format';
import { generateInvoiceCode } from '../../utils/posRecipes';
import { ProductThumbnail } from '../menu/ProductThumbnail';
import { PosCheckoutModal } from './PosCheckoutModal';
import { PosItemModal } from './PosItemModal';

interface PosPageProps {
  categories: MenuCategory[];
  products: MenuProduct[];
  toppings: MenuTopping[];
  tables: TableRecord[];
  orders: OrderRecord[];
  inventory: InventoryItem[];
  productRecipes: ProductRecipe[];
  customers?: CustomerRecord[];
  membershipTiers?: MembershipTierConfig[];
  promotions?: CustomerPromotion[];
  preselectedTableId?: string | null;
  onClearPreselectedTable?: () => void;
  onSaveOpenTableOrder: (order: OrderRecord) => void;
  onCompleteOrder: (order: OrderRecord) => void;
  onPrintOrder?: (order: OrderRecord) => void;
  onNavigate: (page: MenuPageId) => void;
}

type DiscountMode = 'amount' | 'percent';

function buildCartKey(
  productId: string,
  sizeLabel: 'M' | 'L' | undefined,
  toppings: { id: string }[],
  note: string
): string {
  const topKey = toppings
    .map((t) => t.id)
    .sort()
    .join(',');
  return `${productId}|${sizeLabel ?? 'std'}|${topKey}|${note.trim().toLowerCase()}`;
}

export function PosPage({
  categories,
  products,
  toppings,
  tables,
  orders,
  inventory,
  productRecipes,
  customers = [],
  membershipTiers = [],
  promotions = [],
  preselectedTableId,
  onClearPreselectedTable,
  onSaveOpenTableOrder,
  onCompleteOrder,
  onPrintOrder,
  onNavigate,
}: PosPageProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>(
    preselectedTableId ? 'dine-in' : 'takeaway'
  );
  const [selectedTableId, setSelectedTableId] = useState<string>(
    preselectedTableId ?? ''
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState('Khách lẻ');
  const [selectedPromotionId, setSelectedPromotionId] = useState<string>('');
  const [discountMode, setDiscountMode] = useState<DiscountMode>('amount');
  const [discountRaw, setDiscountRaw] = useState('');
  const [posNotice, setPosNotice] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedTableId) {
      setOrderType('dine-in');
      setSelectedTableId(preselectedTableId);
      onClearPreselectedTable?.();
    }
  }, [preselectedTableId, onClearPreselectedTable]);

  const flashPosNotice = (msg: string) => {
    setPosNotice(msg);
    window.setTimeout(() => {
      setPosNotice((c) => (c === msg ? null : c));
    }, 3000);
  };

  const [customizingProduct, setCustomizingProduct] =
    useState<MenuProduct | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeInvoiceCode, setActiveInvoiceCode] = useState('');

  // Only show visible (non-hidden) products from Menu Management
  const visibleProducts = useMemo(
    () => products.filter((p) => !p.isHidden),
    [products]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  // Build customer name suggestions from existing orders
  const knownCustomers = useMemo(() => {
    const set = new Set<string>(['Khách lẻ']);
    orders.slice(0, 60).forEach((o) => {
      if (o.customerName?.trim()) set.add(o.customerName.trim());
    });
    return Array.from(set).slice(0, 12);
  }, [orders]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      const catName = categoryMap.get(p.categoryId)?.name?.toLowerCase() ?? '';
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });
  }, [visibleProducts, selectedCategoryId, searchQuery, categoryMap]);

  const selectedTable =
    orderType === 'dine-in'
      ? tables.find((t) => t.id === selectedTableId) ?? null
      : null;

  // Cart calculations following exact formulas
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0);
      return sum + (item.basePrice + toppingSum) * item.quantity;
    }, 0);
  }, [cart]);

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerId
        ? customers.find((c) => c.id === selectedCustomerId) ?? null
        : null,
    [customers, selectedCustomerId]
  );

  const selectedCustomerStats = useMemo(
    () =>
      selectedCustomer
        ? computeCustomerStats(selectedCustomer, orders, membershipTiers)
        : null,
    [selectedCustomer, orders, membershipTiers]
  );

  const eligiblePromotions = useMemo(() => {
    if (!selectedCustomerStats) return [];
    return promotions.filter((p) =>
      isPromotionEligible(p, selectedCustomerStats.tier.id, subtotal)
    );
  }, [promotions, selectedCustomerStats, subtotal]);

  const appliedPromotion = useMemo(
    () =>
      selectedPromotionId
        ? eligiblePromotions.find((p) => p.id === selectedPromotionId) ?? null
        : null,
    [selectedPromotionId, eligiblePromotions]
  );

  const discountNumeric = Math.max(0, Number(discountRaw || 0));
  const discountAmount = useMemo(() => {
    if (appliedPromotion) {
      return calculatePromotionDiscount(appliedPromotion, subtotal);
    }
    if (!Number.isFinite(discountNumeric) || discountNumeric <= 0) return 0;
    if (discountMode === 'percent') {
      const pct = Math.min(100, discountNumeric);
      return Math.round((subtotal * pct) / 100);
    }
    return Math.min(subtotal, Math.round(discountNumeric));
  }, [appliedPromotion, discountMode, discountNumeric, subtotal]);

  const totalAmount = Math.max(0, subtotal - discountAmount);
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

  const addItemToCart = (payload: {
    product: MenuProduct;
    categoryName: string;
    sizeLabel?: 'M' | 'L';
    basePrice: number;
    selectedToppings: MenuTopping[];
    note: string;
    quantity: number;
  }) => {
    const key = buildCartKey(
      payload.product.id,
      payload.sizeLabel,
      payload.selectedToppings,
      payload.note
    );

    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === key);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === key
            ? { ...c, quantity: c.quantity + payload.quantity }
            : c
        );
      }
      return [
        ...prev,
        {
          cartKey: key,
          productId: payload.product.id,
          productName: payload.product.name,
          categoryName: payload.categoryName,
          hasSizes: payload.product.hasSizes,
          sizeLabel: payload.sizeLabel,
          basePrice: payload.basePrice,
          toppings: payload.selectedToppings.map((t) => ({
            id: t.id,
            name: t.name,
            price: t.price,
          })),
          note: payload.note,
          quantity: payload.quantity,
        },
      ];
    });
  };

  const handleProductCardClick = (product: MenuProduct) => {
    const catName = categoryMap.get(product.categoryId)?.name ?? 'Khác';
    const hasToppings = product.toppingIds.some((id) =>
      toppings.some((t) => t.id === id && t.isAvailable)
    );
    if (product.hasSizes || hasToppings) {
      setCustomizingProduct(product);
      return;
    }
    addItemToCart({
      product,
      categoryName: catName,
      basePrice: product.price ?? 0,
      selectedToppings: [],
      note: '',
      quantity: 1,
    });
  };

  const updateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    const existingCodes = new Set(orders.map((o) => o.code));
    setActiveInvoiceCode(generateInvoiceCode(existingCodes));
    setCheckoutOpen(true);
  };

  const handleSaveToTable = () => {
    if (cart.length === 0 || orderType !== 'dine-in' || !selectedTable) return;
    const existingCodes = new Set(orders.map((o) => o.code));
    const code = generateInvoiceCode(existingCodes);
    const items = cart.map((item) => {
      const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0);
      return {
        productId: item.productId,
        productName: item.productName,
        category: item.categoryName,
        sizeLabel: item.sizeLabel,
        toppings: item.toppings.map((t) => ({ name: t.name, price: t.price })),
        note: item.note || undefined,
        quantity: item.quantity,
        unitPrice: item.basePrice + toppingSum,
      };
    });

    onSaveOpenTableOrder({
      id: `live-ord-${Date.now()}`,
      code,
      createdAt: new Date().toISOString(),
      orderType: 'dine-in',
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name ?? (customerName.trim() || 'Khách lẻ'),
      customerPhone: selectedCustomer?.phone,
      tableId: selectedTable.id,
      tableLabel: selectedTable.name,
      items,
      subtotalAmount: subtotal,
      discountAmount,
      promotionId: appliedPromotion?.id,
      promotionCode: appliedPromotion?.code,
      totalAmount,
      paymentMethod: 'Tiền mặt',
      status: 'preparing',
      source: 'live',
    });

    setCart([]);
    setDiscountRaw('');
    setSelectedPromotionId('');
    flashPosNotice(`Đã lưu đơn vào ${selectedTable.name} (trạng thái Đang phục vụ).`);
  };

  const handleFinalizeOrder = (order: OrderRecord) => {
    onCompleteOrder(order);
    // Clear cart & discount immediately after successful payment
    setCart([]);
    setDiscountRaw('');
    setSelectedPromotionId('');
    setSelectedCustomerId('');
    setCustomerName('Khách lẻ');
    setSelectedTableId('');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-8.5rem)] lg:min-h-[600px]">
      {/* Column 1: Categories */}
      <aside
        aria-label="Danh mục thực đơn"
        className="lg:w-[196px] xl:w-[212px] shrink-0 rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-3 flex flex-row lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto"
      >
        <div className="hidden lg:block px-2.5 pt-1 pb-2 text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
          Danh mục món
        </div>

        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`px-3 py-2.5 rounded-xl text-left text-[13px] font-medium flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategoryId === 'all'
              ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
              : 'text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420]'
          }`}
        >
          <span className="truncate">Tất cả</span>
          <span className="font-mono text-[11px] opacity-80 tabular-nums">
            {visibleProducts.length}
          </span>
        </button>

        {categories.map((cat) => {
          const count = visibleProducts.filter((p) => p.categoryId === cat.id).length;
          const active = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3 py-2.5 rounded-xl text-left text-[13px] font-medium flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                  : 'text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Column 2: Search + Product Grid */}
      <section
        aria-label="Danh sách món bán hàng"
        className="flex-1 min-w-0 flex flex-col gap-3 lg:overflow-hidden"
      >
        {/* Search Bar */}
        <div className="shrink-0 rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-3 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh tên món hoặc mã sản phẩm..."
              aria-label="Tìm món POS"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] placeholder:text-[#68554D]/70 dark:placeholder:text-[#B9ACA1]/60 focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>
          <span className="hidden sm:inline text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap tabular-nums">
            {filteredProducts.length} món hiển thị
          </span>
        </div>

        {/* Scrollable Products */}
        <div className="flex-1 lg:overflow-y-auto pr-0.5">
          {filteredProducts.length === 0 ? (
            <div className="h-full min-h-[240px] rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                Không có món phù hợp trong danh mục này
              </p>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
                Kiểm tra lại từ khóa tìm kiếm hoặc thêm món trong mục Thực đơn.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="mt-4 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420]"
              >
                Mở Quản lý thực đơn
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 pb-2">
              {filteredProducts.map((product) => {
                const catName =
                  categoryMap.get(product.categoryId)?.name ?? 'Khác';
                const qtyInCart = cart
                  .filter((c) => c.productId === product.id)
                  .reduce((s, c) => s + c.quantity, 0);

                return (
                  <article
                    key={product.id}
                    className={`rounded-2xl bg-white dark:bg-[#221B18] border p-3 flex flex-col gap-2.5 transition-all hover:border-[#A87952]/70 ${
                      qtyInCart > 0
                        ? 'border-[#A87952] dark:border-[#C49368]'
                        : 'border-[#E4DBD0] dark:border-[#362B26]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleProductCardClick(product)}
                      className="text-left flex-1 flex flex-col gap-2.5 cursor-pointer focus-visible:outline-none"
                    >
                      <ProductThumbnail
                        src={product.imageUrl}
                        name={product.name}
                        categoryName={catName}
                        size="md"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] leading-snug line-clamp-2">
                          {product.name}
                        </div>
                        <div className="mt-1 text-xs font-mono font-semibold text-[#A87952] dark:text-[#C49368] tabular-nums">
                          {product.hasSizes
                            ? `M ${formatVND(product.priceM ?? 0)} / L ${formatVND(
                                product.priceL ?? 0
                              )}`
                            : formatVND(product.price ?? 0)}
                        </div>
                      </div>
                    </button>

                    <div className="pt-2 border-t border-[#E4DBD0]/70 dark:border-[#362B26] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setCustomizingProduct(product)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Tùy chọn</span>
                      </button>

                      {qtyInCart > 0 && (
                        <span className="text-[11px] font-mono font-semibold text-[#5A6B49] dark:text-[#9CB086] tabular-nums">
                          Trong giỏ: {qtyInCart}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Column 3: Cart & Checkout Panel */}
      <aside
        aria-label="Giỏ hàng hiện tại"
        className="lg:w-[348px] xl:w-[382px] shrink-0 rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] flex flex-col lg:overflow-hidden"
      >
        {/* Cart Header */}
        <div className="p-4 border-b border-[#E4DBD0] dark:border-[#362B26] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#A87952] dark:text-[#C49368]" />
              <span>Giỏ hàng ({totalQuantity})</span>
            </h2>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs text-[#B5473C] dark:text-[#E58A80] hover:underline cursor-pointer"
              >
                Xóa tất cả
              </button>
            )}
          </div>

          {/* Order Type Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420]">
            {(
              [
                { id: 'takeaway', label: 'Mang đi' },
                { id: 'dine-in', label: 'Tại quán' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrderType(opt.id)}
                className={`h-8 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  orderType === opt.id
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Table & Customer Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
            {orderType === 'dine-in' && (
              <select
                value={selectedTableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
                aria-label="Chọn bàn"
                className="h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                <option value="">Chọn bàn...</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (
                    {t.status === 'available'
                      ? 'Trống'
                      : t.status === 'occupied'
                      ? 'Đang phục vụ'
                      : 'Đã đặt'}
                    )
                  </option>
                ))}
              </select>
            )}

            <div className={orderType === 'dine-in' ? 'space-y-1.5' : 'col-span-full space-y-1.5'}>
              {customers.length > 0 ? (
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedCustomerId(id);
                    setSelectedPromotionId('');
                    if (id) {
                      const found = customers.find((c) => c.id === id);
                      if (found) setCustomerName(found.name);
                    } else {
                      setCustomerName('Khách lẻ');
                    }
                  }}
                  aria-label="Chọn khách hàng thành viên"
                  className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                >
                  <option value="">Khách lẻ (không tích điểm)</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.phone || c.code} ({c.points} đ)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  list="pos-customer-suggestions"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tên khách hàng..."
                  aria-label="Chọn khách hàng"
                  className="w-full h-9 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              )}
              <datalist id="pos-customer-suggestions">
                {knownCustomers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          </div>

          {selectedCustomer && selectedCustomerStats && (
            <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] px-3 py-2 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2 text-[#3B2924] dark:text-[#F5F0E8]">
                <span className="font-semibold truncate">
                  Hạng {selectedCustomerStats.tier.name}
                </span>
                <span className="font-bold tabular-nums text-[#A87952] shrink-0">
                  {selectedCustomer.points} điểm
                </span>
              </div>
              {eligiblePromotions.length > 0 && (
                <select
                  value={selectedPromotionId}
                  onChange={(e) => {
                    setSelectedPromotionId(e.target.value);
                    if (e.target.value) setDiscountRaw('');
                  }}
                  aria-label="Áp dụng ưu đãi thành viên"
                  className="w-full h-7 px-2 rounded-lg bg-white dark:bg-[#1E1512] border border-[#E4DBD0] dark:border-[#42322C] text-[11px] text-[#3B2924] dark:text-[#F5F0E8]"
                >
                  <option value="">Chọn ưu đãi khả dụng ({eligiblePromotions.length})...</option>
                  {eligiblePromotions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Cart Items Scroll Area */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] min-h-[160px]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
              <p className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                Giỏ hàng đang trống
              </p>
              <p className="mt-1">Nhấn vào món bên trái để thêm vào hóa đơn.</p>
            </div>
          ) : (
            cart.map((item) => {
              const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0);
              const unitTotal = item.basePrice + toppingSum;
              const lineTotal = unitTotal * item.quantity;

              return (
                <div key={item.cartKey} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] leading-snug">
                        {item.productName}
                        {item.sizeLabel ? ` (${item.sizeLabel})` : ''}
                      </div>
                      {item.toppings.length > 0 && (
                        <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                          + {item.toppings.map((t) => t.name).join(', ')}
                        </div>
                      )}
                      {item.note && (
                        <div className="text-[11px] italic text-[#A87952] dark:text-[#C49368] mt-0.5">
                          Ghi chú: {item.note}
                        </div>
                      )}
                      <div className="text-[11px] font-mono text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
                        {formatVND(unitTotal)} × {item.quantity}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCartItem(item.cartKey)}
                      aria-label={`Xóa ${item.productName}`}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F5F0E8] dark:bg-[#2D2420]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, -1)}
                        aria-label="Giảm số lượng"
                        className="w-7 h-7 rounded-md bg-white dark:bg-[#3B2924] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, 1)}
                        aria-label="Tăng số lượng"
                        className="w-7 h-7 rounded-md bg-white dark:bg-[#3B2924] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-mono text-[13px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                      {formatVND(lineTotal)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cart Footer: Discount & Totals & Pay Button */}
        <div className="p-4 border-t border-[#E4DBD0] dark:border-[#362B26] space-y-3 shrink-0 bg-[#F5F0E8]/35 dark:bg-[#1E1714]/60">
          {/* Discount Input */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
              Giảm giá
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-[#EDE6DA] dark:bg-[#2D2420] shrink-0">
              <button
                type="button"
                onClick={() => setDiscountMode('amount')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  discountMode === 'amount'
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8]'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                ₫
              </button>
              <button
                type="button"
                onClick={() => setDiscountMode('percent')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  discountMode === 'percent'
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8]'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                %
              </button>
            </div>
            <input
              type="number"
              min={0}
              max={discountMode === 'percent' ? 100 : undefined}
              value={discountRaw}
              onChange={(e) => setDiscountRaw(e.target.value)}
              placeholder={discountMode === 'percent' ? '0 – 100' : '0'}
              aria-label="Nhập giảm giá"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-right font-mono text-xs tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          {/* Summary Lines */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-[#68554D] dark:text-[#B9ACA1]">
              <span>Tạm tính</span>
              <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#68554D] dark:text-[#B9ACA1]">
              <span>Giảm giá</span>
              <span className="font-mono tabular-nums text-[#A87952] dark:text-[#C49368]">
                -{formatVND(discountAmount)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Tổng tiền
              </span>
              <span className="text-xl font-mono font-bold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                {formatVND(totalAmount)}
              </span>
            </div>
          </div>

          {/* Save open notice */}
          {posNotice && (
            <div className="rounded-lg bg-[#7B8B68]/15 px-3 py-2 text-[11px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
              <span>{posNotice}</span>
            </div>
          )}

          {/* Save to Table (when Dine-in & Table selected) */}
          {orderType === 'dine-in' && selectedTable && cart.length > 0 && (
            <button
              type="button"
              onClick={handleSaveToTable}
              className="w-full h-9 rounded-xl border border-[#A87952] text-[#A87952] dark:text-[#C49368] text-xs font-semibold hover:bg-[#A87952]/10 transition-colors cursor-pointer"
            >
              Lưu đơn vào {selectedTable.name}
            </button>
          )}

          {/* Pay CTA */}
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleOpenCheckout}
            className="w-full h-11 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {cart.length === 0
              ? 'Chưa có món để thanh toán'
              : `Thanh toán · ${formatVND(totalAmount)}`}
          </button>
        </div>
      </aside>

      {/* Modals */}
      <PosItemModal
        product={customizingProduct}
        categoryName={
          customizingProduct
            ? categoryMap.get(customizingProduct.categoryId)?.name ?? 'Khác'
            : ''
        }
        toppings={toppings}
        onClose={() => setCustomizingProduct(null)}
        onConfirmAdd={addItemToCart}
      />

      <PosCheckoutModal
        open={checkoutOpen}
        invoiceCode={activeInvoiceCode}
        cart={cart}
        orderType={orderType}
        selectedTable={selectedTable}
        customerId={selectedCustomer?.id}
        customerName={selectedCustomer?.name ?? customerName}
        customerPhone={selectedCustomer?.phone}
        promotionId={appliedPromotion?.id}
        promotionCode={appliedPromotion?.code}
        subtotal={subtotal}
        discountAmount={discountAmount}
        totalAmount={totalAmount}
        inventory={inventory}
        productRecipes={productRecipes}
        onClose={() => setCheckoutOpen(false)}
        onFinalizeOrder={handleFinalizeOrder}
        onPrintOrder={onPrintOrder}
        onGoToDashboard={() => {
          setCheckoutOpen(false);
          onNavigate('dashboard');
        }}
      />
    </div>
  );
}
