/**
 * DRIP COFFEE — Google Apps Script Backend
 * File: Config.gs
 *
 * Cấu hình trung tâm cho cơ sở dữ liệu Google Sheets (21 bảng chuẩn hóa).
 * Khuyến nghị lưu SPREADSHEET_ID trong Script Properties thay vì commit công khai.
 */

var DRIP_CONFIG = {
  APP_NAME: 'DRIP COFFEE',
  API_VERSION: '1.0.0',
  LOCK_TIMEOUT_MS: 20000,
  SESSION_TTL_SECONDS: 28800, // 8 giờ
  DB_VERSION_PROP_KEY: 'DRIP_DB_VERSION',
  SPREADSHEET_ID_PROP_KEY: 'DRIP_SPREADSHEET_ID',
  // Fallback chỉ dùng khi chưa đặt trong Script Properties (thay bằng ID của bạn)
  FALLBACK_SPREADSHEET_ID: 'PASTE_YOUR_GOOGLE_SPREADSHEET_ID_HERE',
};

/**
 * Định nghĩa đầy đủ 21 sheets cùng cột ID, createdAt, updatedAt nhất quán.
 * Không tự động xóa dữ liệu nếu sheet đã tồn tại.
 */
var SHEET_SCHEMAS = {
  SETTINGS: [
    'id', 'key', 'value', 'description', 'createdAt', 'updatedAt'
  ],
  USERS: [
    'id', 'employeeId', 'username', 'email', 'displayName', 'role', 'status',
    'permissionsJson', 'passwordHash', 'passwordSalt', 'lastLoginAt',
    'createdAt', 'updatedAt'
  ],
  EMPLOYEES: [
    'id', 'code', 'name', 'phone', 'role', 'shiftLabel', 'onShift',
    'startDate', 'employmentStatus', 'source', 'createdAt', 'updatedAt'
  ],
  CATEGORIES: [
    'id', 'name', 'description', 'sortOrder', 'createdAt', 'updatedAt'
  ],
  PRODUCTS: [
    'id', 'code', 'name', 'categoryId', 'hasSizes', 'price', 'priceM', 'priceL',
    'imageUrl', 'description', 'isHidden', 'toppingIdsJson', 'createdAt', 'updatedAt'
  ],
  PRODUCT_SIZES: [
    'id', 'productId', 'sizeLabel', 'price', 'createdAt', 'updatedAt'
  ],
  TOPPINGS: [
    'id', 'name', 'price', 'isAvailable', 'createdAt', 'updatedAt'
  ],
  TABLES: [
    'id', 'name', 'area', 'capacity', 'status', 'activeOrderCode',
    'occupiedSince', 'source', 'createdAt', 'updatedAt'
  ],
  ORDERS: [
    'id', 'code', 'orderType', 'staffName', 'customerId', 'customerName',
    'customerPhone', 'tableId', 'tableLabel', 'subtotalAmount', 'discountAmount',
    'promotionId', 'promotionCode', 'totalAmount', 'paymentMethod',
    'cashReceived', 'changeAmount', 'status', 'inventoryDeducted',
    'loyaltyApplied', 'pointsEarned', 'note', 'cancelReason', 'refundReason',
    'source', 'createdAt', 'updatedAt'
  ],
  ORDER_ITEMS: [
    'id', 'orderId', 'orderCode', 'productId', 'productName', 'category',
    'sizeLabel', 'toppingsJson', 'note', 'quantity', 'unitPrice', 'lineTotal',
    'createdAt', 'updatedAt'
  ],
  PAYMENTS: [
    'id', 'idempotencyKey', 'orderId', 'orderCode', 'paymentMethod',
    'amount', 'cashReceived', 'changeAmount', 'status', 'actor', 'note',
    'createdAt', 'updatedAt'
  ],
  INGREDIENTS: [
    'id', 'sku', 'name', 'category', 'unit', 'stockQty', 'minThreshold',
    'unitCost', 'supplier', 'source', 'createdAt', 'updatedAt'
  ],
  RECIPES: [
    'id', 'productId', 'ingredientId', 'qtyPerUnit', 'sizeLabel',
    'createdAt', 'updatedAt'
  ],
  INVENTORY_TRANSACTIONS: [
    'id', 'itemId', 'itemName', 'type', 'quantityChange', 'unit', 'unitCost',
    'orderCode', 'note', 'actor', 'source', 'createdAt', 'updatedAt'
  ],
  SUPPLIERS: [
    'id', 'code', 'name', 'phone', 'address', 'contactPerson', 'note',
    'createdAt', 'updatedAt'
  ],
  PURCHASE_ORDERS: [
    'id', 'code', 'importDate', 'supplierId', 'supplierName', 'totalAmount',
    'importerName', 'note', 'status', 'stockApplied', 'confirmedAt',
    'confirmedBy', 'cancelReason', 'source', 'createdAt', 'updatedAt'
  ],
  PURCHASE_ORDER_ITEMS: [
    'id', 'purchaseOrderId', 'purchaseOrderCode', 'ingredientId', 'sku',
    'ingredientName', 'unit', 'quantity', 'unitCost', 'lineTotal',
    'createdAt', 'updatedAt'
  ],
  EXPENSES: [
    'id', 'code', 'title', 'category', 'amount', 'recordedBy', 'note',
    'isCogsRecorded', 'linkedPurchaseOrderCode', 'source',
    'createdAt', 'updatedAt'
  ],
  CUSTOMERS: [
    'id', 'code', 'name', 'phone', 'birthDate', 'note', 'points', 'source',
    'createdAt', 'updatedAt'
  ],
  LOYALTY_TRANSACTIONS: [
    'id', 'customerId', 'orderCode', 'delta', 'reason', 'actor',
    'createdAt', 'updatedAt'
  ],
  ACTIVITY_LOGS: [
    'id', 'type', 'title', 'detail', 'actor', 'source',
    'createdAt', 'updatedAt'
  ],
};

/**
 * Thứ tự khởi tạo 21 bảng.
 */
var SHEET_NAMES = Object.keys(SHEET_SCHEMAS);

/**
 * Lấy Spreadsheet ID ưu tiên từ Script Properties (bảo mật hơn hardcode).
 */
function getConfiguredSpreadsheetId() {
  var props = PropertiesService.getScriptProperties();
  var fromProps = props.getProperty(DRIP_CONFIG.SPREADSHEET_ID_PROP_KEY);
  if (fromProps && fromProps.trim()) {
    return fromProps.trim();
  }
  return DRIP_CONFIG.FALLBACK_SPREADSHEET_ID;
}
