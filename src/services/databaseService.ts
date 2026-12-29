/**
 * DRIP COFFEE — Centralized DatabaseService Layer
 *
 * Điều phối giữa:
 * - Google Sheets Database (qua Google Apps Script Web App API)
 * - LocalStorage (cache offline / chế độ demo cục bộ)
 *
 * Nguyên tắc bảo mật:
 * - KHÔNG lưu mật khẩu Google hay API secret trong frontend.
 * - Session token của Google Apps Script chỉ lưu trong RAM (memory), không ghi vào LocalStorage.
 * - Mọi lần di chuyển dữ liệu LocalStorage → Google Sheets đều loại bỏ passwordHash/passwordSalt
 *   và không xóa dữ liệu cũ trước khi xác minh thành công.
 */

import {
  createGoogleSheetsClient,
  GoogleSheetsApiResponse,
  GoogleSheetsMigrationResult,
  GoogleSheetsPingData,
  GoogleSheetsSnapshotData,
  isValidAppsScriptUrl,
} from './google-sheets-api.js';
import { AppDataState } from '../types';

export const GS_CONFIG_STORAGE_KEY = 'drip_coffee_v1_gs_config';

export interface GoogleSheetsConfig {
  enabled: boolean;
  webAppUrl: string;
  spreadsheetName: string;
  autoSyncEnabled: boolean;
  pollIntervalSeconds: number;
  lastSyncedAt: string | null;
  lastRemoteVersion: number;
}

export type SyncConnectionState =
  | 'local'
  | 'idle'
  | 'checking'
  | 'syncing'
  | 'connected'
  | 'error';

export interface SyncStatusSnapshot {
  state: SyncConnectionState;
  message: string;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  sheetCount: number | null;
  apiVersion: string | null;
}

export interface SheetRecordSummary {
  sheetName: string;
  count: number;
  label: string;
}

const DEFAULT_GS_CONFIG: GoogleSheetsConfig = {
  enabled: false,
  webAppUrl: '',
  spreadsheetName: '',
  autoSyncEnabled: true,
  pollIntervalSeconds: 20,
  lastSyncedAt: null,
  lastRemoteVersion: 0,
};

export function loadGoogleSheetsConfig(): GoogleSheetsConfig {
  try {
    const raw = window.localStorage.getItem(GS_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GS_CONFIG };
    const parsed = JSON.parse(raw) as Partial<GoogleSheetsConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      webAppUrl: typeof parsed.webAppUrl === 'string' ? parsed.webAppUrl.trim() : '',
      spreadsheetName:
        typeof parsed.spreadsheetName === 'string' ? parsed.spreadsheetName : '',
      autoSyncEnabled:
        parsed.autoSyncEnabled !== undefined ? Boolean(parsed.autoSyncEnabled) : true,
      pollIntervalSeconds:
        typeof parsed.pollIntervalSeconds === 'number' && parsed.pollIntervalSeconds >= 10
          ? Math.round(parsed.pollIntervalSeconds)
          : 20,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastRemoteVersion:
        typeof parsed.lastRemoteVersion === 'number' ? parsed.lastRemoteVersion : 0,
    };
  } catch {
    return { ...DEFAULT_GS_CONFIG };
  }
}

