import {
  createInitialMenuCategories,
  createInitialMenuProducts,
  createInitialMenuToppings,
} from '../data/menuSeed';
import {
  DEFAULT_SETTINGS,
  DEFAULT_USER,
  createInitialAccounts,
  createInitialMembershipTiers,
  createInitialPromotions,
  createInitialSuppliers,
  createSampleActivities,
  createSampleCustomers,
  createSampleExpenses,
  createSampleInventory,
  createSampleInventoryTransactions,
  createSampleNotifications,
  createSampleOrders,
  createSamplePurchaseOrders,
  createSampleStaff,
  createSampleTables,
  resolveProductCategory,
} from '../data/seedData';
import {
  ActivityLog,
  AppDataState,
  CustomerPromotion,
  CustomerRecord,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MembershipTierConfig,
  MenuCategory,
  MenuProduct,
  MenuTopping,
  NotificationItem,
  OrderRecord,
  ProductRecipe,
  PurchaseOrderRecord,
  StaffMember,
  StoreSettings,
  SupplierRecord,
  TableRecord,
  UserAccount,
  UserProfile,
} from '../types';
import { normalizeExpenseCategory } from '../utils/finance';

export const STORAGE_KEYS = {
  orders: 'drip_coffee_v1_orders',
  expenses: 'drip_coffee_v1_expenses',
  tables: 'drip_coffee_v1_tables',
  inventory: 'drip_coffee_v1_inventory',
  inventoryTransactions: 'drip_coffee_v1_inventory_tx',
  staff: 'drip_coffee_v1_staff',
  accounts: 'drip_coffee_v1_accounts',
  activities: 'drip_coffee_v1_activities',
  notifications: 'drip_coffee_v1_notifications',
  menuCategories: 'drip_coffee_v1_menu_categories',
  menuProducts: 'drip_coffee_v1_menu_products',
  menuToppings: 'drip_coffee_v1_menu_toppings',
  productRecipes: 'drip_coffee_v1_product_recipes',
  suppliers: 'drip_coffee_v1_suppliers',
  purchaseOrders: 'drip_coffee_v1_purchase_orders',
  customers: 'drip_coffee_v1_customers',
  membershipTiers: 'drip_coffee_v1_membership_tiers',
  promotions: 'drip_coffee_v1_promotions',
  settings: 'drip_coffee_v1_settings',
  user: 'drip_coffee_v1_user',
  initialized: 'drip_coffee_v1_initialized',
  schemaVersion: 'drip_coffee_v1_schema_version',
} as const;

export const DATA_UPDATED_EVENT = 'drip-coffee:data-updated';
const CURRENT_SCHEMA_VERSION = '9';

function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function notifyDataUpdated(): void {
  window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
}

const FALLBACK_STAFF_NAMES = [
  'Nguyễn Sơn Tùng',
  'Trần Minh Thư',
  'Lê Hoàng Khang',
  'Phạm Gia Bảo',
  'Võ Ngọc Hân',
];

