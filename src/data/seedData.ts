import {
  ActivityLog,
  CustomerPromotion,
  CustomerRecord,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MembershipTierConfig,
  NotificationItem,
  OrderItem,
  OrderRecord,
  PaymentMethod,
  ProductCategory,
  PurchaseOrderRecord,
  StaffMember,
  StoreSettings,
  SupplierRecord,
  TableRecord,
  UserAccount,
  UserProfile,
} from '../types';

export const DEFAULT_AVATAR_URL =
  '/src/assets/images/avatar_cafe_manager_1798507925840.jpg';

export const DEFAULT_USER: UserProfile = {
  name: 'Nguyễn Sơn Tùng',
  role: 'Admin',
  email: 'nguyensontung030287@gmail.com',
  branch: 'Chi nhánh Quận 1',
  avatarUrl: DEFAULT_AVATAR_URL,
  accountId: 'acc-admin',
  username: 'admin',
  roleCode: 'admin',
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'DRIP COFFEE',
  slogan: 'THE CUP THAT CONNECTS US',
  phone: '0908 123 456',
  address: '42 Nguyễn Huệ, Bến Nghé, Quận 1, TP. HCM',
  currency: 'VND',
  showSampleData: true,
  theme: 'light',
};

export const PRODUCT_CATEGORY_MAP: Record<string, ProductCategory> = {
  'Cà phê sữa đá Sài Gòn': 'Cà phê pha máy',
  'Bạc xỉu kem muối': 'Cà phê pha máy',
  'Latte nóng': 'Cà phê pha máy',
  'Americano đá': 'Cà phê pha máy',
  'Espresso đôi': 'Cà phê pha máy',
  'Pour-Over V60 Cầu Đất': 'Pour-Over & Cold Brew',
  'Cold Brew cam sả': 'Pour-Over & Cold Brew',
  'Cold Brew nguyên bản': 'Pour-Over & Cold Brew',
  'Matcha Latte Uji': 'Trà & Matcha',
  'Trà đào cam sả': 'Trà & Matcha',
  'Trà Oolong nhãn': 'Trà & Matcha',
  'Croissant bơ Pháp': 'Bánh ngọt',
  'Tiramisu espresso': 'Bánh ngọt',
  'Bánh phô mai cháy': 'Bánh ngọt',
};

export function resolveProductCategory(productName: string): ProductCategory {
  if (PRODUCT_CATEGORY_MAP[productName]) {
    return PRODUCT_CATEGORY_MAP[productName];
  }
  const lower = productName.toLowerCase();
  if (lower.includes('pour') || lower.includes('cold brew') || lower.includes('v60')) {
    return 'Pour-Over & Cold Brew';
  }
  if (lower.includes('trà') || lower.includes('matcha')) {
    return 'Trà & Matcha';
  }
  if (
    lower.includes('croissant') ||
    lower.includes('tiramisu') ||
    lower.includes('bánh')
  ) {
    return 'Bánh ngọt';
  }
  return 'Cà phê pha máy';
}

const SAMPLE_MENU_POOL: OrderItem[] = [
  {
    productName: 'Cà phê sữa đá Sài Gòn',
    category: 'Cà phê pha máy',
    quantity: 1,
    unitPrice: 39000,
  },
  {
    productName: 'Pour-Over V60 Cầu Đất',
    category: 'Pour-Over & Cold Brew',
    quantity: 1,
    unitPrice: 65000,
  },
  {
    productName: 'Cold Brew cam sả',
    category: 'Pour-Over & Cold Brew',
    quantity: 1,
    unitPrice: 55000,
  },
  {
    productName: 'Bạc xỉu kem muối',
    category: 'Cà phê pha máy',
    quantity: 1,
    unitPrice: 45000,
  },
  {
    productName: 'Latte nóng',
    category: 'Cà phê pha máy',
    quantity: 1,
    unitPrice: 52000,
  },
  {
    productName: 'Americano đá',
    category: 'Cà phê pha máy',
    quantity: 1,
    unitPrice: 42000,
  },
  {
    productName: 'Matcha Latte Uji',
    category: 'Trà & Matcha',
    quantity: 1,
    unitPrice: 58000,
  },
  {
    productName: 'Trà đào cam sả',
    category: 'Trà & Matcha',
    quantity: 1,
    unitPrice: 49000,
  },
  {
    productName: 'Trà Oolong nhãn',
    category: 'Trà & Matcha',
    quantity: 1,
    unitPrice: 52000,
  },
  {
    productName: 'Croissant bơ Pháp',
    category: 'Bánh ngọt',
    quantity: 1,
    unitPrice: 38000,
  },
  {
    productName: 'Tiramisu espresso',
    category: 'Bánh ngọt',
    quantity: 1,
    unitPrice: 48000,
  },
  {
    productName: 'Bánh phô mai cháy',
    category: 'Bánh ngọt',
    quantity: 1,
    unitPrice: 54000,
  },
];

// Slightly weighted pick indices so Top 10 best-sellers have natural spread
const MENU_WEIGHT_POOL = [
  0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 6, 6, 7, 7, 8, 9, 9, 10, 11,
];

const CUSTOMER_NAMES = [
  'Khách lẻ',
  'Minh Anh',
  'Hoàng Nam',
  'Thu Hà',
  'Đức Duy',
  'Phương Linh',
  'Quốc Bảo',
  'Thanh Trúc',
  'Gia Huy',
  'Khánh Vy',
];

const TABLE_LABELS = [
  'Mang đi',
  'Bàn 01',
  'Bàn 02',
  'Bàn 03',
  'Bàn 04',
  'Bàn 05',
  'Bàn 06',
  'Sân vườn 01',
  'Sân vườn 02',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Chuyển khoản',
  'Tiền mặt',
  'Chuyển khoản',
  'Thẻ',
  'Tiền mặt',
];

const SAMPLE_STAFF_NAMES = [
  'Nguyễn Sơn Tùng',
  'Trần Minh Thư',
  'Lê Hoàng Khang',
  'Phạm Gia Bảo',
  'Võ Ngọc Hân',
];

