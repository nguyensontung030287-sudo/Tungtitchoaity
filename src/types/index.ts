export type MenuPageId =
  | 'dashboard'
  | 'pos'
  | 'tables'
  | 'menu'
  | 'orders'
  | 'inventory'
  | 'imports'
  | 'expenses'
  | 'customers'
  | 'staff'
  | 'reports'
  | 'settings';

export type DataSource = 'sample' | 'live';
export type DataFilter = 'all' | 'live' | 'sample';
export type ThemeMode = 'light' | 'dark';

export type OrderStatus = 'completed' | 'preparing' | 'cancelled' | 'refunded';
export type PaymentMethod = 'Tiền mặt' | 'Chuyển khoản' | 'QR' | 'Thẻ';
export type OrderType = 'dine-in' | 'takeaway';

export type ProductCategory =
  | 'Cà phê pha máy'
  | 'Pour-Over & Cold Brew'
  | 'Trà & Matcha'
  | 'Bánh ngọt'
  | (string & {});

export interface OrderItemTopping {
  name: string;
  price: number;
}

export interface OrderItem {
  productId?: string;
  productName: string;
  category?: ProductCategory;
  sizeLabel?: 'M' | 'L';
  toppings?: OrderItemTopping[];
  note?: string;
  quantity: number;
  unitPrice: number; // (base size price + topping total)
}

export interface OrderAuditEntry {
  id: string;
  action: 'created' | 'paid' | 'updated' | 'cancelled' | 'refunded';
  timestamp: string; // ISO string
  actor: string;
  detail: string;
  reason?: string;
}

export interface OrderRecord {
  id: string;
  code: string;
  createdAt: string; // ISO string
  orderType?: OrderType;
  staffName?: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  tableId?: string;
  tableLabel: string; // e.g. 'Bàn 04' or 'Mang đi'
  items: OrderItem[];
  subtotalAmount?: number;
  discountAmount?: number;
  promotionId?: string;
  promotionCode?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  cashReceived?: number;
  changeAmount?: number;
  status: OrderStatus;
  source: DataSource;
  note?: string;
  cancelReason?: string;
  refundReason?: string;
  inventoryDeducted?: boolean;
  inventoryDeductedAt?: string;
  pointsEarned?: number;
  loyaltyApplied?: boolean;
  history?: OrderAuditEntry[];
}

export interface CartItem {
  cartKey: string;
  productId: string;
  productName: string;
  categoryName: string;
  hasSizes: boolean;
  sizeLabel?: 'M' | 'L';
  basePrice: number;
  toppings: { id: string; name: string; price: number }[];
  note: string;
  quantity: number;
}

export type ExpenseCategory =
  | 'Tiền thuê mặt bằng'
  | 'Tiền điện'
  | 'Tiền nước'
  | 'Internet'
  | 'Lương nhân viên'
  | 'Nguyên vật liệu'
  | 'Sửa chữa'
  | 'Chi phí khác';

export interface ExpenseRecord {
  id: string;
  code?: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  recordedBy?: string;
  note?: string;
  /** True when raw material cost is already accounted for via COGS / inventory exports. */
  isCogsRecorded?: boolean;
  linkedPurchaseOrderCode?: string;
  createdAt: string; // ISO string
  source: DataSource;
}

export type TableStatus =
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'awaiting_payment';

export interface TableRecord {
  id: string;
  name: string;
  area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
  capacity: number;
  status: TableStatus;
  activeOrderCode?: string;
  occupiedSince?: string;
  source: DataSource;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category:
    | 'Cà phê & Trà'
    | 'Sữa & Kem'
    | 'Topping & Syrup'
    | 'Trái cây'
    | 'Bao bì'
    | 'Khác'
    | (string & {});
  unit: string;
  stockQty: number;
  minThreshold: number;
  unitCost: number;
  supplier?: string;
  updatedAt: string;
  source: DataSource;
}

export interface InventoryTransaction {
  id: string;
  itemId: string;
  itemName: string;
  type: 'import' | 'export' | 'adjust' | 'stocktake';
  quantityChange: number;
  unit: string;
  unitCost: number;
  createdAt: string;
  note?: string;
  orderCode?: string;
  actor?: string;
  source: DataSource;
}

export interface ProductRecipeIngredient {
  ingredientId: string;
  qtyPerUnit: number;
  sizeLabel?: 'all' | 'M' | 'L';
}

export interface ProductRecipe {
  productId: string;
  ingredients: ProductRecipeIngredient[];
  updatedAt: string;
}