function ensureOrderCategories(
  orders: OrderRecord[],
  defaultStaffName = 'Nguyễn Sơn Tùng'
): OrderRecord[] {
  return orders.map((order, idx) => {
    const staffName =
      order.staffName ??
      (order.source === 'sample'
        ? FALLBACK_STAFF_NAMES[idx % FALLBACK_STAFF_NAMES.length]
        : defaultStaffName);
    const items = order.items.map((item) => ({
      ...item,
      category: item.category ?? resolveProductCategory(item.productName),
    }));
    const itemSum = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const subtotalAmount = order.subtotalAmount ?? itemSum;
    const discountAmount = order.discountAmount ?? 0;
    const cashReceived = order.cashReceived ?? order.totalAmount;
    const changeAmount =
      order.changeAmount ??
      (order.paymentMethod === 'Tiền mặt'
        ? Math.max(0, cashReceived - order.totalAmount)
        : 0);
    const history =
      order.history && order.history.length > 0
        ? order.history
        : [
            {
              id: `hist-mig-${order.id}-1`,
              action: 'created' as const,
              timestamp: order.createdAt,
              actor: staffName,
              detail: `Khởi tạo đơn hàng ${order.tableLabel}`,
            },
            ...(order.status === 'completed'
              ? [
                  {
                    id: `hist-mig-${order.id}-2`,
                    action: 'paid' as const,
                    timestamp: order.createdAt,
                    actor: staffName,
                    detail: `Thanh toán ${order.paymentMethod} · ${order.totalAmount.toLocaleString('vi-VN')} ₫`,
                  },
                ]
              : order.status === 'cancelled'
              ? [
                  {
                    id: `hist-mig-${order.id}-2`,
                    action: 'cancelled' as const,
                    timestamp: order.createdAt,
                    actor: staffName,
                    detail: 'Hủy đơn hàng',
                    reason: order.cancelReason ?? order.note ?? 'Không rõ lý do',
                  },
                ]
              : order.status === 'refunded'
              ? [
                  {
                    id: `hist-mig-${order.id}-2`,
                    action: 'refunded' as const,
                    timestamp: order.createdAt,
                    actor: staffName,
                    detail: 'Hoàn tiền đơn hàng',
                    reason: order.refundReason ?? order.note ?? 'Không rõ lý do',
                  },
                ]
              : []),
          ];

    return {
      ...order,
      staffName,
      items,
      subtotalAmount,
      discountAmount,
      cashReceived,
      changeAmount,
      history,
    };
  });
}