/**
 * Deterministic pseudo-random helper so sample data stays consistent per seed reset.
 */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function createSampleOrders(now: Date = new Date()): OrderRecord[] {
  const orders: OrderRecord[] = [];
  let seq = 1000;

  // Recent 30 days: full daily density
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const dayDate = new Date(now);
    dayDate.setDate(now.getDate() - daysAgo);

    const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
    const baseCount = isWeekend ? 8 : 5;
    const variance = Math.floor(seededRandom(daysAgo + 11) * 4);
    const count = baseCount + variance;

    for (let i = 0; i < count; i++) {
      seq += 1;
      const seed = daysAgo * 100 + i * 7 + 3;
      const hour = Math.min(21, 7 + Math.floor((i / count) * 14));
      const minute = Math.floor(seededRandom(seed) * 58);

      const orderTime = new Date(dayDate);
      orderTime.setHours(hour, minute, 0, 0);

      if (daysAgo === 0 && orderTime.getTime() > now.getTime()) {
        orderTime.setTime(now.getTime() - (count - i) * 14 * 60_000);
      }

      const itemCount = 1 + Math.floor(seededRandom(seed + 19) * 3);
      const items: OrderItem[] = [];
      let totalAmount = 0;

      for (let j = 0; j < itemCount; j++) {
        const wIdx = Math.floor(
          seededRandom(seed + j * 13 + 5) * MENU_WEIGHT_POOL.length
        );
        const template = SAMPLE_MENU_POOL[MENU_WEIGHT_POOL[wIdx]];
        const qty = seededRandom(seed + j * 29) > 0.72 ? 2 : 1;
        items.push({
          productName: template.productName,
          category: template.category,
          quantity: qty,
          unitPrice: template.unitPrice,
        });
        totalAmount += template.unitPrice * qty;
      }

      const customerName =
        CUSTOMER_NAMES[Math.floor(seededRandom(seed + 41) * CUSTOMER_NAMES.length)];
      const tableLabel =
        TABLE_LABELS[Math.floor(seededRandom(seed + 53) * TABLE_LABELS.length)];
      const paymentMethod =
        PAYMENT_METHODS[Math.floor(seededRandom(seed + 67) * PAYMENT_METHODS.length)];

      let status: OrderRecord['status'] = 'completed';
      if (daysAgo === 0 && i >= count - 2) {
        status = 'preparing';
      } else if (seededRandom(seed + 83) > 0.94) {
        status = 'cancelled';
      }

      const dStr = `${String(orderTime.getDate()).padStart(2, '0')}${String(
        orderTime.getMonth() + 1
      ).padStart(2, '0')}`;
      const staffName =
        SAMPLE_STAFF_NAMES[
          Math.floor(seededRandom(seed + 97) * SAMPLE_STAFF_NAMES.length)
        ];
      const cashReceived =
        paymentMethod === 'Tiền mặt'
          ? Math.ceil(totalAmount / 50000) * 50000
          : totalAmount;
      const changeAmount =
        paymentMethod === 'Tiền mặt' ? Math.max(0, cashReceived - totalAmount) : 0;
      const cancelReason =
        status === 'cancelled' ? 'Khách đổi món tại quầy' : undefined;

      orders.push({
        id: `sample-ord-${seq}`,
        code: `DC-${dStr}-${seq}`,
        createdAt: orderTime.toISOString(),
        staffName,
        customerName,
        tableLabel,
        items,
        subtotalAmount: totalAmount,
        discountAmount: 0,
        totalAmount,
        paymentMethod,
        cashReceived,
        changeAmount,
        status,
        source: 'sample',
        note: cancelReason,
        cancelReason,
        history: [
          {
            id: `hist-${seq}-1`,
            action: 'created',
            timestamp: orderTime.toISOString(),
            actor: staffName,
            detail: `Khởi tạo đơn hàng ${tableLabel} (${items.reduce((s, it) => s + it.quantity, 0)} món)`,
          },
          ...(status === 'completed'
            ? [
                {
                  id: `hist-${seq}-2`,
                  action: 'paid' as const,
                  timestamp: new Date(orderTime.getTime() + 120_000).toISOString(),
                  actor: staffName,
                  detail: `Thanh toán ${paymentMethod} · ${totalAmount.toLocaleString('vi-VN')} ₫`,
                },
              ]
            : status === 'cancelled'
            ? [
                {
                  id: `hist-${seq}-2`,
                  action: 'cancelled' as const,
                  timestamp: new Date(orderTime.getTime() + 180_000).toISOString(),
                  actor: staffName,
                  detail: 'Hủy đơn hàng',
                  reason: cancelReason,
                },
              ]
            : []),
        ],
      });
    }
  }

  // Historical 5 prior months (days 31..180) so monthly & last-month charts have genuine depth
  for (let daysAgo = 30; daysAgo <= 179; daysAgo += 1) {
    // Sample ~2 orders per day in historical range for clean performance and realistic totals
    const dayDate = new Date(now);
    dayDate.setDate(now.getDate() - daysAgo);
    const ordersInDay = 2 + Math.floor(seededRandom(daysAgo + 301) * 3);

    for (let i = 0; i < ordersInDay; i++) {
      seq += 1;
      const seed = daysAgo * 73 + i * 17 + 19;
      const orderTime = new Date(dayDate);
      orderTime.setHours(8 + i * 3, Math.floor(seededRandom(seed) * 55), 0, 0);

      const itemCount = 1 + Math.floor(seededRandom(seed + 9) * 3);
      const items: OrderItem[] = [];
      let totalAmount = 0;

      for (let j = 0; j < itemCount; j++) {
        const wIdx = Math.floor(
          seededRandom(seed + j * 11 + 7) * MENU_WEIGHT_POOL.length
        );
        const template = SAMPLE_MENU_POOL[MENU_WEIGHT_POOL[wIdx]];
        const qty = seededRandom(seed + j * 23) > 0.65 ? 2 : 1;
        items.push({
          productName: template.productName,
          category: template.category,
          quantity: qty,
          unitPrice: template.unitPrice,
        });
        totalAmount += template.unitPrice * qty;
      }

      const dStr = `${String(orderTime.getDate()).padStart(2, '0')}${String(
        orderTime.getMonth() + 1
      ).padStart(2, '0')}`;
      const staffName =
        SAMPLE_STAFF_NAMES[
          Math.floor(seededRandom(seed + 89) * SAMPLE_STAFF_NAMES.length)
        ];
      const paymentMethod =
        PAYMENT_METHODS[Math.floor(seededRandom(seed + 61) * PAYMENT_METHODS.length)];
      const status: OrderRecord['status'] =
        seededRandom(seed + 79) > 0.95 ? 'cancelled' : 'completed';
      const cashReceived =
        paymentMethod === 'Tiền mặt'
          ? Math.ceil(totalAmount / 50000) * 50000
          : totalAmount;
      const changeAmount =
        paymentMethod === 'Tiền mặt' ? Math.max(0, cashReceived - totalAmount) : 0;

      orders.push({
        id: `sample-ord-h-${seq}`,
        code: `DC-${dStr}-${seq}`,
        createdAt: orderTime.toISOString(),
        staffName,
        customerName:
          CUSTOMER_NAMES[Math.floor(seededRandom(seed + 43) * CUSTOMER_NAMES.length)],
        tableLabel:
          TABLE_LABELS[Math.floor(seededRandom(seed + 59) * TABLE_LABELS.length)],
        items,
        subtotalAmount: totalAmount,
        discountAmount: 0,
        totalAmount,
        paymentMethod,
        cashReceived,
        changeAmount,
        status,
        source: 'sample',
        cancelReason: status === 'cancelled' ? 'Hủy theo yêu cầu khách' : undefined,
        history: [
          {
            id: `hist-h-${seq}-1`,
            action: 'created',
            timestamp: orderTime.toISOString(),
            actor: staffName,
            detail: 'Khởi tạo đơn hàng',
          },
          {
            id: `hist-h-${seq}-2`,
            action: status === 'cancelled' ? 'cancelled' : 'paid',
            timestamp: new Date(orderTime.getTime() + 120_000).toISOString(),
            actor: staffName,
            detail:
              status === 'cancelled'
                ? 'Hủy đơn hàng'
                : `Thanh toán ${paymentMethod} · ${totalAmount.toLocaleString('vi-VN')} ₫`,
            reason: status === 'cancelled' ? 'Hủy theo yêu cầu khách' : undefined,
          },
        ],
      });
    }
  }

  return orders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function createSampleExpenses(now: Date = new Date()): ExpenseRecord[] {
  const recentTemplates: Array<{
    code: string;
    title: string;
    category: ExpenseRecord['category'];
    amount: number;
    daysAgo: number;
    recordedBy: string;
    note?: string;
    isCogsRecorded?: boolean;
  }> = [
    {
      code: 'PC-2612-001',
      title: 'Nhập hạt Arabica Cầu Đất (10kg)',
      category: 'Nguyên vật liệu',
      amount: 3200000,
      daysAgo: 2,
      recordedBy: 'Nguyễn Sơn Tùng',
      note: 'Thanh toán chuyển khoản cho Xưởng rang Cầu Đất',
      isCogsRecorded: false,
    },
    {
      code: 'PC-2412-002',
      title: 'Sữa tươi thanh trùng Dalatmilk',
      category: 'Nguyên vật liệu',
      amount: 1450000,
      daysAgo: 4,
      recordedBy: 'Trần Minh Thư',
      note: 'Giao đợt giữa tuần',
      isCogsRecorded: false,
    },
    {
      code: 'PC-2112-003',
      title: 'Hóa đơn tiền điện kinh doanh kỳ đầu tháng',
      category: 'Tiền điện',
      amount: 2150000,
      daysAgo: 7,
      recordedBy: 'Nguyễn Sơn Tùng',
    },
    {
      code: 'PC-1812-004',
      title: 'Hóa đơn tiền nước sinh hoạt & pha chế',
      category: 'Tiền nước',
      amount: 480000,
      daysAgo: 10,
      recordedBy: 'Nguyễn Sơn Tùng',
    },
    {
      code: 'PC-1612-005',
      title: 'Cước Internet cáp quang & Wi-Fi khách',
      category: 'Internet',
      amount: 420000,
      daysAgo: 11,
      recordedBy: 'Nguyễn Sơn Tùng',
    },
    {
      code: 'PC-1512-006',
      title: 'Tạm ứng lương ca pha chế tuần 2',
      category: 'Lương nhân viên',
      amount: 3800000,
      daysAgo: 12,
      recordedBy: 'Nguyễn Sơn Tùng',
    },
    {
      code: 'PC-1212-007',
      title: 'Bảo trì máy pha Espresso & thay ron grouphead',
      category: 'Sửa chữa',
      amount: 850000,
      daysAgo: 16,
      recordedBy: 'Trần Minh Thư',
      note: 'Bảo dưỡng định kỳ hàng tháng',
    },
    {
      code: 'PC-0812-008',
      title: 'Tiền thuê mặt bằng tháng này',
      category: 'Tiền thuê mặt bằng',
      amount: 12000000,
      daysAgo: 20,
      recordedBy: 'Nguyễn Sơn Tùng',
    },
    {
      code: 'PC-0412-009',
      title: 'Đá viên tinh khiết & vật tư vệ sinh quầy',
      category: 'Chi phí khác',
      amount: 640000,
      daysAgo: 24,
      recordedBy: 'Lê Hoàng Khang',
    },
  ];

  const records: ExpenseRecord[] = recentTemplates.map((item, idx) => {
    const dt = new Date(now);
    dt.setDate(now.getDate() - item.daysAgo);
    dt.setHours(9 + (idx % 6), 15, 0, 0);
    return {
      id: `sample-exp-${idx + 1}`,
      code: item.code,
      title: item.title,
      category: item.category,
      amount: item.amount,
      recordedBy: item.recordedBy,
      note: item.note,
      isCogsRecorded: item.isCogsRecorded,
      createdAt: dt.toISOString(),
      source: 'sample',
    };
  });

  // Historical monthly expenses (1..5 months ago)
  for (let m = 1; m <= 5; m++) {
    const baseDate = new Date(now.getFullYear(), now.getMonth() - m, 12, 10, 0, 0);
    const mo = String(baseDate.getMonth() + 1).padStart(2, '0');
    const items: Array<{
      title: string;
      category: ExpenseRecord['category'];
      amount: number;
      day: number;
    }> = [
      {
        title: `Nhập nguyên liệu đợt 1 tháng ${baseDate.getMonth() + 1}`,
        category: 'Nguyên vật liệu',
        amount: 5400000 + m * 250000,
        day: 5,
      },
      {
        title: `Tiền thuê mặt bằng tháng ${baseDate.getMonth() + 1}`,
        category: 'Tiền thuê mặt bằng',
        amount: 12000000,
        day: 8,
      },
      {
        title: `Tiền điện tháng ${baseDate.getMonth() + 1}`,
        category: 'Tiền điện',
        amount: 2100000 + (m % 2) * 280000,
        day: 14,
      },
      {
        title: `Lương ca làm việc tháng ${baseDate.getMonth() + 1}`,
        category: 'Lương nhân viên',
        amount: 4800000 + (m % 3) * 400000,
        day: 25,
      },
    ];

    items.forEach((it, idx) => {
      const dt = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        it.day,
        10 + idx,
        0,
        0
      );
      records.push({
        id: `sample-exp-m${m}-${idx + 1}`,
        code: `PC-${mo}-${String(idx + 1).padStart(3, '0')}`,
        title: it.title,
        category: it.category,
        amount: it.amount,
        recordedBy: 'Nguyễn Sơn Tùng',
        createdAt: dt.toISOString(),
        source: 'sample',
      });
    });
  }

  return records.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function createSampleTables(now: Date = new Date()): TableRecord[] {
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();
  return [
    {
      id: 'tbl-01',
      name: 'Bàn 01',
      area: 'Tầng trệt',
      capacity: 2,
      status: 'occupied',
      occupiedSince: minsAgo(35),
      source: 'sample',
    },
    {
      id: 'tbl-02',
      name: 'Bàn 02',
      area: 'Tầng trệt',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-03',
      name: 'Bàn 03',
      area: 'Tầng trệt',
      capacity: 4,
      status: 'awaiting_payment',
      occupiedSince: minsAgo(68),
      source: 'sample',
    },
    {
      id: 'tbl-04',
      name: 'Bàn 04',
      area: 'Tầng trệt',
      capacity: 2,
      status: 'occupied',
      occupiedSince: minsAgo(22),
      source: 'sample',
    },
    {
      id: 'tbl-05',
      name: 'Bàn 05',
      area: 'Tầng trệt',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-06',
      name: 'Bàn 06',
      area: 'Ban công',
      capacity: 6,
      status: 'reserved',
      source: 'sample',
    },
    {
      id: 'tbl-07',
      name: 'Bàn 07',
      area: 'Ban công',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-08',
      name: 'Bàn 08',
      area: 'Ban công',
      capacity: 2,
      status: 'occupied',
      occupiedSince: minsAgo(15),
      source: 'sample',
    },
    {
      id: 'tbl-09',
      name: 'Bàn 09',
      area: 'Ban công',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-10',
      name: 'Bàn 10',
      area: 'Ban công',
      capacity: 4,
      status: 'reserved',
      source: 'sample',
    },
    {
      id: 'tbl-11',
      name: 'Bàn 11',
      area: 'Sân vườn',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-12',
      name: 'Bàn 12',
      area: 'Sân vườn',
      capacity: 6,
      status: 'awaiting_payment',
      occupiedSince: minsAgo(84),
      source: 'sample',
    },
    {
      id: 'tbl-13',
      name: 'Bàn 13',
      area: 'Sân vườn',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-14',
      name: 'Bàn 14',
      area: 'Sân vườn',
      capacity: 2,
      status: 'available',
      source: 'sample',
    },
    {
      id: 'tbl-15',
      name: 'Bàn 15',
      area: 'Sân vườn',
      capacity: 4,
      status: 'available',
      source: 'sample',
    },
  ];
}