export function persistGoogleSheetsConfig(cfg: GoogleSheetsConfig): void {
  try {
    window.localStorage.setItem(GS_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Chuyển đổi toàn bộ AppDataState hiện tại thành payload 21 sheets chuẩn hóa.
 * Loại bỏ tuyệt đối passwordHash, passwordSalt khi xuất hoặc di chuyển.
 */
export function buildSheetsPayloadFromState(
  state: AppDataState
): Record<string, Record<string, unknown>[]> {
  const nowIso = new Date().toISOString();

  const settingsRows = [
    { id: 'set-storeName', key: 'storeName', value: state.settings.storeName, description: 'Tên thương hiệu' },
    { id: 'set-slogan', key: 'slogan', value: state.settings.slogan, description: 'Khẩu hiệu' },
    { id: 'set-phone', key: 'phone', value: state.settings.phone, description: 'Số điện thoại' },
    { id: 'set-address', key: 'address', value: state.settings.address, description: 'Địa chỉ quán' },
    { id: 'set-currency', key: 'currency', value: state.settings.currency, description: 'Tiền tệ' },
    { id: 'set-showSampleData', key: 'showSampleData', value: String(state.settings.showSampleData), description: 'Hiển thị dữ liệu mẫu' },
  ].map((s) => ({ ...s, createdAt: nowIso, updatedAt: nowIso }));

  const usersRows = state.accounts.map((a) => ({
    id: a.id,
    employeeId: a.staffId,
    username: a.username,
    email: a.email,
    displayName: a.displayName,
    role: a.role,
    status: a.status,
    permissionsJson: JSON.stringify(a.permissions ?? []),
    lastLoginAt: a.lastLoginAt ?? '',
    createdAt: a.createdAt || nowIso,
    updatedAt: a.updatedAt || nowIso,
  }));

  const employeeRows = state.staff.map((s) => ({
    id: s.id,
    code: s.code ?? s.id,
    name: s.name,
    phone: s.phone,
    role: s.role,
    shiftLabel: s.shiftLabel,
    onShift: s.onShift,
    startDate: s.startDate ?? '',
    employmentStatus: s.employmentStatus ?? 'active',
    source: s.source,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const categoryRows = state.menuCategories.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description ?? '',
    sortOrder: c.sortOrder,
    createdAt: c.createdAt || nowIso,
    updatedAt: nowIso,
  }));

  const productRows = state.menuProducts.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    categoryId: p.categoryId,
    hasSizes: p.hasSizes,
    price: p.price ?? 0,
    priceM: p.priceM ?? '',
    priceL: p.priceL ?? '',
    imageUrl: p.imageUrl ?? '',
    description: p.description ?? '',
    isHidden: p.isHidden,
    toppingIdsJson: JSON.stringify(p.toppingIds ?? []),
    createdAt: p.updatedAt || nowIso,
    updatedAt: p.updatedAt || nowIso,
  }));

  const productSizeRows: Record<string, unknown>[] = [];
  state.menuProducts.forEach((p) => {
    if (p.hasSizes) {
      if (p.priceM !== undefined) {
        productSizeRows.push({
          id: `${p.id}-M`,
          productId: p.id,
          sizeLabel: 'M',
          price: p.priceM,
          createdAt: p.updatedAt || nowIso,
          updatedAt: p.updatedAt || nowIso,
        });
      }
      if (p.priceL !== undefined) {
        productSizeRows.push({
          id: `${p.id}-L`,
          productId: p.id,
          sizeLabel: 'L',
          price: p.priceL,
          createdAt: p.updatedAt || nowIso,
          updatedAt: p.updatedAt || nowIso,
        });
      }
    }
  });

  const toppingRows = state.menuToppings.map((t) => ({
    id: t.id,
    name: t.name,
    price: t.price,
    isAvailable: t.isAvailable,
    createdAt: t.updatedAt || nowIso,
    updatedAt: t.updatedAt || nowIso,
  }));

  const tableRows = state.tables.map((t) => ({
    id: t.id,
    name: t.name,
    area: t.area,
    capacity: t.capacity,
    status: t.status === 'awaiting_payment' ? 'waiting_payment' : t.status,
    activeOrderCode: t.activeOrderCode ?? '',
    occupiedSince: t.occupiedSince ?? '',
    source: t.source,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const orderRows: Record<string, unknown>[] = [];
  const orderItemRows: Record<string, unknown>[] = [];
  const paymentRows: Record<string, unknown>[] = [];

  state.orders.forEach((o) => {
    orderRows.push({
      id: o.id,
      code: o.code,
      orderType: o.orderType ?? 'dine-in',
      staffName: o.staffName ?? '',
      customerId: o.customerId ?? '',
      customerName: o.customerName,
      customerPhone: o.customerPhone ?? '',
      tableId: o.tableId ?? '',
      tableLabel: o.tableLabel,
      subtotalAmount: o.subtotalAmount ?? o.totalAmount,
      discountAmount: o.discountAmount ?? 0,
      promotionId: o.promotionId ?? '',
      promotionCode: o.promotionCode ?? '',
      totalAmount: o.totalAmount,
      paymentMethod: o.paymentMethod,
      cashReceived: o.cashReceived ?? o.totalAmount,
      changeAmount: o.changeAmount ?? 0,
      status: o.status,
      inventoryDeducted: Boolean(o.inventoryDeducted),
      loyaltyApplied: Boolean(o.loyaltyApplied),
      pointsEarned: o.pointsEarned ?? 0,
      note: o.note ?? '',
      cancelReason: o.cancelReason ?? '',
      refundReason: o.refundReason ?? '',
      source: o.source,
      createdAt: o.createdAt,
      updatedAt: o.createdAt,
    });

    (o.items ?? []).forEach((it, idx) => {
      orderItemRows.push({
        id: `${o.code}-IT-${idx + 1}`,
        orderId: o.id,
        orderCode: o.code,
        productId: it.productId ?? '',
        productName: it.productName,
        category: it.category ?? '',
        sizeLabel: it.sizeLabel ?? '',
        toppingsJson: JSON.stringify(it.toppings ?? []),
        note: it.note ?? '',
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        lineTotal: it.quantity * it.unitPrice,
        createdAt: o.createdAt,
        updatedAt: o.createdAt,
      });
    });

    if (o.status === 'completed' || o.status === 'refunded') {
      paymentRows.push({
        id: `pay-${o.code}`,
        idempotencyKey: `migrate:${o.code}`,
        orderId: o.id,
        orderCode: o.code,
        paymentMethod: o.paymentMethod,
        amount: o.status === 'refunded' ? -Math.abs(o.totalAmount) : o.totalAmount,
        cashReceived: o.cashReceived ?? o.totalAmount,
        changeAmount: o.changeAmount ?? 0,
        status: o.status,
        actor: o.staffName ?? '',
        note: o.refundReason || o.note || '',
        createdAt: o.createdAt,
        updatedAt: o.createdAt,
      });
    }
  });

  const ingredientRows = state.inventory.map((i) => ({
    id: i.id,
    sku: i.sku,
    name: i.name,
    category: i.category,
    unit: i.unit,
    stockQty: i.stockQty,
    minThreshold: i.minThreshold,
    unitCost: i.unitCost,
    supplier: i.supplier ?? '',
    source: i.source,
    createdAt: i.updatedAt || nowIso,
    updatedAt: i.updatedAt || nowIso,
  }));

  const recipeRows: Record<string, unknown>[] = [];
  state.productRecipes.forEach((r) => {
    r.ingredients.forEach((ing) => {
      recipeRows.push({
        id: `${r.productId}-${ing.ingredientId}${ing.sizeLabel && ing.sizeLabel !== 'all' ? `-${ing.sizeLabel}` : ''}`,
        productId: r.productId,
        ingredientId: ing.ingredientId,
        qtyPerUnit: ing.qtyPerUnit,
        sizeLabel: ing.sizeLabel && ing.sizeLabel !== 'all' ? ing.sizeLabel : '',
        createdAt: r.updatedAt || nowIso,
        updatedAt: r.updatedAt || nowIso,
      });
    });
  });

  const invTxRows = state.inventoryTransactions.map((tx) => ({
    id: tx.id,
    itemId: tx.itemId,
    itemName: tx.itemName,
    type: tx.type,
    quantityChange: tx.quantityChange,
    unit: tx.unit,
    unitCost: tx.unitCost,
    orderCode: tx.orderCode ?? '',
    note: tx.note ?? '',
    actor: tx.actor ?? '',
    source: tx.source,
    createdAt: tx.createdAt,
    updatedAt: tx.createdAt,
  }));

  const supplierRows = state.suppliers.map((sup) => ({
    id: sup.id,
    code: sup.code,
    name: sup.name,
    phone: sup.phone,
    address: sup.address,
    contactPerson: sup.contactPerson,
    note: sup.note ?? '',
    createdAt: sup.createdAt,
    updatedAt: sup.updatedAt,
  }));

  const poRows: Record<string, unknown>[] = [];
  const poItemRows: Record<string, unknown>[] = [];
  state.purchaseOrders.forEach((po) => {
    poRows.push({
      id: po.id,
      code: po.code,
      importDate: po.importDate,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      totalAmount: po.totalAmount,
      importerName: po.importerName,
      note: po.note ?? '',
      status: po.status,
      stockApplied: Boolean(po.stockApplied),
      confirmedAt: po.confirmedAt ?? '',
      confirmedBy: po.confirmedBy ?? '',
      cancelReason: po.cancelReason ?? '',
      source: po.source,
      createdAt: po.importDate,
      updatedAt: po.confirmedAt ?? po.importDate,
    });

    (po.items ?? []).forEach((it, idx) => {
      poItemRows.push({
        id: `${po.code}-IT-${idx + 1}`,
        purchaseOrderId: po.id,
        purchaseOrderCode: po.code,
        ingredientId: it.ingredientId,
        sku: it.sku,
        ingredientName: it.ingredientName,
        unit: it.unit,
        quantity: it.quantity,
        unitCost: it.unitCost,
        lineTotal: it.lineTotal,
        createdAt: po.importDate,
        updatedAt: po.importDate,
      });
    });
  });

  const expenseRows = state.expenses.map((e) => ({
    id: e.id,
    code: e.code ?? e.id,
    title: e.title,
    category: e.category,
    amount: e.amount,
    recordedBy: e.recordedBy ?? '',
    note: e.note ?? '',
    isCogsRecorded: Boolean(e.isCogsRecorded),
    linkedPurchaseOrderCode: e.linkedPurchaseOrderCode ?? '',
    source: e.source,
    createdAt: e.createdAt,
    updatedAt: e.createdAt,
  }));

  const customerRows: Record<string, unknown>[] = [];
  const loyaltyRows: Record<string, unknown>[] = [];
  state.customers.forEach((c) => {
    customerRows.push({
      id: c.id,
      code: c.code,
      name: c.name,
      phone: c.phone,
      birthDate: c.birthDate ?? '',
      note: c.note ?? '',
      points: c.points,
      source: c.source,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    });

    (c.pointHistory ?? []).forEach((ph) => {
      loyaltyRows.push({
        id: ph.id,
        customerId: c.id,
        orderCode: ph.orderCode ?? '',
        delta: ph.delta,
        reason: ph.reason,
        actor: ph.actor,
        createdAt: ph.createdAt,
        updatedAt: ph.createdAt,
      });
    });
  });

  const activityRows = state.activities.map((a) => ({
    id: a.id,
    type: a.type,
    title: a.title,
    detail: a.detail,
    actor: '',
    source: a.source,
    createdAt: a.createdAt,
    updatedAt: a.createdAt,
  }));

  return {
    SETTINGS: settingsRows,
    USERS: usersRows,
    EMPLOYEES: employeeRows,
    CATEGORIES: categoryRows,
    PRODUCTS: productRows,
    PRODUCT_SIZES: productSizeRows,
    TOPPINGS: toppingRows,
    TABLES: tableRows,
    ORDERS: orderRows,
    ORDER_ITEMS: orderItemRows,
    PAYMENTS: paymentRows,
    INGREDIENTS: ingredientRows,
    RECIPES: recipeRows,
    INVENTORY_TRANSACTIONS: invTxRows,
    SUPPLIERS: supplierRows,
    PURCHASE_ORDERS: poRows,
    PURCHASE_ORDER_ITEMS: poItemRows,
    EXPENSES: expenseRows,
    CUSTOMERS: customerRows,
    LOYALTY_TRANSACTIONS: loyaltyRows,
    ACTIVITY_LOGS: activityRows,
  };
}

export function summarizeSheetsPayload(
  sheets: Record<string, Record<string, unknown>[]>
): SheetRecordSummary[] {
  const labels: Record<string, string> = {
    SETTINGS: 'Cài đặt',
    USERS: 'Tài khoản (không gồm hash mật khẩu)',
    EMPLOYEES: 'Nhân viên',
    CATEGORIES: 'Danh mục',
    PRODUCTS: 'Sản phẩm',
    PRODUCT_SIZES: 'Size sản phẩm',
    TOPPINGS: 'Topping',
    TABLES: 'Bàn',
    ORDERS: 'Đơn hàng',
    ORDER_ITEMS: 'Chi tiết đơn',
    PAYMENTS: 'Thanh toán',
    INGREDIENTS: 'Nguyên liệu',
    RECIPES: 'Định mức',
    INVENTORY_TRANSACTIONS: 'Lịch sử kho',
    SUPPLIERS: 'Nhà cung cấp',
    PURCHASE_ORDERS: 'Phiếu nhập',
    PURCHASE_ORDER_ITEMS: 'Chi tiết phiếu nhập',
    EXPENSES: 'Chi phí',
    CUSTOMERS: 'Khách hàng',
    LOYALTY_TRANSACTIONS: 'Điểm tích lũy',
    ACTIVITY_LOGS: 'Nhật ký hoạt động',
  };
  return Object.keys(labels).map((sheetName) => ({
    sheetName,
    label: labels[sheetName],
    count: Array.isArray(sheets[sheetName]) ? sheets[sheetName].length : 0,
  }));
}

/**
 * Singleton DatabaseService quản lý kết nối Google Sheets API & cache LocalStorage.
 */
class DripDatabaseService {
  private config: GoogleSheetsConfig = loadGoogleSheetsConfig();
  // Session token chỉ giữ trong RAM, tuyệt đối không lưu vào LocalStorage
  private sessionToken: string | null = null;

  private client = createGoogleSheetsClient({
    getBaseUrl: () => this.config.webAppUrl,
    getSessionToken: () => this.sessionToken,
    timeoutMs: 20000,
  });

  getConfig(): GoogleSheetsConfig {
    return { ...this.config };
  }

  updateConfig(patch: Partial<GoogleSheetsConfig>): GoogleSheetsConfig {
    this.config = { ...this.config, ...patch };
    persistGoogleSheetsConfig(this.config);
    return this.getConfig();
  }

  setSessionToken(token: string | null): void {
    this.sessionToken = token;
  }

  hasValidEndpoint(): boolean {
    return this.config.enabled && isValidAppsScriptUrl(this.config.webAppUrl);
  }

  async testConnection(): Promise<GoogleSheetsApiResponse<GoogleSheetsPingData>> {
    const res = await this.client.testConnection();
    if (res.success && res.data) {
      this.updateConfig({
        spreadsheetName: res.data.spreadsheetName || this.config.spreadsheetName,
        lastRemoteVersion: res.data.dbVersion ?? this.config.lastRemoteVersion,
      });
    }
    return res;
  }

  async initDatabase(): Promise<GoogleSheetsApiResponse<any>> {
    return this.client.initDatabase();
  }

  async checkVersion(): Promise<GoogleSheetsApiResponse<{ dbVersion: number; serverTime: string }>> {
    return this.client.checkVersion();
  }

  async fetchSnapshot(): Promise<GoogleSheetsApiResponse<GoogleSheetsSnapshotData>> {
    const res = await this.client.fetchSnapshot();
    if (res.success && res.data) {
      this.updateConfig({
        spreadsheetName: res.data.spreadsheetName || this.config.spreadsheetName,
        lastSyncedAt: res.data.syncedAt || new Date().toISOString(),
        lastRemoteVersion: res.data.dbVersion ?? this.config.lastRemoteVersion,
      });
    }
    return res;
  }

  async migrateLocalState(
    state: AppDataState
  ): Promise<GoogleSheetsApiResponse<GoogleSheetsMigrationResult>> {
    const payload = buildSheetsPayloadFromState(state);
    const res = await this.client.migrateFromJson(payload);
    if (res.success && res.data) {
      this.updateConfig({
        lastSyncedAt: new Date().toISOString(),
        lastRemoteVersion: res.data.dbVersion ?? this.config.lastRemoteVersion,
      });
    }
    return res;
  }

  /**
   * Đẩy thao tác ghi lên Google Sheets (không chặn giao diện local nếu offline).
   * Trả về kết quả API để UI có thể cập nhật trạng thái đồng bộ.
   */
  async pushAction(
    action: string,
    payload: Record<string, unknown>
  ): Promise<GoogleSheetsApiResponse<any> | null> {
    if (!this.hasValidEndpoint()) return null;
    const res = await this.client.post(action, payload);
    if (res.success && res.data && typeof res.data.dbVersion === 'number') {
      this.updateConfig({
        lastSyncedAt: new Date().toISOString(),
        lastRemoteVersion: res.data.dbVersion,
      });
    }
    return res;
  }
}

export const databaseService = new DripDatabaseService();

/**
 * Hợp nhất dữ liệu bảng từ Google Sheets snapshot vào AppDataState một cách an toàn.
 * Không bao giờ xóa mật khẩu hash cục bộ khi snapshot không chứa passwordHash.
 */
export function mergeSnapshotIntoState(
  prev: AppDataState,
  snapshot: GoogleSheetsSnapshotData
): AppDataState {
  const t = snapshot.tables || {};
  const toBool = (v: unknown) => v === true || String(v) === 'true';
  const toNum = (v: unknown, fb = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
  const parseJson = <T,>(raw: unknown, fb: T): T => {
    if (!raw || typeof raw !== 'string') return fb;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fb;
    }
  };

  let next = { ...prev };

  if (Array.isArray(t.TABLES) && t.TABLES.length > 0) {
    next.tables = t.TABLES.map((row) => ({
      id: String(row.id),
      name: String(row.name || 'Bàn'),
      area: (['Tầng trệt', 'Ban công', 'Sân vườn'].includes(String(row.area))
        ? String(row.area)
        : 'Tầng trệt') as AppDataState['tables'][number]['area'],
      capacity: Math.max(1, toNum(row.capacity, 4)),
      status:
        String(row.status) === 'waiting_payment'
          ? 'awaiting_payment'
          : (['available', 'occupied', 'reserved', 'awaiting_payment'].includes(
              String(row.status)
            )
              ? (String(row.status) as AppDataState['tables'][number]['status'])
              : 'available'),
      activeOrderCode: row.activeOrderCode ? String(row.activeOrderCode) : undefined,
      occupiedSince: row.occupiedSince ? String(row.occupiedSince) : undefined,
      source: String(row.source) === 'sample' ? 'sample' : 'live',
    }));
  }

  if (Array.isArray(t.PRODUCTS) && t.PRODUCTS.length > 0) {
    next.menuProducts = t.PRODUCTS.map((p) => ({
      id: String(p.id),
      code: String(p.code || ''),
      name: String(p.name || ''),
      categoryId: String(p.categoryId || ''),
      hasSizes: toBool(p.hasSizes),
      price: p.price !== '' && p.price !== undefined ? toNum(p.price, 0) : undefined,
      priceM: p.priceM !== '' && p.priceM !== undefined ? toNum(p.priceM, 0) : undefined,
      priceL: p.priceL !== '' && p.priceL !== undefined ? toNum(p.priceL, 0) : undefined,
      imageUrl: p.imageUrl ? String(p.imageUrl) : undefined,
      description: p.description ? String(p.description) : undefined,
      isHidden: toBool(p.isHidden),
      toppingIds: parseJson<string[]>(p.toppingIdsJson, []),
      updatedAt: String(p.updatedAt || new Date().toISOString()),
    }));
  }

  if (Array.isArray(t.INGREDIENTS) && t.INGREDIENTS.length > 0) {
    next.inventory = t.INGREDIENTS.map((i) => ({
      id: String(i.id),
      sku: String(i.sku || ''),
      name: String(i.name || ''),
      category: String(i.category || 'Khác'),
      unit: String(i.unit || 'g'),
      stockQty: toNum(i.stockQty, 0),
      minThreshold: toNum(i.minThreshold, 0),
      unitCost: toNum(i.unitCost, 0),
      supplier: i.supplier ? String(i.supplier) : undefined,
      updatedAt: String(i.updatedAt || new Date().toISOString()),
      source: String(i.source) === 'sample' ? 'sample' : 'live',
    }));
  }

  if (Array.isArray(t.EXPENSES) && t.EXPENSES.length > 0) {
    next.expenses = t.EXPENSES.map((e) => ({
      id: String(e.id),
      code: e.code ? String(e.code) : undefined,
      title: String(e.title || ''),
      category: String(e.category || 'Chi phí khác') as AppDataState['expenses'][number]['category'],
      amount: toNum(e.amount, 0),
      recordedBy: e.recordedBy ? String(e.recordedBy) : undefined,
      note: e.note ? String(e.note) : undefined,
      isCogsRecorded: toBool(e.isCogsRecorded),
      linkedPurchaseOrderCode: e.linkedPurchaseOrderCode
        ? String(e.linkedPurchaseOrderCode)
        : undefined,
      createdAt: String(e.createdAt || new Date().toISOString()),
      source: String(e.source) === 'sample' ? 'sample' : 'live',
    }));
  }

  if (Array.isArray(t.CUSTOMERS) && t.CUSTOMERS.length > 0) {
    const loyByCus = new Map<string, any[]>();
    if (Array.isArray(t.LOYALTY_TRANSACTIONS)) {
      t.LOYALTY_TRANSACTIONS.forEach((lt) => {
        const cid = String(lt.customerId || '');
        if (!loyByCus.has(cid)) loyByCus.set(cid, []);
        loyByCus.get(cid)!.push({
          id: String(lt.id),
          delta: toNum(lt.delta, 0),
          reason: String(lt.reason || ''),
          orderCode: lt.orderCode ? String(lt.orderCode) : undefined,
          createdAt: String(lt.createdAt || new Date().toISOString()),
          actor: String(lt.actor || ''),
        });
      });
    }
    next.customers = t.CUSTOMERS.map((c) => ({
      id: String(c.id),
      code: String(c.code || ''),
      name: String(c.name || ''),
      phone: String(c.phone || ''),
      birthDate: c.birthDate ? String(c.birthDate) : undefined,
      note: c.note ? String(c.note) : undefined,
      points: toNum(c.points, 0),
      pointHistory: loyByCus.get(String(c.id)) ?? [],
      createdAt: String(c.createdAt || new Date().toISOString()),
      updatedAt: String(c.updatedAt || new Date().toISOString()),
      source: String(c.source) === 'sample' ? 'sample' : 'live',
    }));
  }

  if (Array.isArray(t.ORDERS) && t.ORDERS.length > 0) {
    const itemsByOrder = new Map<string, any[]>();
    if (Array.isArray(t.ORDER_ITEMS)) {
      t.ORDER_ITEMS.forEach((it) => {
        const code = String(it.orderCode || it.orderId || '');
        if (!itemsByOrder.has(code)) itemsByOrder.set(code, []);
        itemsByOrder.get(code)!.push({
          productId: it.productId ? String(it.productId) : undefined,
          productName: String(it.productName || ''),
          category: it.category ? String(it.category) : undefined,
          sizeLabel:
            it.sizeLabel === 'M' || it.sizeLabel === 'L' ? it.sizeLabel : undefined,
          toppings: parseJson(it.toppingsJson, []),
          note: it.note ? String(it.note) : undefined,
          quantity: Math.max(0, toNum(it.quantity, 0)),
          unitPrice: Math.max(0, toNum(it.unitPrice, 0)),
        });
      });
    }
    next.orders = t.ORDERS.map((o) => ({
      id: String(o.id),
      code: String(o.code),
      createdAt: String(o.createdAt || new Date().toISOString()),
      orderType:
        o.orderType === 'takeaway' ? ('takeaway' as const) : ('dine-in' as const),
      staffName: o.staffName ? String(o.staffName) : undefined,
      customerId: o.customerId ? String(o.customerId) : undefined,
      customerName: String(o.customerName || 'Khách lẻ'),
      customerPhone: o.customerPhone ? String(o.customerPhone) : undefined,
      tableId: o.tableId ? String(o.tableId) : undefined,
      tableLabel: String(o.tableLabel || 'Mang đi'),
      items: itemsByOrder.get(String(o.code)) ?? itemsByOrder.get(String(o.id)) ?? [],
      subtotalAmount: toNum(o.subtotalAmount, toNum(o.totalAmount, 0)),
      discountAmount: toNum(o.discountAmount, 0),
      promotionId: o.promotionId ? String(o.promotionId) : undefined,
      promotionCode: o.promotionCode ? String(o.promotionCode) : undefined,
      totalAmount: toNum(o.totalAmount, 0),
      paymentMethod: (['Tiền mặt', 'Chuyển khoản', 'QR', 'Thẻ'].includes(
        String(o.paymentMethod)
      )
        ? String(o.paymentMethod)
        : 'Tiền mặt') as AppDataState['orders'][number]['paymentMethod'],
      cashReceived: toNum(o.cashReceived, toNum(o.totalAmount, 0)),
      changeAmount: toNum(o.changeAmount, 0),
      status: (['completed', 'preparing', 'cancelled', 'refunded'].includes(
        String(o.status)
      )
        ? String(o.status)
        : 'completed') as AppDataState['orders'][number]['status'],
      inventoryDeducted: toBool(o.inventoryDeducted),
      loyaltyApplied: toBool(o.loyaltyApplied),
      pointsEarned: toNum(o.pointsEarned, 0),
      note: o.note ? String(o.note) : undefined,
      cancelReason: o.cancelReason ? String(o.cancelReason) : undefined,
      refundReason: o.refundReason ? String(o.refundReason) : undefined,
      source: String(o.source) === 'sample' ? ('sample' as const) : ('live' as const),
    })).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  return next;
}