export function loadInitialAppState(): AppDataState {
  const isInitialized = window.localStorage.getItem(STORAGE_KEYS.initialized);
  const savedVersion = window.localStorage.getItem(STORAGE_KEYS.schemaVersion);
  const now = new Date();

  if (!isInitialized) {
    const initialState: AppDataState = {
      orders: createSampleOrders(now),
      expenses: createSampleExpenses(now),
      tables: createSampleTables(now),
      inventory: createSampleInventory(now),
      inventoryTransactions: createSampleInventoryTransactions(now),
      staff: createSampleStaff(),
      accounts: createInitialAccounts(now),
      activities: createSampleActivities(now),
      notifications: createSampleNotifications(now),
      menuCategories: createInitialMenuCategories(now),
      menuProducts: createInitialMenuProducts(now),
      menuToppings: createInitialMenuToppings(now),
      productRecipes: [],
      suppliers: createInitialSuppliers(now),
      purchaseOrders: createSamplePurchaseOrders(now),
      customers: createSampleCustomers(now),
      membershipTiers: createInitialMembershipTiers(),
      promotions: createInitialPromotions(now),
      settings: DEFAULT_SETTINGS,
      user: DEFAULT_USER,
    };

    persistAppState(initialState);
    window.localStorage.setItem(STORAGE_KEYS.initialized, 'true');
    window.localStorage.setItem(STORAGE_KEYS.schemaVersion, CURRENT_SCHEMA_VERSION);
    return initialState;
  }

  let orders = ensureOrderCategories(
    safeReadJSON<OrderRecord[]>(STORAGE_KEYS.orders, [])
  );
  let expenses = safeReadJSON<ExpenseRecord[]>(STORAGE_KEYS.expenses, []);
  let tables = safeReadJSON<TableRecord[]>(STORAGE_KEYS.tables, []);
  let inventory = safeReadJSON<InventoryItem[]>(STORAGE_KEYS.inventory, []);
  let inventoryTransactions = safeReadJSON<InventoryTransaction[]>(
    STORAGE_KEYS.inventoryTransactions,
    []
  );
  let staff = safeReadJSON<StaffMember[]>(STORAGE_KEYS.staff, []);
  let accounts = safeReadJSON<UserAccount[]>(STORAGE_KEYS.accounts, []);
  staff = staff.map((s, idx) => ({
    ...s,
    code: s.code ?? `NV-${String(idx + 1).padStart(3, '0')}`,
    startDate: s.startDate ?? '2024-01-15',
    employmentStatus: s.employmentStatus ?? 'active',
  }));
  let activities = safeReadJSON<ActivityLog[]>(STORAGE_KEYS.activities, []);
  const notifications = safeReadJSON<NotificationItem[]>(
    STORAGE_KEYS.notifications,
    []
  );
  let menuCategories = safeReadJSON<MenuCategory[]>(
    STORAGE_KEYS.menuCategories,
    []
  );
  let menuProducts = safeReadJSON<MenuProduct[]>(
    STORAGE_KEYS.menuProducts,
    []
  );
  let menuToppings = safeReadJSON<MenuTopping[]>(
    STORAGE_KEYS.menuToppings,
    []
  );
  const productRecipes = safeReadJSON<ProductRecipe[]>(
    STORAGE_KEYS.productRecipes,
    []
  );
  let suppliers = safeReadJSON<SupplierRecord[]>(STORAGE_KEYS.suppliers, []);
  let purchaseOrders = safeReadJSON<PurchaseOrderRecord[]>(
    STORAGE_KEYS.purchaseOrders,
    []
  );
  let customers = safeReadJSON<CustomerRecord[]>(STORAGE_KEYS.customers, []);
  let membershipTiers = safeReadJSON<MembershipTierConfig[]>(
    STORAGE_KEYS.membershipTiers,
    []
  );
  let promotions = safeReadJSON<CustomerPromotion[]>(
    STORAGE_KEYS.promotions,
    []
  );

  // Normalize legacy expense categories and assign readable voucher codes
  expenses = expenses.map((exp, idx) => ({
    ...exp,
    code: exp.code ?? `PC-${String(idx + 1).padStart(3, '0')}`,
    category: normalizeExpenseCategory(String(exp.category)),
    recordedBy: exp.recordedBy ?? DEFAULT_USER.name,
  }));
  const settings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...safeReadJSON<Partial<StoreSettings>>(STORAGE_KEYS.settings, {}),
  };
  const user: UserProfile = {
    ...DEFAULT_USER,
    ...safeReadJSON<Partial<UserProfile>>(STORAGE_KEYS.user, {}),
  };

  if (savedVersion !== CURRENT_SCHEMA_VERSION) {
    if (savedVersion !== '2') {
      const liveOrders = orders.filter((o) => o.source === 'live');
      const liveExpenses = expenses.filter((e) => e.source === 'live');
      const hasSampleOrders = orders.some((o) => o.source === 'sample');

      if (hasSampleOrders) {
        orders = [...liveOrders, ...createSampleOrders(now)].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        expenses = [...liveExpenses, ...createSampleExpenses(now)].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      if (tables.length === 0) tables = createSampleTables(now);
      if (inventory.length === 0) inventory = createSampleInventory(now);
      if (inventoryTransactions.length === 0) {
        inventoryTransactions = createSampleInventoryTransactions(now);
      }
      if (staff.length === 0) staff = createSampleStaff();
      if (activities.length === 0) activities = createSampleActivities(now);
    }

    // Ensure default 15 tables on upgrade to v4 without deleting live custom tables
    if (tables.length < 15 && tables.every((t) => t.source === 'sample')) {
      const defaults = createSampleTables(now);
      const existingIds = new Set(tables.map((t) => t.id));
      const extras = defaults.filter((d) => !existingIds.has(d.id));
      tables = [...tables, ...extras].slice(0, 15);
      // Ensure at least two statuses are realistic when migrating
      tables = tables.map((t) => {
        const match = defaults.find((d) => d.id === t.id);
        return match && !t.activeOrderCode ? { ...t, status: match.status } : t;
      });
    }

    // Ensure occupied/awaiting_payment sample tables have linked open orders
    const activeSampleOrderIds = new Set(
      orders.filter((o) => o.status === 'preparing').map((o) => o.tableId)
    );
    const neededTables = tables.filter(
      (t) =>
        (t.status === 'occupied' || t.status === 'awaiting_payment') &&
        !t.activeOrderCode &&
        !activeSampleOrderIds.has(t.id)
    );
    if (neededTables.length > 0) {
      neededTables.forEach((tbl, idx) => {
        const code = `DC-${String(now.getDate()).padStart(2, '0')}${String(
          now.getMonth() + 1
        ).padStart(2, '0')}-${1901 + idx}`;
        const sampleProd =
          menuProducts[idx % Math.max(1, menuProducts.length)];
        const unitPrice = sampleProd
          ? sampleProd.hasSizes
            ? sampleProd.priceM ?? 20000
            : sampleProd.price ?? 20000
          : 20000;
        const itemQty = (idx % 2) + 1;
        const total = unitPrice * itemQty;
        const newOrder: OrderRecord = {
          id: `sample-open-${tbl.id}`,
          code,
          createdAt: tbl.occupiedSince ?? now.toISOString(),
          orderType: 'dine-in',
          staffName: user.name,
          customerName: idx % 2 === 0 ? 'Khách lẻ' : 'Minh Anh',
          tableId: tbl.id,
          tableLabel: tbl.name,
          items: [
            {
              productId: sampleProd?.id,
              productName: sampleProd?.name ?? 'Cà phê sữa đá Sài Gòn',
              category: 'COFFEE',
              sizeLabel: sampleProd?.hasSizes ? 'M' : undefined,
              quantity: itemQty,
              unitPrice,
            },
          ],
          subtotalAmount: total,
          discountAmount: 0,
          totalAmount: total,
          paymentMethod: 'Tiền mặt',
          status: 'preparing',
          source: 'sample',
          history: [
            {
              id: `hist-open-${tbl.id}`,
              action: 'created',
              timestamp: tbl.occupiedSince ?? now.toISOString(),
              actor: user.name,
              detail: `Mở đơn tại ${tbl.name}`,
            },
          ],
        };
        orders = [newOrder, ...orders];
        tables = tables.map((t) =>
          t.id === tbl.id ? { ...t, activeOrderCode: code } : t
        );
      });
    }

    // Populate Menu module catalog without overwriting existing customized catalog
    if (menuCategories.length === 0) {
      menuCategories = createInitialMenuCategories(now);
    }
    if (menuProducts.length === 0) {
      menuProducts = createInitialMenuProducts(now);
    }
    if (menuToppings.length === 0) {
      menuToppings = createInitialMenuToppings(now);
    }

    // Upgrade inventory cleanly to include all 19 required DRIP COFFEE ingredients
    const defaultIngredients = createSampleInventory(now);
    if (
      inventory.length === 0 ||
      inventory.every((i) => i.source === 'sample' && /^inv-\d+$/.test(i.id))
    ) {
      inventory = defaultIngredients;
      inventoryTransactions = createSampleInventoryTransactions(now);
    } else {
      const existingNames = new Set(
        inventory.map((i) => i.name.trim().toLowerCase())
      );
      const existingSkus = new Set(inventory.map((i) => i.sku));
      const missing = defaultIngredients.filter(
        (d) =>
          !existingNames.has(d.name.trim().toLowerCase()) &&
          !existingSkus.has(d.sku)
      );
      if (missing.length > 0) {
        inventory = [...inventory, ...missing];
      }
    }

    if (suppliers.length === 0) {
      suppliers = createInitialSuppliers(now);
    }
    if (purchaseOrders.length === 0) {
      purchaseOrders = createSamplePurchaseOrders(now);
    }
    if (customers.length === 0) {
      customers = createSampleCustomers(now);
    }
    if (membershipTiers.length === 0) {
      membershipTiers = createInitialMembershipTiers();
    }
    if (promotions.length === 0) {
      promotions = createInitialPromotions(now);
    }
    if (accounts.length === 0) {
      accounts = createInitialAccounts(now);
    }

    const migratedState: AppDataState = {
      orders,
      expenses,
      tables,
      inventory,
      inventoryTransactions,
      staff,
      accounts,
      activities,
      notifications,
      menuCategories,
      menuProducts,
      menuToppings,
      productRecipes,
      suppliers,
      purchaseOrders,
      customers,
      membershipTiers,
      promotions,
      settings,
      user,
    };
    persistAppState(migratedState);
    window.localStorage.setItem(STORAGE_KEYS.schemaVersion, CURRENT_SCHEMA_VERSION);
    return migratedState;
  }

  return {
    orders,
    expenses,
    tables,
    inventory,
    inventoryTransactions,
    staff,
    accounts,
    activities,
    notifications,
    menuCategories,
    menuProducts,
    menuToppings,
    productRecipes,
    suppliers,
    purchaseOrders,
    customers,
    membershipTiers,
    promotions,
    settings,
    user,
  };
}