export function createSampleInventory(now: Date = new Date()): InventoryItem[] {
  const iso = now.toISOString();
  return [
    {
      id: 'inv-caphe',
      sku: 'NL-CP-01',
      name: 'Cà phê',
      category: 'Cà phê & Trà',
      unit: 'g',
      stockQty: 4500,
      minThreshold: 1500,
      unitCost: 320,
      supplier: 'Xưởng rang Cầu Đất',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-suadac',
      sku: 'NL-SD-01',
      name: 'Sữa đặc',
      category: 'Sữa & Kem',
      unit: 'ml',
      stockQty: 6000,
      minThreshold: 2000,
      unitCost: 70,
      supplier: 'Phân phối sữa Phương Nam',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-suatuoi',
      sku: 'NL-ST-01',
      name: 'Sữa tươi',
      category: 'Sữa & Kem',
      unit: 'ml',
      stockQty: 8000,
      minThreshold: 3000,
      unitCost: 38,
      supplier: 'Dalatmilk',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-cacao',
      sku: 'NL-CC-01',
      name: 'Bột cacao',
      category: 'Cà phê & Trà',
      unit: 'g',
      stockQty: 2000,
      minThreshold: 500,
      unitCost: 260,
      supplier: 'Nguyên liệu pha chế Việt',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-matcha',
      sku: 'NL-MC-01',
      name: 'Matcha',
      category: 'Cà phê & Trà',
      unit: 'g',
      stockQty: 850,
      minThreshold: 300,
      unitCost: 1400,
      supplier: 'Trà Nhật Uji',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-tra',
      sku: 'NL-TR-01',
      name: 'Trà',
      category: 'Cà phê & Trà',
      unit: 'g',
      stockQty: 3200,
      minThreshold: 1000,
      unitCost: 420,
      supplier: 'Trà Bảo Lộc',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-duong',
      sku: 'NL-DG-01',
      name: 'Đường',
      category: 'Khác',
      unit: 'g',
      stockQty: 5000,
      minThreshold: 1500,
      unitCost: 28,
      supplier: 'Đường Biên Hòa',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-tranchau',
      sku: 'NL-TC-01',
      name: 'Trân châu',
      category: 'Topping & Syrup',
      unit: 'g',
      stockQty: 2400,
      minThreshold: 1000,
      unitCost: 95,
      supplier: 'Topping Đài Loan',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-kemtrung',
      sku: 'NL-KT-01',
      name: 'Kem trứng',
      category: 'Sữa & Kem',
      unit: 'ml',
      stockQty: 1200,
      minThreshold: 500,
      unitCost: 160,
      supplier: 'Chế biến nội bộ',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-kemmuoi',
      sku: 'NL-KM-01',
      name: 'Kem muối',
      category: 'Sữa & Kem',
      unit: 'ml',
      stockQty: 350,
      minThreshold: 500,
      unitCost: 145,
      supplier: 'Chế biến nội bộ',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-syrup',
      sku: 'NL-SR-01',
      name: 'Syrup',
      category: 'Topping & Syrup',
      unit: 'ml',
      stockQty: 2100,
      minThreshold: 700,
      unitCost: 280,
      supplier: 'Monin Việt Nam',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-dao',
      sku: 'NL-DA-01',
      name: 'Đào',
      category: 'Trái cây',
      unit: 'g',
      stockQty: 1800,
      minThreshold: 600,
      unitCost: 110,
      supplier: 'Nông sản Đà Lạt',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-cam',
      sku: 'NL-CA-01',
      name: 'Cam',
      category: 'Trái cây',
      unit: 'g',
      stockQty: 3500,
      minThreshold: 1000,
      unitCost: 45,
      supplier: 'Nông sản Đà Lạt',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-dua',
      sku: 'NL-DU-01',
      name: 'Dứa',
      category: 'Trái cây',
      unit: 'g',
      stockQty: 2800,
      minThreshold: 800,
      unitCost: 35,
      supplier: 'Nông sản miền Tây',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-dau',
      sku: 'NL-DV-01',
      name: 'Dâu',
      category: 'Trái cây',
      unit: 'g',
      stockQty: 900,
      minThreshold: 500,
      unitCost: 220,
      supplier: 'Nông sản Đà Lạt',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-vietquat',
      sku: 'NL-VQ-01',
      name: 'Việt quất',
      category: 'Trái cây',
      unit: 'g',
      stockQty: 0,
      minThreshold: 400,
      unitCost: 380,
      supplier: 'Thực phẩm nhập khẩu',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-lynhua',
      sku: 'BB-LY-01',
      name: 'Ly nhựa',
      category: 'Bao bì',
      unit: 'cái',
      stockQty: 420,
      minThreshold: 150,
      unitCost: 1100,
      supplier: 'Bao bì Hoàng Gia',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-naply',
      sku: 'BB-NL-01',
      name: 'Nắp ly',
      category: 'Bao bì',
      unit: 'cái',
      stockQty: 450,
      minThreshold: 150,
      unitCost: 450,
      supplier: 'Bao bì Hoàng Gia',
      updatedAt: iso,
      source: 'sample',
    },
    {
      id: 'inv-onghut',
      sku: 'BB-OH-01',
      name: 'Ống hút',
      category: 'Bao bì',
      unit: 'cái',
      stockQty: 680,
      minThreshold: 200,
      unitCost: 180,
      supplier: 'Bao bì Hoàng Gia',
      updatedAt: iso,
      source: 'sample',
    },
  ];
}