export interface SupplierRecord {
  id: string;
  code: string;
  name: string;
  phone: string;
  address: string;
  contactPerson: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export type PurchaseOrderStatus = 'draft' | 'confirmed' | 'cancelled';

export interface PurchaseOrderItem {
  ingredientId: string;
  sku: string;
  ingredientName: string;
  unit: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrderAuditEntry {
  id: string;
  action: 'created' | 'updated' | 'confirmed' | 'cancelled';
  timestamp: string;
  actor: string;
  detail: string;
  reason?: string;
}

export interface PurchaseOrderRecord {
  id: string;
  code: string;
  importDate: string; // ISO string
  supplierId: string;
  supplierName: string;
  items: PurchaseOrderItem[];
  totalAmount: number;
  importerName: string;
  note?: string;
  status: PurchaseOrderStatus;
  stockApplied?: boolean;
  confirmedAt?: string;
  confirmedBy?: string;
  cancelReason?: string;
  history?: PurchaseOrderAuditEntry[];
  source: DataSource;
}

export type EmploymentStatus = 'active' | 'on_leave' | 'resigned';

export interface StaffMember {
  id: string;
  code?: string;
  name: string;
  role: 'Chủ quán' | 'Quản lý' | 'Pha chế' | 'Thu ngân' | 'Phục vụ';
  shiftLabel: string;
  checkInTime?: string;
  onShift: boolean;
  phone: string;
  startDate?: string; // YYYY-MM-DD
  employmentStatus?: EmploymentStatus;
  source: DataSource;
}

export type AccountRole = 'admin' | 'manager' | 'cashier' | 'staff';
export type AccountStatus = 'active' | 'locked';

export interface UserAccount {
  id: string;
  staffId: string;
  username: string;
  email: string;
  displayName: string;
  role: AccountRole;
  status: AccountStatus;
  permissions: MenuPageId[];
  /** Salted SHA-256 hash; empty string means first-run password has not been claimed yet. */
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  accountId: string;
  staffId: string;
  username: string;
  email: string;
  displayName: string;
  role: AccountRole;
  permissions: MenuPageId[];
  provider: 'local-demo' | 'firebase' | 'supabase';
  loggedInAt: string;
}

export type MembershipTierId = 'member' | 'silver' | 'gold' | 'diamond';

export interface MembershipTierConfig {
  id: MembershipTierId;
  name: string;
  minSpend: number;
  /** Points earned per 10.000 ₫ spent */
  pointsPer10k: number;
  defaultDiscountPercent: number;
  description: string;
}

export interface CustomerPromotion {
  id: string;
  code: string;
  name: string;
  discountType: 'percent' | 'amount';
  discountValue: number;
  minOrderAmount: number;
  minTier: MembershipTierId;
  isActive: boolean;
  description?: string;
  updatedAt: string;
}

export interface PointHistoryEntry {
  id: string;
  delta: number;
  reason: string;
  orderCode?: string;
  createdAt: string;
  actor: string;
}

export interface CustomerRecord {
  id: string;
  code: string;
  name: string;
  phone: string;
  birthDate?: string; // YYYY-MM-DD
  note?: string;
  points: number;
  pointHistory?: PointHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  source: DataSource;
}

export interface ActivityLog {
  id: string;
  type: 'order' | 'expense' | 'inventory' | 'table' | 'staff' | 'system';
  title: string;
  detail: string;
  createdAt: string;
  source: DataSource;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string; // ISO string
  read: boolean;
  category: 'order' | 'inventory' | 'system';
  source: DataSource;
}

export interface UserProfile {
  name: string;
  role: string;
  email: string;
  branch: string;
  avatarUrl: string;
  accountId?: string;
  username?: string;
  roleCode?: AccountRole;
}

export interface StoreSettings {
  storeName: string;
  slogan: string;
  phone: string;
  address: string;
  currency: string;
  showSampleData: boolean;
  theme: ThemeMode;
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  sortOrder: number;
  createdAt: string;
}

export interface MenuProduct {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  hasSizes: boolean;
  price?: number; // used when hasSizes === false
  priceM?: number; // used when hasSizes === true
  priceL?: number; // used when hasSizes === true
  imageUrl?: string;
  description?: string;
  isHidden: boolean;
  toppingIds: string[];
  updatedAt: string;
}

export interface MenuTopping {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  updatedAt: string;
}

export interface AppDataState {
  orders: OrderRecord[];
  expenses: ExpenseRecord[];
  tables: TableRecord[];
  inventory: InventoryItem[];
  inventoryTransactions: InventoryTransaction[];
  staff: StaffMember[];
  accounts: UserAccount[];
  activities: ActivityLog[];
  notifications: NotificationItem[];
  menuCategories: MenuCategory[];
  menuProducts: MenuProduct[];
  menuToppings: MenuTopping[];
  productRecipes: ProductRecipe[];
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  customers: CustomerRecord[];
  membershipTiers: MembershipTierConfig[];
  promotions: CustomerPromotion[];
  settings: StoreSettings;
  user: UserProfile;
}

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'thisMonth'
  | 'lastMonth'
  | 'custom';

export interface DailyMetricPoint {
  dateKey: string; // YYYY-MM-DD
  label: string; // e.g. '28/12'
  revenue: number;
  orders: number;
  expenses: number;
  sampleRevenue: number;
  liveRevenue: number;
}

export interface MonthlyMetricPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. 'T12/26'
  revenue: number;
  expenses: number;
  orders: number;
  liveRevenue: number;
  sampleRevenue: number;
}

export interface NavigationItem {
  id: MenuPageId;
  label: string;
  shortLabel: string;
  section: 'main' | 'operations' | 'people' | 'system';
  iconName:
    | 'LayoutDashboard'
    | 'ShoppingBag'
    | 'Armchair'
    | 'Coffee'
    | 'ReceiptText'
    | 'Boxes'
    | 'Truck'
    | 'Wallet'
    | 'Users'
    | 'UserCog'
    | 'BarChart3'
    | 'Settings';
  phase: number;
  summary: string;
  storageKey: string;
  plannedFeatures: {
    title: string;
    detail: string;
  }[];
}