export function persistOrders(orders: OrderRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.orders, orders);
}

export function persistExpenses(expenses: ExpenseRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.expenses, expenses);
}

export function persistTables(tables: TableRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.tables, tables);
}

export function persistInventory(inventory: InventoryItem[]): void {
  safeWriteJSON(STORAGE_KEYS.inventory, inventory);
}

export function persistInventoryTransactions(
  transactions: InventoryTransaction[]
): void {
  safeWriteJSON(STORAGE_KEYS.inventoryTransactions, transactions);
}

export function persistStaff(staff: StaffMember[]): void {
  safeWriteJSON(STORAGE_KEYS.staff, staff);
}

export function persistAccounts(accounts: UserAccount[]): void {
  safeWriteJSON(STORAGE_KEYS.accounts, accounts);
}

export function persistActivities(activities: ActivityLog[]): void {
  safeWriteJSON(STORAGE_KEYS.activities, activities);
}

export function persistNotifications(notifications: NotificationItem[]): void {
  safeWriteJSON(STORAGE_KEYS.notifications, notifications);
}

export function persistMenuCategories(categories: MenuCategory[]): void {
  safeWriteJSON(STORAGE_KEYS.menuCategories, categories);
}

export function persistMenuProducts(products: MenuProduct[]): void {
  safeWriteJSON(STORAGE_KEYS.menuProducts, products);
}