export function createSampleInventoryTransactions(
  now: Date = new Date()
): InventoryTransaction[] {
  const hoursAgo = (h: number) =>
    new Date(now.getTime() - h * 3_600_000).toISOString();
  return [
    {
      id: 'invtx-01',
      itemId: 'inv-caphe',
      itemName: 'Cà phê',
      type: 'import',
      quantityChange: 5000,
      unit: 'g',
      unitCost: 320,
      createdAt: hoursAgo(26),
      note: 'Nhập hạt cà phê đầu tuần từ xưởng rang',
      actor: 'Nguyễn Sơn Tùng',
      source: 'sample',
    },
    {
      id: 'invtx-02',
      itemId: 'inv-suatuoi',
      itemName: 'Sữa tươi',
      type: 'export',
      quantityChange: -2000,
      unit: 'ml',
      unitCost: 38,
      createdAt: hoursAgo(5),
      note: 'Xuất quầy pha chế ca sáng',
      actor: 'Trần Minh Thư',
      source: 'sample',
    },
    {
      id: 'invtx-03',
      itemId: 'inv-lynhua',
      itemName: 'Ly nhựa',
      type: 'import',
      quantityChange: 500,
      unit: 'cái',
      unitCost: 1100,
      createdAt: hoursAgo(50),
      note: 'Bổ sung bao bì định kỳ',
      actor: 'Nguyễn Sơn Tùng',
      source: 'sample',
    },
  ];
}

export function createSampleStaff(): StaffMember[] {
  return [
    {
      id: 'stf-01',
      code: 'NV-001',
      name: 'Nguyễn Sơn Tùng',
      role: 'Chủ quán',
      shiftLabel: 'Ca sáng (07:00 – 15:00)',
      checkInTime: '06:52',
      onShift: true,
      phone: '0908 123 456',
      startDate: '2023-05-10',
      employmentStatus: 'active',
      source: 'sample',
    },
    {
      id: 'stf-02',
      code: 'NV-002',
      name: 'Trần Minh Thư',
      role: 'Quản lý',
      shiftLabel: 'Ca sáng (07:00 – 15:00)',
      checkInTime: '06:58',
      onShift: true,
      phone: '0909 234 567',
      startDate: '2023-11-02',
      employmentStatus: 'active',
      source: 'sample',
    },
    {
      id: 'stf-03',
      code: 'NV-003',
      name: 'Lê Hoàng Khang',
      role: 'Thu ngân',
      shiftLabel: 'Ca chiều (12:00 – 20:00)',
      checkInTime: '11:55',
      onShift: true,
      phone: '0912 345 678',
      startDate: '2024-03-15',
      employmentStatus: 'active',
      source: 'sample',
    },
    {
      id: 'stf-04',
      code: 'NV-004',
      name: 'Phạm Gia Bảo',
      role: 'Phục vụ',
      shiftLabel: 'Ca chiều (12:00 – 20:00)',
      checkInTime: '12:02',
      onShift: true,
      phone: '0938 456 789',
      startDate: '2024-08-01',
      employmentStatus: 'active',
      source: 'sample',
    },
    {
      id: 'stf-05',
      code: 'NV-005',
      name: 'Võ Ngọc Hân',
      role: 'Pha chế',
      shiftLabel: 'Ca tối (15:00 – 22:30)',
      onShift: false,
      phone: '0977 567 890',
      startDate: '2025-01-12',
      employmentStatus: 'active',
      source: 'sample',
    },
    {
      id: 'stf-06',
      code: 'NV-006',
      name: 'Đặng Quốc Huy',
      role: 'Phục vụ',
      shiftLabel: 'Ca tối (15:00 – 22:30)',
      onShift: false,
      phone: '0966 678 901',
      startDate: '2025-06-20',
      employmentStatus: 'on_leave',
      source: 'sample',
    },
  ];
}