export function persistMenuToppings(toppings: MenuTopping[]): void {
  safeWriteJSON(STORAGE_KEYS.menuToppings, toppings);
}

export function persistProductRecipes(recipes: ProductRecipe[]): void {
  safeWriteJSON(STORAGE_KEYS.productRecipes, recipes);
}

export function persistSuppliers(suppliers: SupplierRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.suppliers, suppliers);
}

export function persistPurchaseOrders(
  purchaseOrders: PurchaseOrderRecord[]
): void {
  safeWriteJSON(STORAGE_KEYS.purchaseOrders, purchaseOrders);
}

export function persistCustomers(customers: CustomerRecord[]): void {
  safeWriteJSON(STORAGE_KEYS.customers, customers);
}

export function persistMembershipTiers(tiers: MembershipTierConfig[]): void {
  safeWriteJSON(STORAGE_KEYS.membershipTiers, tiers);
}

export function persistPromotions(promotions: CustomerPromotion[]): void {
  safeWriteJSON(STORAGE_KEYS.promotions, promotions);
}

export function persistSettings(settings: StoreSettings): void {
  safeWriteJSON(STORAGE_KEYS.settings, settings);
}

export function persistUser(user: UserProfile): void {
  safeWriteJSON(STORAGE_KEYS.user, user);
}

export function persistAppState(state: AppDataState): void {
  persistOrders(state.orders);
  persistExpenses(state.expenses);
  persistTables(state.tables);
  persistInventory(state.inventory);
  persistInventoryTransactions(state.inventoryTransactions);
  persistStaff(state.staff);
  persistAccounts(state.accounts);
  persistActivities(state.activities);
  persistNotifications(state.notifications);
  persistMenuCategories(state.menuCategories);
  persistMenuProducts(state.menuProducts);
  persistMenuToppings(state.menuToppings);
  persistProductRecipes(state.productRecipes);
  persistSuppliers(state.suppliers);
  persistPurchaseOrders(state.purchaseOrders);
  persistCustomers(state.customers);
  persistMembershipTiers(state.membershipTiers);
  persistPromotions(state.promotions);
  persistSettings(state.settings);
  persistUser(state.user);
}

export function exportAppBackupJSON(state: AppDataState): string {
  return JSON.stringify(
    {
      app: 'DRIP COFFEE',
      schemaVersion: Number(CURRENT_SCHEMA_VERSION),
      exportedAt: new Date().toISOString(),
      data: {
        settings: state.settings,
        user: state.user,
        menuCategories: state.menuCategories,
        menuProducts: state.menuProducts,
        menuToppings: state.menuToppings,
        productRecipes: state.productRecipes,
        suppliers: state.suppliers,
        purchaseOrders: state.purchaseOrders,
        customers: state.customers,
        membershipTiers: state.membershipTiers,
        promotions: state.promotions,
        orders: state.orders,
        expenses: state.expenses,
        tables: state.tables,
        inventory: state.inventory,
        inventoryTransactions: state.inventoryTransactions,
        staff: state.staff,
        accounts: state.accounts.map(({ passwordHash: _h, passwordSalt: _s, ...rest }) => rest),
        activities: state.activities,
        notifications: state.notifications,
      },
    },
    null,
    2
  );
}