export function createInitialAccounts(now: Date = new Date()): UserAccount[] {
  const iso = now.toISOString();
  return [
    {
      id: 'acc-admin',
      staffId: 'stf-01',
      username: 'admin',
      email: 'nguyensontung030287@gmail.com',
      displayName: 'Nguyễn Sơn Tùng',
      role: 'admin',
      status: 'active',
      permissions: [
        'dashboard',
        'pos',
        'tables',
        'menu',
        'orders',
        'inventory',
        'imports',
        'expenses',
        'customers',
        'staff',
        'reports',
        'settings',
      ],
      passwordHash: '',
      passwordSalt: '',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'acc-manager',
      staffId: 'stf-02',
      username: 'quanly',
      email: 'quanly@dripcoffee.vn',
      displayName: 'Trần Minh Thư',
      role: 'manager',
      status: 'active',
      permissions: [
        'dashboard',
        'pos',
        'tables',
        'menu',
        'orders',
        'inventory',
        'imports',
        'expenses',
        'customers',
        'staff',
        'reports',
      ],
      passwordHash: '',
      passwordSalt: '',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'acc-cashier',
      staffId: 'stf-03',
      username: 'thungan',
      email: 'thungan@dripcoffee.vn',
      displayName: 'Lê Hoàng Khang',
      role: 'cashier',
      status: 'active',
      permissions: ['pos', 'tables', 'orders'],
      passwordHash: '',
      passwordSalt: '',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'acc-staff',
      staffId: 'stf-04',
      username: 'nhanvien',
      email: 'nhanvien@dripcoffee.vn',
      displayName: 'Phạm Gia Bảo',
      role: 'staff',
      status: 'active',
      permissions: ['pos', 'tables'],
      passwordHash: '',
      passwordSalt: '',
      createdAt: iso,
      updatedAt: iso,
    },
  ];
}

export function createSampleActivities(now: Date = new Date()): ActivityLog[] {
  const minsAgo = (m: number) =>
    new Date(now.getTime() - m * 60_000).toISOString();
  return [
    {
      id: 'act-01',
      type: 'order',
      title: 'Đơn hàng mới tại Bàn 04',
      detail: 'Pour-Over V60 Cầu Đất & Croissant bơ Pháp · 103.000 ₫',
      createdAt: minsAgo(12),
      source: 'sample',
    },
    {
      id: 'act-02',
      type: 'inventory',
      title: 'Xuất kho pha chế ca sáng',
      detail: 'Hạt Arabica Cầu Đất (-1,6 kg) cho quầy Pour-Over',
      createdAt: minsAgo(48),
      source: 'sample',
    },
    {
      id: 'act-03',
      type: 'staff',
      title: 'Nhân viên vào ca chiều',
      detail: 'Lê Hoàng Khang (Thu ngân) và Phạm Gia Bảo (Phục vụ) đã điểm danh',
      createdAt: minsAgo(110),
      source: 'sample',
    },
    {
      id: 'act-04',
      type: 'expense',
      title: 'Ghi nhận chi phí nguyên liệu',
      detail: 'Nhập hạt Arabica Cầu Đất (10kg) · 3.200.000 ₫',
      createdAt: minsAgo(240),
      source: 'sample',
    },
    {
      id: 'act-05',
      type: 'table',
      title: 'Đặt bàn trước khu Ban công',
      detail: 'Bàn 05 được giữ chỗ cho nhóm 4 khách lúc 19:00',
      createdAt: minsAgo(360),
      source: 'sample',
    },
  ];
}

export function createSampleNotifications(
  now: Date = new Date()
): NotificationItem[] {
  const makeTime = (minutesAgo: number) =>
    new Date(now.getTime() - minutesAgo * 60_000).toISOString();

  return [
    {
      id: 'notif-sample-1',
      title: 'Dữ liệu mẫu đã sẵn sàng',
      message:
        'Hệ thống đang hiển thị dữ liệu mẫu để minh họa Dashboard. Bạn có thể ẩn hoặc xóa dữ liệu mẫu bất kỳ lúc nào trong trang Cài đặt.',
      createdAt: makeTime(8),
      read: false,
      category: 'system',
      source: 'sample',
    },
    {
      id: 'notif-sample-2',
      title: 'Cảnh báo nguyên liệu sắp hết',
      message:
        'Hạt Arabica Cầu Đất (2,4 kg), Sữa tươi Dalatmilk (8 lít), Kem béo thực vật (hết hàng).',
      createdAt: makeTime(42),
      read: false,
      category: 'inventory',
      source: 'sample',
    },
    {
      id: 'notif-sample-3',
      title: 'Đơn hàng mới tại Bàn 04',
      message: 'Pour-Over V60 Cầu Đất và Croissant bơ Pháp đang được chuẩn bị.',
      createdAt: makeTime(95),
      read: true,
      category: 'order',
      source: 'sample',
    },
  ];
}

export function createInitialSuppliers(now: Date = new Date()): SupplierRecord[] {
  const iso = now.toISOString();
  return [
    {
      id: 'sup-caudat',
      code: 'NCC-01',
      name: 'Xưởng rang Cầu Đất',
      phone: '0909 111 222',
      address: 'Xã Trạm Hành, TP. Đà Lạt, Lâm Đồng',
      contactPerson: 'Anh Minh Quân',
      note: 'Giao hạt Arabica & Robusta sáng Thứ 2 hàng tuần',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-phuongnam',
      code: 'NCC-02',
      name: 'Phân phối sữa Phương Nam',
      phone: '0913 222 333',
      address: '128 Nguyễn Trãi, Quận 5, TP. HCM',
      contactPerson: 'Chị Thu Thảo',
      note: 'Sữa đặc & nguyên liệu pha chế sỉ',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-dalatmilk',
      code: 'NCC-03',
      name: 'Dalatmilk',
      phone: '028 3899 4455',
      address: '54 Phan Xích Long, Phú Nhuận, TP. HCM',
      contactPerson: 'Anh Quốc Dũng',
      note: 'Sữa tươi thanh trùng hạn sử dụng mới',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-baoloc',
      code: 'NCC-04',
      name: 'Trà Bảo Lộc',
      phone: '0908 334 455',
      address: '89 Trần Phú, TP. Bảo Lộc, Lâm Đồng',
      contactPerson: 'Chị Ngọc Lan',
      note: 'Trà đen, trà xanh và Oolong',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-uji',
      code: 'NCC-05',
      name: 'Trà Nhật Uji',
      phone: '0903 556 677',
      address: '215 Điện Biên Phủ, Bình Thạnh, TP. HCM',
      contactPerson: 'Anh Kenji Trần',
      note: 'Bột Matcha nhập khẩu chính ngạch',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-monin',
      code: 'NCC-06',
      name: 'Monin Việt Nam',
      phone: '028 3911 8899',
      address: '72 Nguyễn Thị Minh Khai, Quận 3, TP. HCM',
      contactPerson: 'Chị Bảo Trâm',
      note: 'Syrup & sốt pha chế các vị',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-nongsan',
      code: 'NCC-07',
      name: 'Nông sản Đà Lạt',
      phone: '0977 445 566',
      address: 'Chợ đầu mối Thủ Đức, TP. HCM',
      contactPerson: 'Cô Bảy Hương',
      note: 'Đào, cam, dâu tươi giao theo đơn ngày',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sup-baobi',
      code: 'NCC-08',
      name: 'Bao bì Hoàng Gia',
      phone: '0938 667 788',
      address: '302 Kinh Dương Vương, Bình Tân, TP. HCM',
      contactPerson: 'Anh Hoàng Sơn',
      note: 'Ly nhựa, nắp ly, ống hút giá sỉ theo thùng',
      createdAt: iso,
      updatedAt: iso,
    },
  ];
}

export function createSamplePurchaseOrders(
  now: Date = new Date()
): PurchaseOrderRecord[] {
  const twoDaysAgo = new Date(now.getTime() - 2 * 86_400_000).toISOString();
  const todayIso = now.toISOString();

  return [
    {
      id: 'po-sample-01',
      code: 'PN-SAMPLE-001',
      importDate: twoDaysAgo,
      supplierId: 'sup-caudat',
      supplierName: 'Xưởng rang Cầu Đất',
      items: [
        {
          ingredientId: 'inv-caphe',
          sku: 'NL-CP-01',
          ingredientName: 'Cà phê',
          unit: 'g',
          quantity: 5000,
          unitCost: 320,
          lineTotal: 1600000,
        },
      ],
      totalAmount: 1600000,
      importerName: 'Nguyễn Sơn Tùng',
      note: 'Phiếu mẫu đã nhập kho từ đầu tuần (đã ghi nhận trong tồn kho)',
      status: 'confirmed',
      stockApplied: true,
      confirmedAt: twoDaysAgo,
      confirmedBy: 'Nguyễn Sơn Tùng',
      history: [
        {
          id: 'poh-s1-1',
          action: 'created',
          timestamp: twoDaysAgo,
          actor: 'Nguyễn Sơn Tùng',
          detail: 'Tạo phiếu nhập 1 mặt hàng · 1.600.000 ₫',
        },
        {
          id: 'poh-s1-2',
          action: 'confirmed',
          timestamp: twoDaysAgo,
          actor: 'Nguyễn Sơn Tùng',
          detail: 'Xác nhận nhập kho và cập nhật tồn kho',
        },
      ],
      source: 'sample',
    },
    {
      id: 'po-sample-02',
      code: 'PN-SAMPLE-002',
      importDate: todayIso,
      supplierId: 'sup-baobi',
      supplierName: 'Bao bì Hoàng Gia',
      items: [
        {
          ingredientId: 'inv-lynhua',
          sku: 'BB-LY-01',
          ingredientName: 'Ly nhựa',
          unit: 'cái',
          quantity: 300,
          unitCost: 1100,
          lineTotal: 330000,
        },
        {
          ingredientId: 'inv-naply',
          sku: 'BB-NL-01',
          ingredientName: 'Nắp ly',
          unit: 'cái',
          quantity: 300,
          unitCost: 450,
          lineTotal: 135000,
        },
      ],
      totalAmount: 465000,
      importerName: 'Nguyễn Sơn Tùng',
      note: 'Đơn đặt bổ sung ly và nắp — chờ kiểm hàng xác nhận nhập kho',
      status: 'draft',
      stockApplied: false,
      history: [
        {
          id: 'poh-s2-1',
          action: 'created',
          timestamp: todayIso,
          actor: 'Nguyễn Sơn Tùng',
          detail: 'Tạo phiếu nháp 2 mặt hàng · 465.000 ₫',
        },
      ],
      source: 'sample',
    },
  ];
}