export interface BackupRestoreResult {
  ok: boolean;
  error?: string;
  state?: AppDataState;
  summary?: {
    exportedAt: string;
    ordersCount: number;
    productsCount: number;
    expensesCount: number;
    inventoryCount: number;
    customersCount: number;
    purchaseOrdersCount: number;
    accountsCount: number;
  };
}

function toSafeNonNeg(val: unknown, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

/**
 * Strictly parse & validate an exported DRIP COFFEE JSON backup before restoring.
 * Preserves existing local password hashes/salts for matching usernames/IDs because
 * exported backups intentionally omit sensitive credential digests.
 */
export function parseAndValidateBackupJSON(
  rawText: string,
  currentState: AppDataState
): BackupRestoreResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Tệp không đúng định dạng JSON hợp lệ.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Nội dung bản sao lưu không hợp lệ.' };
  }

  const root = parsed as Record<string, unknown>;
  if (root.app !== 'DRIP COFFEE' || !root.data || typeof root.data !== 'object') {
    return {
      ok: false,
      error: 'Tệp sao lưu không phải định dạng của hệ thống DRIP COFFEE.',
    };
  }

  const d = root.data as Record<string, unknown>;
  const asArray = <T,>(val: unknown, fallback: T[]): T[] =>
    Array.isArray(val) ? (val as T[]) : fallback;

  const rawOrders = asArray<OrderRecord>(d.orders, []);
  const orders: OrderRecord[] = rawOrders
    .filter((o) => o && typeof o === 'object' && o.code && Array.isArray(o.items))
    .map((o) => {
      const items = o.items
        .filter((it) => it && typeof it === 'object' && it.productName)
        .map((it) => ({
          ...it,
          quantity: Math.max(0, Math.round(toSafeNonNeg(it.quantity, 0))),
          unitPrice: Math.round(toSafeNonNeg(it.unitPrice, 0)),
        }));
      const itemSum = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
      const subtotalAmount = Math.round(toSafeNonNeg(o.subtotalAmount, itemSum));
      const discountAmount = Math.min(
        subtotalAmount,
        Math.round(toSafeNonNeg(o.discountAmount, 0))
      );
      const totalAmount = Math.round(
        toSafeNonNeg(o.totalAmount, Math.max(0, subtotalAmount - discountAmount))
      );
      return {
        ...o,
        items,
        subtotalAmount,
        discountAmount,
        totalAmount,
        cashReceived: Math.round(toSafeNonNeg(o.cashReceived, totalAmount)),
        changeAmount: Math.round(toSafeNonNeg(o.changeAmount, 0)),
      };
    });

  // Deduplicate order codes defensively
  const seenOrderCodes = new Set<string>();
  const uniqueOrders = orders.filter((o) => {
    if (seenOrderCodes.has(o.code)) return false;
    seenOrderCodes.add(o.code);
    return true;
  });

  const expenses: ExpenseRecord[] = asArray<ExpenseRecord>(d.expenses, [])
    .filter((e) => e && typeof e === 'object' && e.title)
    .map((e, idx) => ({
      ...e,
      code: e.code ?? `PC-${String(idx + 1).padStart(3, '0')}`,
      category: normalizeExpenseCategory(String(e.category ?? '')),
      amount: Math.round(toSafeNonNeg(e.amount, 0)),
    }));

  const inventory: InventoryItem[] = asArray<InventoryItem>(d.inventory, [])
    .filter((i) => i && typeof i === 'object' && i.name)
    .map((i) => ({
      ...i,
      stockQty: Number(toSafeNonNeg(i.stockQty, 0).toFixed(3)),
      minThreshold: Number(toSafeNonNeg(i.minThreshold, 0).toFixed(3)),
      unitCost: Math.round(toSafeNonNeg(i.unitCost, 0)),
    }));

  const menuProducts: MenuProduct[] = asArray<MenuProduct>(d.menuProducts, [])
    .filter((p) => p && typeof p === 'object' && p.name)
    .map((p) => ({
      ...p,
      price: p.price !== undefined ? Math.round(toSafeNonNeg(p.price, 0)) : undefined,
      priceM: p.priceM !== undefined ? Math.round(toSafeNonNeg(p.priceM, 0)) : undefined,
      priceL: p.priceL !== undefined ? Math.round(toSafeNonNeg(p.priceL, 0)) : undefined,
    }));

  const currentAccByUsername = new Map(
    currentState.accounts.map((a) => [a.username.toLowerCase(), a])
  );
  const rawAccounts = asArray<Partial<UserAccount>>(d.accounts, []);
  const accounts: UserAccount[] =
    rawAccounts.length > 0
      ? rawAccounts
          .filter((a) => a && typeof a === 'object' && a.username)
          .map((a) => {
            const uname = String(a.username).trim().toLowerCase();
            const existing = currentAccByUsername.get(uname);
            return {
              id: a.id ?? existing?.id ?? `acc-restored-${uname}`,
              staffId: a.staffId ?? existing?.staffId ?? '',
              username: uname,
              email: a.email ?? existing?.email ?? `${uname}@dripcoffee.local`,
              displayName: a.displayName ?? uname,
              role: a.role ?? 'staff',
              status: a.status ?? 'active',
              permissions: Array.isArray(a.permissions) ? a.permissions : [],
              passwordHash: existing?.passwordHash ?? '',
              passwordSalt: existing?.passwordSalt ?? '',
              createdAt: a.createdAt ?? new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              lastLoginAt: a.lastLoginAt,
            };
          })
      : currentState.accounts;

  const tables = asArray<TableRecord>(d.tables, currentState.tables);
  const inventoryTransactions = asArray<InventoryTransaction>(
    d.inventoryTransactions,
    []
  );
  const staff = asArray<StaffMember>(d.staff, currentState.staff);
  const activities = asArray<ActivityLog>(d.activities, []);
  const notifications = asArray<NotificationItem>(d.notifications, []);
  const menuCategories = asArray<MenuCategory>(
    d.menuCategories,
    currentState.menuCategories
  );
  const menuToppings = asArray<MenuTopping>(
    d.menuToppings,
    currentState.menuToppings
  );
  const productRecipes = asArray<ProductRecipe>(d.productRecipes, []);
  const suppliers = asArray<SupplierRecord>(d.suppliers, currentState.suppliers);
  const purchaseOrders = asArray<PurchaseOrderRecord>(d.purchaseOrders, []);
  const customers = asArray<CustomerRecord>(d.customers, []);
  const membershipTiers = asArray<MembershipTierConfig>(
    d.membershipTiers,
    currentState.membershipTiers
  );
  const promotions = asArray<CustomerPromotion>(
    d.promotions,
    currentState.promotions
  );

  const settings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...(d.settings && typeof d.settings === 'object'
      ? (d.settings as Partial<StoreSettings>)
      : {}),
  };

  const user: UserProfile = {
    ...DEFAULT_USER,
    ...currentState.user,
  };

  const restoredState: AppDataState = {
    orders: ensureOrderCategories(uniqueOrders),
    expenses,
    tables,
    inventory,
    inventoryTransactions,
    staff,
    accounts,
    activities,
    notifications,
    menuCategories,
    menuProducts,
    menuToppings,
    productRecipes,
    suppliers,
    purchaseOrders,
    customers,
    membershipTiers,
    promotions,
    settings,
    user,
  };

  return {
    ok: true,
    state: restoredState,
    summary: {
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '',
      ordersCount: restoredState.orders.length,
      productsCount: restoredState.menuProducts.length,
      expensesCount: restoredState.expenses.length,
      inventoryCount: restoredState.inventory.length,
      customersCount: restoredState.customers.length,
      purchaseOrdersCount: restoredState.purchaseOrders.length,
      accountsCount: restoredState.accounts.length,
    },
  };
}

export function getStorageSizeKB(): number {
  try {
    let totalBytes = 0;
    Object.values(STORAGE_KEYS).forEach((key) => {
      const value = window.localStorage.getItem(key);
      if (value) {
        totalBytes += value.length * 2;
      }
    });
    return Math.max(0.1, Number((totalBytes / 1024).toFixed(1)));
  } catch {
    return 0;
  }
}