export function createInitialMembershipTiers(): MembershipTierConfig[] {
  return [
    {
      id: 'member',
      name: 'Thành viên',
      minSpend: 0,
      pointsPer10k: 1,
      defaultDiscountPercent: 0,
      description: 'Tích 1 điểm cho mỗi 10.000 ₫ thanh toán',
    },
    {
      id: 'silver',
      name: 'Bạc',
      minSpend: 500000,
      pointsPer10k: 1.5,
      defaultDiscountPercent: 5,
      description: 'Ưu đãi 5% và tích 1,5 điểm / 10.000 ₫',
    },
    {
      id: 'gold',
      name: 'Vàng',
      minSpend: 1500000,
      pointsPer10k: 2,
      defaultDiscountPercent: 10,
      description: 'Ưu đãi 10% và tích 2 điểm / 10.000 ₫',
    },
    {
      id: 'diamond',
      name: 'Kim cương',
      minSpend: 3000000,
      pointsPer10k: 3,
      defaultDiscountPercent: 15,
      description: 'Ưu đãi 15%, ưu tiên quà sinh nhật và tích 3 điểm / 10.000 ₫',
    },
  ];
}

export function createInitialPromotions(
  now: Date = new Date()
): CustomerPromotion[] {
  const iso = now.toISOString();
  return [
    {
      id: 'promo-welcome',
      code: 'DRIP5',
      name: 'Giảm 5% thành viên Bạc+',
      discountType: 'percent',
      discountValue: 5,
      minOrderAmount: 40000,
      minTier: 'silver',
      isActive: true,
      description: 'Áp dụng cho khách hàng hạng Bạc trở lên, đơn tối thiểu 40.000 ₫',
      updatedAt: iso,
    },
    {
      id: 'promo-gold10',
      code: 'GOLD10',
      name: 'Giảm 10% tri ân hạng Vàng',
      discountType: 'percent',
      discountValue: 10,
      minOrderAmount: 60000,
      minTier: 'gold',
      isActive: true,
      description: 'Áp dụng cho khách hàng hạng Vàng trở lên, đơn tối thiểu 60.000 ₫',
      updatedAt: iso,
    },
    {
      id: 'promo-birthday',
      code: 'SINHNHAT20',
      name: 'Quà sinh nhật giảm 20.000 ₫',
      discountType: 'amount',
      discountValue: 20000,
      minOrderAmount: 50000,
      minTier: 'member',
      isActive: true,
      description: 'Giảm trực tiếp 20.000 ₫ trong tuần lễ sinh nhật thành viên',
      updatedAt: iso,
    },
    {
      id: 'promo-diamond15',
      code: 'VIP15',
      name: 'Đặc quyền Kim cương 15%',
      discountType: 'percent',
      discountValue: 15,
      minOrderAmount: 80000,
      minTier: 'diamond',
      isActive: true,
      description: 'Đặc quyền dành riêng cho thành viên Kim cương',
      updatedAt: iso,
    },
  ];
}

export function createSampleCustomers(
  now: Date = new Date()
): CustomerRecord[] {
  const iso = now.toISOString();
  const templates: Array<{
    code: string;
    name: string;
    phone: string;
    birthDate: string;
    points: number;
    note?: string;
  }> = [
    {
      code: 'KH-0001',
      name: 'Minh Anh',
      phone: '0901 234 561',
      birthDate: '1997-04-12',
      points: 85,
      note: 'Thường gọi Cà phê sữa đá ít ngọt',
    },
    {
      code: 'KH-0002',
      name: 'Hoàng Nam',
      phone: '0912 345 672',
      birthDate: '1994-09-25',
      points: 112,
      note: 'Khách quen buổi sáng',
    },
    {
      code: 'KH-0003',
      name: 'Thu Hà',
      phone: '0983 456 783',
      birthDate: '1999-12-03',
      points: 64,
    },
    {
      code: 'KH-0004',
      name: 'Đức Duy',
      phone: '0934 567 894',
      birthDate: '1992-06-18',
      points: 96,
    },
    {
      code: 'KH-0005',
      name: 'Phương Linh',
      phone: '0975 678 905',
      birthDate: '2000-02-28',
      points: 140,
      note: 'Thích Trà đào cam sả và ngồi ban công',
    },
    {
      code: 'KH-0006',
      name: 'Quốc Bảo',
      phone: '0946 789 016',
      birthDate: '1995-11-09',
      points: 72,
    },
    {
      code: 'KH-0007',
      name: 'Thanh Trúc',
      phone: '0967 890 127',
      birthDate: '1998-07-15',
      points: 54,
    },
    {
      code: 'KH-0008',
      name: 'Gia Huy',
      phone: '0908 901 238',
      birthDate: '1996-01-20',
      points: 128,
    },
    {
      code: 'KH-0009',
      name: 'Khánh Vy',
      phone: '0919 012 349',
      birthDate: '2001-08-05',
      points: 46,
    },
  ];

  return templates.map((t, idx) => ({
    id: `cus-sample-${idx + 1}`,
    code: t.code,
    name: t.name,
    phone: t.phone,
    birthDate: t.birthDate,
    note: t.note,
    points: t.points,
    pointHistory: [
      {
        id: `ph-init-${idx + 1}`,
        delta: t.points,
        reason: 'Điểm tích lũy khởi tạo từ các hóa đơn gần đây',
        createdAt: iso,
        actor: 'Hệ thống',
      },
    ],
    createdAt: iso,
    updatedAt: iso,
    source: 'sample',
  }));
}


