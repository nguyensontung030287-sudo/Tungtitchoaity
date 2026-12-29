import { useCallback, useEffect, useState } from 'react';
import {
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
} from '../data/seedData';
import {
  DATA_UPDATED_EVENT,
  loadInitialAppState,
  notifyDataUpdated,
  persistActivities,
  persistAppState,
  persistCustomers,
  persistExpenses,
  persistInventory,
  persistInventoryTransactions,
  persistMembershipTiers,
  persistMenuCategories,
  persistMenuProducts,
  persistMenuToppings,
  persistNotifications,
  persistOrders,
  persistProductRecipes,
  persistPromotions,
  persistPurchaseOrders,
  persistSettings,
  persistAccounts,
  persistStaff,
  persistSuppliers,
  persistTables,
} from '../services/storage';
import {
  AppDataState,
  AuthSession,
  CustomerPromotion,
  CustomerRecord,
  ExpenseRecord,
  InventoryItem,
  InventoryTransaction,
  MembershipTierConfig,
  MenuCategory,
  MenuProduct,
  MenuTopping,
  OrderRecord,
  ProductRecipe,
  PurchaseOrderRecord,
  StaffMember,
  StoreSettings,
  SupplierRecord,
  ThemeMode,
  UserAccount,
} from '../types';
import { ROLE_TO_USER_LABEL } from '../services/auth/types';
import {
  calculatePointsEarned,
  computeCustomerStats,
} from '../utils/customers';
import { canDeleteExpense } from '../utils/finance';
import { computeInventoryDeductions } from '../utils/posRecipes';
import { useThemeSync } from './useTheme';
import {
  databaseService,
  GoogleSheetsConfig,
  mergeSnapshotIntoState,
  SyncStatusSnapshot,
} from '../services/databaseService';
import { GoogleSheetsMigrationResult } from '../services/google-sheets-api.js';

export function useAppState() {
  const [state, setState] = useState<AppDataState>(() => loadInitialAppState());
  const [gsConfig, setGsConfig] = useState<GoogleSheetsConfig>(() =>
    databaseService.getConfig()
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatusSnapshot>(() => ({
    state: databaseService.hasValidEndpoint() ? 'idle' : 'local',
    message: databaseService.hasValidEndpoint()
      ? 'Sẵn sàng kết nối Google Sheets.'
      : 'Đang chạy ở chế độ LocalStorage cục bộ.',
    latencyMs: null,
    lastCheckedAt: null,
    sheetCount: null,
    apiVersion: null,
  }));

  useThemeSync(state.settings.theme);

  useEffect(() => {
    persistOrders(state.orders);
  }, [state.orders]);

  useEffect(() => {
    persistExpenses(state.expenses);
  }, [state.expenses]);

  useEffect(() => {
    persistTables(state.tables);
  }, [state.tables]);

  useEffect(() => {
    persistInventory(state.inventory);
  }, [state.inventory]);

  useEffect(() => {
    persistInventoryTransactions(state.inventoryTransactions);
  }, [state.inventoryTransactions]);

  useEffect(() => {
    persistStaff(state.staff);
  }, [state.staff]);

  useEffect(() => {
    persistAccounts(state.accounts);
  }, [state.accounts]);

  useEffect(() => {
    persistActivities(state.activities);
  }, [state.activities]);

  useEffect(() => {
    persistNotifications(state.notifications);
  }, [state.notifications]);

  useEffect(() => {
    persistMenuCategories(state.menuCategories);
  }, [state.menuCategories]);

  useEffect(() => {
    persistMenuProducts(state.menuProducts);
  }, [state.menuProducts]);

  useEffect(() => {
    persistMenuToppings(state.menuToppings);
  }, [state.menuToppings]);

  useEffect(() => {
    persistProductRecipes(state.productRecipes);
  }, [state.productRecipes]);

  useEffect(() => {
    persistSuppliers(state.suppliers);
  }, [state.suppliers]);

  useEffect(() => {
    persistPurchaseOrders(state.purchaseOrders);
  }, [state.purchaseOrders]);

  useEffect(() => {
    persistCustomers(state.customers);
  }, [state.customers]);

  useEffect(() => {
    persistMembershipTiers(state.membershipTiers);
  }, [state.membershipTiers]);

  useEffect(() => {
    persistPromotions(state.promotions);
  }, [state.promotions]);

  useEffect(() => {
    persistSettings(state.settings);
  }, [state.settings]);

  // Listen for cross-tab LocalStorage changes & external module update events
  useEffect(() => {
    const syncFromStorage = () => {
      setState(loadInitialAppState());
    };
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener(DATA_UPDATED_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener(DATA_UPDATED_EVENT, syncFromStorage);
    };
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<StoreSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const addOrder = useCallback((order: OrderRecord) => {
    setState((prev) => {
      const actor = order.staffName ?? prev.user.name;
      const enriched: OrderRecord = {
        ...order,
        staffName: actor,
        history:
          order.history && order.history.length > 0
            ? order.history
            : [
                {
                  id: `hist-add-${Date.now()}`,
                  action: 'created' as const,
                  timestamp: order.createdAt,
                  actor,
                  detail: `Khởi tạo đơn hàng ${order.tableLabel}`,
                },
              ],
      };
      return {
        ...prev,
        orders: [enriched, ...prev.orders],
        activities: [
          {
            id: `act-${Date.now()}`,
            type: 'order' as const,
            title: `Đơn hàng mới ${enriched.code}`,
            detail: `${enriched.customerName} · ${enriched.tableLabel} · ${enriched.totalAmount.toLocaleString('vi-VN')} ₫`,
            createdAt: enriched.createdAt,
            source: enriched.source,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
    notifyDataUpdated();
  }, []);

  const addExpense = useCallback((expense: ExpenseRecord) => {
    setState((prev) => ({
      ...prev,
      expenses: [expense, ...prev.expenses],
      activities: [
        {
          id: `act-${Date.now()}`,
          type: 'expense' as const,
          title: `Chi phí mới: ${expense.category}`,
          detail: `${expense.title} · ${expense.amount.toLocaleString('vi-VN')} ₫`,
          createdAt: expense.createdAt,
          source: expense.source,
        },
        ...prev.activities,
      ].slice(0, 50),
    }));
    notifyDataUpdated();
  }, []);

  const upsertExpense = useCallback((expense: ExpenseRecord) => {
    setState((prev) => {
      const safeExpense: ExpenseRecord = {
        ...expense,
        amount: Math.max(
          0,
          Number.isFinite(expense.amount) ? Math.round(expense.amount) : 0
        ),
      };
      const exists = prev.expenses.some((e) => e.id === safeExpense.id);
      const nextExpenses = exists
        ? prev.expenses.map((e) => (e.id === safeExpense.id ? safeExpense : e))
        : [safeExpense, ...prev.expenses];
      const sorted = [...nextExpenses].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        expenses: sorted,
        activities: [
          {
            id: `act-exp-${Date.now()}`,
            type: 'expense' as const,
            title: exists
              ? `Cập nhật phiếu chi: ${expense.category}`
              : `Ghi nhận chi phí: ${expense.category}`,
            detail: `${expense.code ? `${expense.code} · ` : ''}${expense.title} · ${expense.amount.toLocaleString('vi-VN')} ₫`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteExpense = useCallback((expenseId: string): boolean => {
    let deleted = false;
    setState((prev) => {
      if (!canDeleteExpense(prev.user.role)) return prev;
      const target = prev.expenses.find((e) => e.id === expenseId);
      if (!target) return prev;
      deleted = true;
      return {
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
        activities: [
          {
            id: `act-exp-del-${Date.now()}`,
            type: 'expense' as const,
            title: 'Xóa phiếu chi',
            detail: `${target.code ? `${target.code} · ` : ''}${target.title} · ${target.amount.toLocaleString('vi-VN')} ₫`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
    return deleted;
  }, []);

  /* Customers, Loyalty & Promotions Actions */
  const upsertCustomer = useCallback((customer: CustomerRecord) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const exists = prev.customers.some((c) => c.id === customer.id);
      const nextRecord: CustomerRecord = {
        ...customer,
        updatedAt: nowIso,
      };
      const nextCustomers = exists
        ? prev.customers.map((c) => (c.id === customer.id ? nextRecord : c))
        : [nextRecord, ...prev.customers];
      return {
        ...prev,
        customers: nextCustomers,
        activities: [
          {
            id: `act-cus-${Date.now()}`,
            type: 'system' as const,
            title: exists ? 'Cập nhật hồ sơ khách hàng' : 'Thêm khách hàng mới',
            detail: `${nextRecord.code} · ${nextRecord.name} (${nextRecord.phone})`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteCustomer = useCallback((customerId: string) => {
    setState((prev) => {
      const target = prev.customers.find((c) => c.id === customerId);
      if (!target) return prev;
      return {
        ...prev,
        customers: prev.customers.filter((c) => c.id !== customerId),
        activities: [
          {
            id: `act-cus-del-${Date.now()}`,
            type: 'system' as const,
            title: 'Xóa khách hàng',
            detail: `${target.code} · ${target.name}`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const adjustCustomerPoints = useCallback(
    (customerId: string, delta: number, reason: string) => {
      const cleanReason = reason.trim();
      if (!cleanReason || delta === 0) return;
      setState((prev) => {
        const nowIso = new Date().toISOString();
        const actor = prev.user.name;
        const nextCustomers = prev.customers.map((c) => {
          if (c.id !== customerId) return c;
          const nextPoints = Math.max(0, c.points + delta);
          return {
            ...c,
            points: nextPoints,
            updatedAt: nowIso,
            pointHistory: [
              {
                id: `ph-adj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                delta,
                reason: cleanReason,
                createdAt: nowIso,
                actor,
              },
              ...(c.pointHistory ?? []),
            ].slice(0, 100),
          };
        });
        const target = prev.customers.find((c) => c.id === customerId);
        return {
          ...prev,
          customers: nextCustomers,
          activities: target
            ? [
                {
                  id: `act-pts-${Date.now()}`,
                  type: 'system' as const,
                  title: delta > 0 ? 'Cộng điểm khách hàng' : 'Đổi / trừ điểm khách hàng',
                  detail: `${target.name}: ${delta > 0 ? '+' : ''}${delta} điểm (${cleanReason})`,
                  createdAt: nowIso,
                  source: 'live' as const,
                },
                ...prev.activities,
              ].slice(0, 50)
            : prev.activities,
        };
      });
    },
    []
  );

  const updateMembershipTiers = useCallback((tiers: MembershipTierConfig[]) => {
    setState((prev) => ({
      ...prev,
      membershipTiers: tiers,
      activities: [
        {
          id: `act-tier-${Date.now()}`,
          type: 'system' as const,
          title: 'Cập nhật cấu hình hạng thành viên',
          detail: `Đã cập nhật điều kiện & tích điểm cho ${tiers.length} hạng.`,
          createdAt: new Date().toISOString(),
          source: 'live' as const,
        },
        ...prev.activities,
      ].slice(0, 50),
    }));
  }, []);

  const upsertPromotion = useCallback((promo: CustomerPromotion) => {
    setState((prev) => {
      const exists = prev.promotions.some((p) => p.id === promo.id);
      const nextPromo: CustomerPromotion = {
        ...promo,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        promotions: exists
          ? prev.promotions.map((p) => (p.id === promo.id ? nextPromo : p))
          : [nextPromo, ...prev.promotions],
      };
    });
  }, []);

  const togglePromotionActive = useCallback((promoId: string) => {
    setState((prev) => ({
      ...prev,
      promotions: prev.promotions.map((p) =>
        p.id === promoId
          ? { ...p, isActive: !p.isActive, updatedAt: new Date().toISOString() }
          : p
      ),
    }));
  }, []);

  const deletePromotion = useCallback((promoId: string) => {
    setState((prev) => ({
      ...prev,
      promotions: prev.promotions.filter((p) => p.id !== promoId),
    }));
  }, []);

  /* Staff & RBAC Accounts Actions */
  const upsertStaffMember = useCallback((member: StaffMember) => {
    setState((prev) => {
      const exists = prev.staff.some((s) => s.id === member.id);
      const nextStaff = exists
        ? prev.staff.map((s) => (s.id === member.id ? member : s))
        : [member, ...prev.staff];
      const nextAccounts = prev.accounts.map((acc) =>
        acc.staffId === member.id
          ? { ...acc, displayName: member.name, updatedAt: new Date().toISOString() }
          : acc
      );
      return {
        ...prev,
        staff: nextStaff,
        accounts: nextAccounts,
        activities: [
          {
            id: `act-stf-${Date.now()}`,
            type: 'staff' as const,
            title: exists ? 'Cập nhật hồ sơ nhân viên' : 'Thêm nhân viên mới',
            detail: `${member.code ? `${member.code} · ` : ''}${member.name} (${member.role}) · bởi ${prev.user.name}`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 80),
      };
    });
  }, []);

  const deleteStaffMember = useCallback((staffId: string) => {
    setState((prev) => {
      const target = prev.staff.find((s) => s.id === staffId);
      if (!target) return prev;
      return {
        ...prev,
        staff: prev.staff.filter((s) => s.id !== staffId),
        activities: [
          {
            id: `act-stf-del-${Date.now()}`,
            type: 'staff' as const,
            title: 'Xóa hồ sơ nhân viên',
            detail: `${target.code ? `${target.code} · ` : ''}${target.name} · bởi ${prev.user.name}`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 80),
      };
    });
  }, []);

  const upsertAccount = useCallback((account: UserAccount) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const exists = prev.accounts.some((a) => a.id === account.id);
      const nextAcc: UserAccount = { ...account, updatedAt: nowIso };
      return {
        ...prev,
        accounts: exists
          ? prev.accounts.map((a) => (a.id === account.id ? nextAcc : a))
          : [nextAcc, ...prev.accounts],
        activities: [
          {
            id: `act-acc-${Date.now()}`,
            type: 'staff' as const,
            title: exists ? 'Cập nhật tài khoản & phân quyền' : 'Tạo tài khoản mới',
            detail: `${nextAcc.username} (${nextAcc.displayName}) · vai trò ${ROLE_TO_USER_LABEL[nextAcc.role]} · bởi ${prev.user.name}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 80),
      };
    });
  }, []);

  const toggleAccountLock = useCallback((accountId: string) => {
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === accountId);
      if (!target) return prev;
      const nextStatus = target.status === 'locked' ? 'active' : 'locked';
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === accountId ? { ...a, status: nextStatus, updatedAt: nowIso } : a
        ),
        activities: [
          {
            id: `act-lock-${Date.now()}`,
            type: 'staff' as const,
            title: nextStatus === 'locked' ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
            detail: `${target.username} (${target.displayName}) · bởi ${prev.user.name}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 80),
      };
    });
  }, []);

  const updateAccountPassword = useCallback(
    (accountId: string, passwordHash: string, passwordSalt: string) => {
      setState((prev) => {
        const target = prev.accounts.find((a) => a.id === accountId);
        if (!target) return prev;
        const nowIso = new Date().toISOString();
        return {
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.id === accountId
              ? { ...a, passwordHash, passwordSalt, updatedAt: nowIso }
              : a
          ),
          activities: [
            {
              id: `act-pw-${Date.now()}`,
              type: 'staff' as const,
              title: 'Đổi mật khẩu tài khoản',
              detail: `${target.username} (${target.displayName}) · bởi ${prev.user.name}`,
              createdAt: nowIso,
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 80),
        };
      });
    },
    []
  );

  const syncActiveUserFromSession = useCallback((session: AuthSession) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        user: {
          ...prev.user,
          accountId: session.accountId,
          username: session.username,
          name: session.displayName,
          email: session.email,
          role: ROLE_TO_USER_LABEL[session.role],
          roleCode: session.role,
        },
        accounts: prev.accounts.map((a) =>
          a.id === session.accountId ? { ...a, lastLoginAt: nowIso } : a
        ),
        activities: [
          {
            id: `act-login-${Date.now()}`,
            type: 'staff' as const,
            title: 'Đăng nhập hệ thống',
            detail: `${session.displayName} (${session.username} · ${ROLE_TO_USER_LABEL[session.role]})`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 80),
      };
    });
  }, []);

  const recordLogoutActivity = useCallback((actorName: string, username: string) => {
    setState((prev) => ({
      ...prev,
      activities: [
        {
          id: `act-logout-${Date.now()}`,
          type: 'staff' as const,
          title: 'Đăng xuất hệ thống',
          detail: `${actorName} (${username})`,
          createdAt: new Date().toISOString(),
          source: 'live' as const,
        },
        ...prev.activities,
      ].slice(0, 80),
    }));
  }, []);

  const addInventoryTransaction = useCallback((tx: InventoryTransaction) => {
    setState((prev) => {
      const updatedInventory = prev.inventory.map((item) => {
        if (item.id !== tx.itemId) return item;
        const nextQty = Math.max(
          0,
          Number((item.stockQty + tx.quantityChange).toFixed(2))
        );
        return {
          ...item,
          stockQty: nextQty,
          unitCost:
            tx.type === 'import' && tx.unitCost > 0 ? tx.unitCost : item.unitCost,
          updatedAt: tx.createdAt,
        };
      });

      return {
        ...prev,
        inventory: updatedInventory,
        inventoryTransactions: [tx, ...prev.inventoryTransactions],
        activities: [
          {
            id: `act-${Date.now()}`,
            type: 'inventory' as const,
            title:
              tx.type === 'import'
                ? 'Nhập kho nguyên liệu'
                : tx.type === 'export'
                ? 'Xuất kho nguyên liệu'
                : 'Điều chỉnh tồn kho',
            detail: `${tx.itemName} (${tx.quantityChange > 0 ? '+' : ''}${tx.quantityChange} ${tx.unit})`,
            createdAt: tx.createdAt,
            source: tx.source,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
    notifyDataUpdated();
  }, []);

  const completePosOrder = useCallback((order: OrderRecord) => {
    setState((prev) => {
      // Guard against empty orders or invalid/negative numeric payloads
      const sanitizedItems = (order.items ?? [])
        .map((it) => ({
          ...it,
          quantity: Math.max(
            0,
            Number.isFinite(it.quantity) ? Math.round(it.quantity) : 0
          ),
          unitPrice: Math.max(
            0,
            Number.isFinite(it.unitPrice) ? Math.round(it.unitPrice) : 0
          ),
        }))
        .filter((it) => it.quantity > 0);
      if (sanitizedItems.length === 0) return prev;

      // Strict idempotency: never double-record an already completed order
      const alreadyCompletedDuplicate = prev.orders.some(
        (o) =>
          o.status === 'completed' &&
          (o.id === order.id || o.code === order.code)
      );
      if (alreadyCompletedDuplicate) return prev;

      const computedSubtotal = sanitizedItems.reduce(
        (s, it) => s + it.unitPrice * it.quantity,
        0
      );
      const safeDiscount = Math.min(
        computedSubtotal,
        Math.max(
          0,
          Number.isFinite(order.discountAmount ?? 0)
            ? Math.round(order.discountAmount ?? 0)
            : 0
        )
      );
      const safeTotal = Math.max(0, computedSubtotal - safeDiscount);

      // Remove/replace any existing open 'preparing' order linked to the same table
      const existingOpenOrder =
        order.orderType === 'dine-in' && order.tableId
          ? prev.orders.find(
              (o) =>
                o.status === 'preparing' &&
                (o.tableId === order.tableId ||
                  (o.code &&
                    prev.tables.find((t) => t.id === order.tableId)
                      ?.activeOrderCode === o.code))
            )
          : undefined;

      const actor = order.staffName ?? existingOpenOrder?.staffName ?? prev.user.name;
      const priorHistory = existingOpenOrder?.history ?? [
        {
          id: `hist-pos-c-${Date.now()}`,
          action: 'created' as const,
          timestamp: order.createdAt,
          actor,
          detail: `Khởi tạo đơn hàng ${order.tableLabel}`,
        },
      ];
      const finalOrder: OrderRecord = {
        ...order,
        items: sanitizedItems,
        subtotalAmount: computedSubtotal,
        discountAmount: safeDiscount,
        totalAmount: safeTotal,
        cashReceived:
          order.paymentMethod === 'Tiền mặt'
            ? Math.max(
                safeTotal,
                Number.isFinite(order.cashReceived ?? safeTotal)
                  ? Math.round(order.cashReceived ?? safeTotal)
                  : safeTotal
              )
            : safeTotal,
        changeAmount:
          order.paymentMethod === 'Tiền mặt'
            ? Math.max(
                0,
                Number.isFinite(order.changeAmount ?? 0)
                  ? Math.round(order.changeAmount ?? 0)
                  : 0
              )
            : 0,
        id: existingOpenOrder ? existingOpenOrder.id : order.id,
        staffName: actor,
        status: 'completed',
        source: 'live',
        history: [
          ...priorHistory,
          {
            id: `hist-pos-p-${Date.now()}`,
            action: 'paid' as const,
            timestamp: new Date().toISOString(),
            actor: prev.user.name,
            detail: `Thanh toán ${order.paymentMethod} · ${safeTotal.toLocaleString('vi-VN')} ₫`,
          },
        ],
      };

      // After successful payment, return the table cleanly to 'available' (Bàn trống)
      const nextTables =
        order.orderType === 'dine-in' && order.tableId
          ? prev.tables.map((t) =>
              t.id === order.tableId
                ? {
                    ...t,
                    status: 'available' as const,
                    activeOrderCode: undefined,
                    occupiedSince: undefined,
                  }
                : t
            )
          : prev.tables;

      // STRICT once-per-order idempotency check using configured recipes ONLY
      const alreadyDeducted =
        Boolean(existingOpenOrder?.inventoryDeducted) ||
        Boolean(order.inventoryDeducted) ||
        prev.inventoryTransactions.some(
          (tx) => tx.orderCode === order.code && tx.type === 'export'
        );

      const deductions = alreadyDeducted
        ? []
        : computeInventoryDeductions(
            order.items,
            prev.inventory,
            prev.productRecipes
          );

      const newTxList: InventoryTransaction[] = [];
      const lowStockAlerts: string[] = [];
      const deductNowIso = new Date().toISOString();

      const nextInventory = prev.inventory.map((inv) => {
        const hit = deductions.find((d) => d.itemId === inv.id);
        if (!hit) return inv;
        const nextQty = Math.max(0, Number((inv.stockQty - hit.deductQty).toFixed(3)));
        if (nextQty <= inv.minThreshold && inv.stockQty > inv.minThreshold) {
          lowStockAlerts.push(`${inv.name} (${nextQty} ${inv.unit})`);
        }
        newTxList.push({
          id: `invtx-pos-${Date.now()}-${inv.id}`,
          itemId: inv.id,
          itemName: inv.name,
          type: 'export',
          quantityChange: -hit.deductQty,
          unit: inv.unit,
          unitCost: inv.unitCost,
          createdAt: deductNowIso,
          note: `Tự động trừ kho theo định mức (${order.code})`,
          orderCode: order.code,
          actor: prev.user.name,
          source: 'live',
        });
        return {
          ...inv,
          stockQty: nextQty,
          updatedAt: deductNowIso,
        };
      });

      // Idempotent loyalty point accrual for linked registered customers
      const alreadyLoyaltyApplied =
        Boolean(existingOpenOrder?.loyaltyApplied) || Boolean(order.loyaltyApplied);
      const linkedCustomer = order.customerId
        ? prev.customers.find((c) => c.id === order.customerId)
        : undefined;
      let earnedPoints = 0;
      let nextCustomers = prev.customers;

      if (linkedCustomer && !alreadyLoyaltyApplied && order.totalAmount > 0) {
        const stats = computeCustomerStats(
          linkedCustomer,
          prev.orders,
          prev.membershipTiers
        );
        earnedPoints = calculatePointsEarned(order.totalAmount, stats.tier);
        if (earnedPoints > 0) {
          nextCustomers = prev.customers.map((c) =>
            c.id === linkedCustomer.id
              ? {
                  ...c,
                  points: c.points + earnedPoints,
                  updatedAt: deductNowIso,
                  pointHistory: [
                    {
                      id: `ph-ord-${order.code}-${Date.now()}`,
                      delta: earnedPoints,
                      reason: `Tích điểm đơn hàng ${order.code} (hạng ${stats.tier.name})`,
                      orderCode: order.code,
                      createdAt: deductNowIso,
                      actor: prev.user.name,
                    },
                    ...(c.pointHistory ?? []),
                  ].slice(0, 100),
                }
              : c
          );
        }
      }

      const orderWithDeductionFlag: OrderRecord = {
        ...finalOrder,
        inventoryDeducted:
          alreadyDeducted || deductions.length > 0
            ? true
            : existingOpenOrder?.inventoryDeducted ?? false,
        inventoryDeductedAt:
          !alreadyDeducted && deductions.length > 0
            ? deductNowIso
            : existingOpenOrder?.inventoryDeductedAt,
        pointsEarned: alreadyLoyaltyApplied
          ? existingOpenOrder?.pointsEarned ?? order.pointsEarned ?? 0
          : earnedPoints,
        loyaltyApplied:
          alreadyLoyaltyApplied || Boolean(linkedCustomer && earnedPoints > 0),
      };

      const finalizedOrders = existingOpenOrder
        ? prev.orders.map((o) =>
            o.id === existingOpenOrder.id ? orderWithDeductionFlag : o
          )
        : [orderWithDeductionFlag, ...prev.orders];

      const orderSummaryNotif = {
        id: `notif-pos-${Date.now()}`,
        title: `Đơn hàng POS ${order.code}`,
        message: `${order.customerName} · ${order.tableLabel} · ${order.totalAmount.toLocaleString('vi-VN')} ₫ (${order.paymentMethod})`,
        createdAt: order.createdAt,
        read: false,
        category: 'order' as const,
        source: 'live' as const,
      };

      const extraAlerts =
        lowStockAlerts.length > 0
          ? [
              {
                id: `notif-low-${Date.now()}`,
                title: 'Cảnh báo nguyên liệu chạm định mức',
                message: `Các mục sau vừa dưới định mức tối thiểu: ${lowStockAlerts.join(', ')}.`,
                createdAt: order.createdAt,
                read: false,
                category: 'inventory' as const,
                source: 'live' as const,
              },
            ]
          : [];

      const deductionNote =
        deductions.length > 0
          ? ` · Đã trừ kho ${deductions.length} nguyên liệu`
          : '';

      return {
        ...prev,
        orders: finalizedOrders,
        tables: nextTables,
        customers: nextCustomers,
        inventory: nextInventory,
        inventoryTransactions: [...newTxList, ...prev.inventoryTransactions],
        notifications: [...extraAlerts, orderSummaryNotif, ...prev.notifications].slice(
          0,
          40
        ),
        activities: [
          {
            id: `act-pos-${Date.now()}`,
            type: 'order' as const,
            title: `Thanh toán POS ${order.code}`,
            detail: `${order.customerName} · ${order.tableLabel} · ${order.totalAmount.toLocaleString('vi-VN')} ₫${deductionNote}`,
            createdAt: order.createdAt,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });

    // Best-effort sync to Google Sheets when enabled (idempotencyKey prevents double write)
    if (databaseService.hasValidEndpoint()) {
      void databaseService
        .pushAction('processPayment', {
          idempotencyKey: order.code,
          paymentMethod: order.paymentMethod,
          cashReceived: order.cashReceived,
          order,
        })
        .catch(() => {
          // Offline cache remains intact; next sync will reconcile
        });
    }
  }, []);

  /* Table Management & Open Order Linkage Actions */
  const addTable = useCallback(
    (payload: {
      name: string;
      area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
      capacity: number;
    }) => {
      setState((prev) => {
        const newTable = {
          id: `tbl-${Date.now()}`,
          name: payload.name.trim(),
          area: payload.area,
          capacity: Math.max(1, payload.capacity),
          status: 'available' as const,
          source: 'live' as const,
        };
        return {
          ...prev,
          tables: [...prev.tables, newTable],
          activities: [
            {
              id: `act-tbl-${Date.now()}`,
              type: 'table' as const,
              title: 'Thêm bàn mới',
              detail: `${newTable.name} · ${newTable.area} (${newTable.capacity} ghế)`,
              createdAt: new Date().toISOString(),
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const updateTableInfo = useCallback(
    (
      tableId: string,
      patch: {
        name: string;
        area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
        capacity: number;
      }
    ) => {
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId ? { ...t, ...patch, name: patch.name.trim() } : t
        ),
        orders: prev.orders.map((o) =>
          o.tableId === tableId && o.status === 'preparing'
            ? { ...o, tableLabel: patch.name.trim() }
            : o
        ),
      }));
    },
    []
  );

  const deleteTable = useCallback((tableId: string) => {
    setState((prev) => {
      const target = prev.tables.find((t) => t.id === tableId);
      if (!target) return prev;
      if (target.status === 'occupied' || target.status === 'awaiting_payment') {
        return prev;
      }
      return {
        ...prev,
        tables: prev.tables.filter((t) => t.id !== tableId),
      };
    });
  }, []);

  const setTableStatus = useCallback(
    (
      tableId: string,
      status: 'available' | 'occupied' | 'reserved' | 'awaiting_payment'
    ) => {
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => {
          if (t.id !== tableId) return t;
          if (status === 'available') {
            return {
              ...t,
              status,
              activeOrderCode: undefined,
              occupiedSince: undefined,
            };
          }
          return {
            ...t,
            status,
            occupiedSince:
              status === 'occupied' && !t.occupiedSince
                ? new Date().toISOString()
                : t.occupiedSince,
          };
        }),
      }));
    },
    []
  );

  const saveOpenTableOrder = useCallback((order: OrderRecord) => {
    setState((prev) => {
      if (!order.tableId) return prev;
      const existing = prev.orders.find(
        (o) => o.status === 'preparing' && o.tableId === order.tableId
      );
      const actor = order.staffName ?? existing?.staffName ?? prev.user.name;
      const nowIso = new Date().toISOString();
      const savedOrder: OrderRecord = existing
        ? {
            ...order,
            id: existing.id,
            code: existing.code,
            staffName: actor,
            status: 'preparing',
            history: [
              ...(existing.history ?? []),
              {
                id: `hist-upd-${Date.now()}`,
                action: 'updated' as const,
                timestamp: nowIso,
                actor: prev.user.name,
                detail: `Cập nhật món (${order.items.reduce((s, i) => s + i.quantity, 0)} món · ${order.totalAmount.toLocaleString('vi-VN')} ₫)`,
              },
            ],
          }
        : {
            ...order,
            staffName: actor,
            status: 'preparing',
            history: [
              {
                id: `hist-open-${Date.now()}`,
                action: 'created' as const,
                timestamp: order.createdAt,
                actor,
                detail: `Mở đơn tại ${order.tableLabel}`,
              },
            ],
          };

      const nextOrders = existing
        ? prev.orders.map((o) => (o.id === existing.id ? savedOrder : o))
        : [savedOrder, ...prev.orders];

      const nextTables = prev.tables.map((t) =>
        t.id === order.tableId
          ? {
              ...t,
              status:
                t.status === 'awaiting_payment'
                  ? ('awaiting_payment' as const)
                  : ('occupied' as const),
              activeOrderCode: savedOrder.code,
              occupiedSince: t.occupiedSince ?? order.createdAt,
            }
          : t
      );

      return {
        ...prev,
        orders: nextOrders,
        tables: nextTables,
        activities: [
          {
            id: `act-open-${Date.now()}`,
            type: 'table' as const,
            title: existing
              ? `Cập nhật món tại ${order.tableLabel}`
              : `Mở đơn tại ${order.tableLabel}`,
            detail: `${savedOrder.code} · ${savedOrder.totalAmount.toLocaleString('vi-VN')} ₫`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const addItemToTableOrder = useCallback(
    (
      tableId: string,
      newItem: OrderRecord['items'][number],
      newOrderCode: string
    ) => {
      setState((prev) => {
        const table = prev.tables.find((t) => t.id === tableId);
        if (!table) return prev;
        const existing = prev.orders.find(
          (o) =>
            o.status === 'preparing' &&
            (o.tableId === tableId || o.code === table.activeOrderCode)
        );
        const nowIso = new Date().toISOString();

        if (existing) {
          const updatedItems = [...existing.items, newItem];
          const subtotal = updatedItems.reduce(
            (s, i) => s + i.unitPrice * i.quantity,
            0
          );
          const discount = Math.min(subtotal, existing.discountAmount ?? 0);
          const nextOrder: OrderRecord = {
            ...existing,
            tableId,
            tableLabel: table.name,
            items: updatedItems,
            subtotalAmount: subtotal,
            discountAmount: discount,
            totalAmount: Math.max(0, subtotal - discount),
          };
          return {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === existing.id ? nextOrder : o
            ),
            tables: prev.tables.map((t) =>
              t.id === tableId
                ? {
                    ...t,
                    status:
                      t.status === 'awaiting_payment'
                        ? ('awaiting_payment' as const)
                        : ('occupied' as const),
                    activeOrderCode: nextOrder.code,
                    occupiedSince: t.occupiedSince ?? nowIso,
                  }
                : t
            ),
          };
        }

        const total = newItem.unitPrice * newItem.quantity;
        const createdOrder: OrderRecord = {
          id: `live-ord-${Date.now()}`,
          code: newOrderCode,
          createdAt: nowIso,
          orderType: 'dine-in',
          staffName: prev.user.name,
          customerName: 'Khách lẻ',
          tableId,
          tableLabel: table.name,
          items: [newItem],
          subtotalAmount: total,
          discountAmount: 0,
          totalAmount: total,
          paymentMethod: 'Tiền mặt',
          status: 'preparing',
          source: 'live',
          history: [
            {
              id: `hist-tbl-${Date.now()}`,
              action: 'created' as const,
              timestamp: nowIso,
              actor: prev.user.name,
              detail: `Tạo đơn tại ${table.name} · ${newItem.quantity}x ${newItem.productName}`,
            },
          ],
        };
        return {
          ...prev,
          orders: [createdOrder, ...prev.orders],
          tables: prev.tables.map((t) =>
            t.id === tableId
              ? {
                  ...t,
                  status: 'occupied' as const,
                  activeOrderCode: createdOrder.code,
                  occupiedSince: nowIso,
                }
              : t
          ),
          activities: [
            {
              id: `act-tbladd-${Date.now()}`,
              type: 'order' as const,
              title: `Tạo đơn tại ${table.name}`,
              detail: `${newItem.quantity}x ${newItem.productName} · ${total.toLocaleString('vi-VN')} ₫`,
              createdAt: nowIso,
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const removeItemFromTableOrder = useCallback(
    (tableId: string, itemIndex: number) => {
      setState((prev) => {
        const table = prev.tables.find((t) => t.id === tableId);
        if (!table) return prev;
        const existing = prev.orders.find(
          (o) =>
            o.status === 'preparing' &&
            (o.tableId === tableId || o.code === table.activeOrderCode)
        );
        if (!existing) return prev;
        const nextItems = existing.items.filter((_, idx) => idx !== itemIndex);
        const subtotal = nextItems.reduce(
          (s, i) => s + i.unitPrice * i.quantity,
          0
        );
        const discount = Math.min(subtotal, existing.discountAmount ?? 0);
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === existing.id
              ? {
                  ...o,
                  items: nextItems,
                  subtotalAmount: subtotal,
                  discountAmount: discount,
                  totalAmount: Math.max(0, subtotal - discount),
                }
              : o
          ),
        };
      });
    },
    []
  );

  const transferTable = useCallback(
    (sourceTableId: string, targetTableId: string) => {
      setState((prev) => {
        const source = prev.tables.find((t) => t.id === sourceTableId);
        const target = prev.tables.find((t) => t.id === targetTableId);
        if (!source || !target || source.id === target.id) return prev;
        if (target.status !== 'available') return prev;

        const openOrder = prev.orders.find(
          (o) =>
            o.status === 'preparing' &&
            (o.tableId === sourceTableId || o.code === source.activeOrderCode)
        );

        return {
          ...prev,
          tables: prev.tables.map((t) => {
            if (t.id === sourceTableId) {
              return {
                ...t,
                status: 'available' as const,
                activeOrderCode: undefined,
                occupiedSince: undefined,
              };
            }
            if (t.id === targetTableId) {
              return {
                ...t,
                status: source.status,
                activeOrderCode: openOrder?.code ?? source.activeOrderCode,
                occupiedSince: source.occupiedSince ?? new Date().toISOString(),
              };
            }
            return t;
          }),
          orders: openOrder
            ? prev.orders.map((o) =>
                o.id === openOrder.id
                  ? { ...o, tableId: targetTableId, tableLabel: target.name }
                  : o
              )
            : prev.orders,
          activities: [
            {
              id: `act-move-${Date.now()}`,
              type: 'table' as const,
              title: 'Chuyển bàn',
              detail: `${source.name} → ${target.name}`,
              createdAt: new Date().toISOString(),
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const mergeTables = useCallback(
    (primaryTableId: string, secondaryTableId: string) => {
      setState((prev) => {
        const primary = prev.tables.find((t) => t.id === primaryTableId);
        const secondary = prev.tables.find((t) => t.id === secondaryTableId);
        if (!primary || !secondary || primary.id === secondary.id) return prev;

        const primaryOrder = prev.orders.find(
          (o) =>
            o.status === 'preparing' &&
            (o.tableId === primaryTableId || o.code === primary.activeOrderCode)
        );
        const secondaryOrder = prev.orders.find(
          (o) =>
            o.status === 'preparing' &&
            (o.tableId === secondaryTableId ||
              o.code === secondary.activeOrderCode)
        );

        let nextOrders = prev.orders;
        if (primaryOrder && secondaryOrder) {
          const mergedItems = [...primaryOrder.items, ...secondaryOrder.items];
          const subtotal = mergedItems.reduce(
            (s, i) => s + i.unitPrice * i.quantity,
            0
          );
          const discount = Math.min(
            subtotal,
            (primaryOrder.discountAmount ?? 0) +
              (secondaryOrder.discountAmount ?? 0)
          );
          nextOrders = prev.orders.map((o) => {
            if (o.id === primaryOrder.id) {
              return {
                ...o,
                items: mergedItems,
                subtotalAmount: subtotal,
                discountAmount: discount,
                totalAmount: Math.max(0, subtotal - discount),
                note: `Đã gộp từ ${secondary.name}`,
              };
            }
            if (o.id === secondaryOrder.id) {
              return {
                ...o,
                status: 'cancelled' as const,
                note: `Đã gộp sang ${primary.name} (${primaryOrder.code})`,
              };
            }
            return o;
          });
        } else if (!primaryOrder && secondaryOrder) {
          nextOrders = prev.orders.map((o) =>
            o.id === secondaryOrder.id
              ? { ...o, tableId: primaryTableId, tableLabel: primary.name }
              : o
          );
        }

        const nextCode =
          primaryOrder?.code ?? secondaryOrder?.code ?? primary.activeOrderCode;

        return {
          ...prev,
          orders: nextOrders,
          tables: prev.tables.map((t) => {
            if (t.id === secondaryTableId) {
              return {
                ...t,
                status: 'available' as const,
                activeOrderCode: undefined,
                occupiedSince: undefined,
              };
            }
            if (t.id === primaryTableId) {
              return {
                ...t,
                status: 'occupied' as const,
                activeOrderCode: nextCode,
                occupiedSince: t.occupiedSince ?? secondary.occupiedSince,
              };
            }
            return t;
          }),
          activities: [
            {
              id: `act-merge-${Date.now()}`,
              type: 'table' as const,
              title: 'Gộp bàn',
              detail: `Gộp ${secondary.name} vào ${primary.name}`,
              createdAt: new Date().toISOString(),
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const closeTable = useCallback((tableId: string) => {
    setState((prev) => {
      const table = prev.tables.find((t) => t.id === tableId);
      if (!table) return prev;
      return {
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: 'available' as const,
                activeOrderCode: undefined,
                occupiedSince: undefined,
              }
            : t
        ),
        orders: prev.orders.map((o) =>
          o.status === 'preparing' &&
          (o.tableId === tableId || o.code === table.activeOrderCode)
            ? {
                ...o,
                status: 'cancelled' as const,
                note: 'Đóng bàn trực tiếp',
                cancelReason: 'Đóng bàn trực tiếp',
                history: [
                  ...(o.history ?? []),
                  {
                    id: `hist-close-${Date.now()}`,
                    action: 'cancelled' as const,
                    timestamp: new Date().toISOString(),
                    actor: prev.user.name,
                    detail: `Hủy đơn khi đóng ${table.name}`,
                    reason: 'Đóng bàn trực tiếp',
                  },
                ],
              }
            : o
        ),
        activities: [
          {
            id: `act-close-${Date.now()}`,
            type: 'table' as const,
            title: `Đóng ${table.name}`,
            detail: 'Bàn đã chuyển về trạng thái Trống.',
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  /* Immutable-Safe Order Actions (Require Explicit Reason & Audit Entry) */
  const cancelOrder = useCallback((orderId: string, reason: string) => {
    const cleanReason = reason.trim();
    if (!cleanReason) return;
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.status === 'cancelled' || target.status === 'refunded') {
        return prev;
      }
      const nowIso = new Date().toISOString();
      const updatedOrder: OrderRecord = {
        ...target,
        status: 'cancelled',
        cancelReason: cleanReason,
        note: target.note ? `${target.note} · Hủy: ${cleanReason}` : `Hủy: ${cleanReason}`,
        history: [
          ...(target.history ?? []),
          {
            id: `hist-cancel-${Date.now()}`,
            action: 'cancelled' as const,
            timestamp: nowIso,
            actor: prev.user.name,
            detail: 'Hủy giao dịch / đơn hàng',
            reason: cleanReason,
          },
        ],
      };

      // Release table back to available if cancelling an open preparing table order
      const nextTables =
        target.status === 'preparing' && target.tableId
          ? prev.tables.map((t) =>
              t.id === target.tableId
                ? {
                    ...t,
                    status: 'available' as const,
                    activeOrderCode: undefined,
                    occupiedSince: undefined,
                  }
                : t
            )
          : prev.tables;

      return {
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        tables: nextTables,
        notifications: [
          {
            id: `notif-cancel-${Date.now()}`,
            title: `Đã hủy đơn ${target.code}`,
            message: `${prev.user.name} · Lý do: ${cleanReason}`,
            createdAt: nowIso,
            read: false,
            category: 'order' as const,
            source: 'live' as const,
          },
          ...prev.notifications,
        ].slice(0, 40),
        activities: [
          {
            id: `act-cancel-${Date.now()}`,
            type: 'order' as const,
            title: `Hủy đơn ${target.code}`,
            detail: `${target.totalAmount.toLocaleString('vi-VN')} ₫ · Lý do: ${cleanReason}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const refundOrder = useCallback((orderId: string, reason: string) => {
    const cleanReason = reason.trim();
    if (!cleanReason) return;
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'completed') return prev;
      const nowIso = new Date().toISOString();
      const updatedOrder: OrderRecord = {
        ...target,
        status: 'refunded',
        refundReason: cleanReason,
        note: target.note
          ? `${target.note} · Hoàn tiền: ${cleanReason}`
          : `Hoàn tiền: ${cleanReason}`,
        history: [
          ...(target.history ?? []),
          {
            id: `hist-refund-${Date.now()}`,
            action: 'refunded' as const,
            timestamp: nowIso,
            actor: prev.user.name,
            detail: `Hoàn tiền ${target.totalAmount.toLocaleString('vi-VN')} ₫ (${target.paymentMethod})`,
            reason: cleanReason,
          },
        ],
      };

      return {
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        notifications: [
          {
            id: `notif-refund-${Date.now()}`,
            title: `Đã hoàn tiền ${target.code}`,
            message: `${target.totalAmount.toLocaleString('vi-VN')} ₫ · Lý do: ${cleanReason}`,
            createdAt: nowIso,
            read: false,
            category: 'order' as const,
            source: 'live' as const,
          },
          ...prev.notifications,
        ].slice(0, 40),
        activities: [
          {
            id: `act-refund-${Date.now()}`,
            type: 'order' as const,
            title: `Hoàn tiền đơn ${target.code}`,
            detail: `${target.totalAmount.toLocaleString('vi-VN')} ₫ · Lý do: ${cleanReason}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  /* Inventory & Recipe Management Actions */
  const upsertInventoryItem = useCallback((item: InventoryItem) => {
    setState((prev) => {
      const exists = prev.inventory.some((i) => i.id === item.id);
      const nextInventory = exists
        ? prev.inventory.map((i) => (i.id === item.id ? item : i))
        : [item, ...prev.inventory];
      return {
        ...prev,
        inventory: nextInventory,
        activities: [
          {
            id: `act-inv-${Date.now()}`,
            type: 'inventory' as const,
            title: exists ? 'Cập nhật nguyên liệu' : 'Thêm nguyên liệu mới',
            detail: `${item.sku} · ${item.name} (${item.stockQty} ${item.unit})`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteInventoryItem = useCallback((itemId: string) => {
    setState((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target) return prev;
      return {
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        productRecipes: prev.productRecipes
          .map((recipe) => ({
            ...recipe,
            ingredients: recipe.ingredients.filter(
              (line) => line.ingredientId !== itemId
            ),
          }))
          .filter((recipe) => recipe.ingredients.length > 0),
        activities: [
          {
            id: `act-invdel-${Date.now()}`,
            type: 'inventory' as const,
            title: 'Xóa nguyên liệu khỏi kho',
            detail: `${target.sku} · ${target.name}`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const adjustInventoryStock = useCallback(
    (payload: {
      itemId: string;
      mode: 'import' | 'export' | 'adjust' | 'stocktake';
      quantity: number; // import/export: positive amount; adjust: signed delta; stocktake: actual counted stock
      unitCost?: number;
      supplier?: string;
      note: string;
    }) => {
      setState((prev) => {
        const target = prev.inventory.find((i) => i.id === payload.itemId);
        if (!target) return prev;
        const nowIso = new Date().toISOString();

        let nextQty = target.stockQty;
        let delta = 0;
        if (payload.mode === 'import') {
          delta = Math.max(0, payload.quantity);
          nextQty = Number((target.stockQty + delta).toFixed(3));
        } else if (payload.mode === 'export') {
          delta = -Math.max(0, payload.quantity);
          nextQty = Math.max(0, Number((target.stockQty + delta).toFixed(3)));
          delta = Number((nextQty - target.stockQty).toFixed(3));
        } else if (payload.mode === 'stocktake') {
          nextQty = Math.max(0, Number(payload.quantity.toFixed(3)));
          delta = Number((nextQty - target.stockQty).toFixed(3));
        } else {
          nextQty = Math.max(0, Number((target.stockQty + payload.quantity).toFixed(3)));
          delta = Number((nextQty - target.stockQty).toFixed(3));
        }

        const effectiveUnitCost =
          payload.mode === 'import' && payload.unitCost && payload.unitCost > 0
            ? payload.unitCost
            : target.unitCost;

        const nextInventory = prev.inventory.map((i) =>
          i.id === target.id
            ? {
                ...i,
                stockQty: nextQty,
                unitCost: effectiveUnitCost,
                supplier:
                  payload.mode === 'import' && payload.supplier?.trim()
                    ? payload.supplier.trim()
                    : i.supplier,
                updatedAt: nowIso,
                source: 'live' as const,
              }
            : i
        );

        const tx: InventoryTransaction = {
          id: `invtx-${Date.now()}`,
          itemId: target.id,
          itemName: target.name,
          type: payload.mode,
          quantityChange: delta,
          unit: target.unit,
          unitCost: effectiveUnitCost,
          createdAt: nowIso,
          note:
            payload.note.trim() ||
            (payload.mode === 'stocktake'
              ? `Kiểm kê thực tế: ${nextQty} ${target.unit} (lệch ${delta >= 0 ? '+' : ''}${delta} ${target.unit})`
              : undefined),
          actor: prev.user.name,
          source: 'live',
        };

        const titleMap = {
          import: 'Nhập kho nguyên liệu',
          export: 'Xuất kho nguyên liệu',
          adjust: 'Điều chỉnh tồn kho',
          stocktake: 'Kiểm kê kho nguyên liệu',
        } as const;

        const extraNotif =
          nextQty <= target.minThreshold && target.stockQty > target.minThreshold
            ? [
                {
                  id: `notif-low-inv-${Date.now()}`,
                  title: `Sắp hết hàng: ${target.name}`,
                  message: `Tồn kho hiện còn ${nextQty} ${target.unit} (tối thiểu ${target.minThreshold} ${target.unit}).`,
                  createdAt: nowIso,
                  read: false,
                  category: 'inventory' as const,
                  source: 'live' as const,
                },
              ]
            : [];

        return {
          ...prev,
          inventory: nextInventory,
          inventoryTransactions: [tx, ...prev.inventoryTransactions],
          notifications: [...extraNotif, ...prev.notifications].slice(0, 40),
          activities: [
            {
              id: `act-invtx-${Date.now()}`,
              type: 'inventory' as const,
              title: titleMap[payload.mode],
              detail: `${target.name} (${delta >= 0 ? '+' : ''}${delta} ${target.unit}) · Tồn mới: ${nextQty} ${target.unit}`,
              createdAt: nowIso,
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const upsertProductRecipe = useCallback((recipe: ProductRecipe) => {
    setState((prev) => {
      const cleaned = recipe.ingredients.filter(
        (l) => l.ingredientId && l.qtyPerUnit > 0
      );
      const exists = prev.productRecipes.some(
        (r) => r.productId === recipe.productId
      );
      const nextRecipes =
        cleaned.length === 0
          ? prev.productRecipes.filter((r) => r.productId !== recipe.productId)
          : exists
          ? prev.productRecipes.map((r) =>
              r.productId === recipe.productId
                ? { ...recipe, ingredients: cleaned }
                : r
            )
          : [...prev.productRecipes, { ...recipe, ingredients: cleaned }];

      const prdName =
        prev.menuProducts.find((p) => p.id === recipe.productId)?.name ??
        'Sản phẩm';

      return {
        ...prev,
        productRecipes: nextRecipes,
        activities: [
          {
            id: `act-rcp-${Date.now()}`,
            type: 'system' as const,
            title: 'Cập nhật định mức nguyên liệu',
            detail: `${prdName} · ${cleaned.length} nguyên liệu`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteProductRecipe = useCallback((productId: string) => {
    setState((prev) => ({
      ...prev,
      productRecipes: prev.productRecipes.filter(
        (r) => r.productId !== productId
      ),
    }));
  }, []);

  /* Suppliers & Purchase Orders Actions */
  const upsertSupplier = useCallback((supplier: SupplierRecord) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const exists = prev.suppliers.some((s) => s.id === supplier.id);
      const nextSupplier: SupplierRecord = {
        ...supplier,
        updatedAt: nowIso,
      };
      const nextSuppliers = exists
        ? prev.suppliers.map((s) => (s.id === supplier.id ? nextSupplier : s))
        : [nextSupplier, ...prev.suppliers];

      return {
        ...prev,
        suppliers: nextSuppliers,
        activities: [
          {
            id: `act-sup-${Date.now()}`,
            type: 'inventory' as const,
            title: exists ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp mới',
            detail: `${nextSupplier.code} · ${nextSupplier.name}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteSupplier = useCallback((supplierId: string) => {
    setState((prev) => {
      const target = prev.suppliers.find((s) => s.id === supplierId);
      if (!target) return prev;
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.id !== supplierId),
        activities: [
          {
            id: `act-sup-del-${Date.now()}`,
            type: 'inventory' as const,
            title: 'Xóa nhà cung cấp',
            detail: `${target.code} · ${target.name}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const upsertPurchaseOrder = useCallback((po: PurchaseOrderRecord) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const existing = prev.purchaseOrders.find((p) => p.id === po.id);

      // Protect confirmed or cancelled purchase orders from silent edits
      if (existing && existing.status !== 'draft') {
        return prev;
      }

      const actor = po.importerName.trim() || prev.user.name;
      const computedItems = po.items.map((it) => ({
        ...it,
        lineTotal: Math.round(it.quantity * it.unitCost),
      }));
      const totalAmount = computedItems.reduce(
        (sum, it) => sum + it.lineTotal,
        0
      );

      const historyEntry = {
        id: `poh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action: existing ? ('updated' as const) : ('created' as const),
        timestamp: nowIso,
        actor,
        detail: existing
          ? `Cập nhật phiếu nhập (${computedItems.length} mặt hàng · ${totalAmount.toLocaleString('vi-VN')} ₫)`
          : `Tạo phiếu nhập ${computedItems.length} mặt hàng · ${totalAmount.toLocaleString('vi-VN')} ₫`,
      };

      const nextPo: PurchaseOrderRecord = {
        ...po,
        items: computedItems,
        totalAmount,
        importerName: actor,
        status: 'draft',
        stockApplied: false,
        history: [...(existing?.history ?? []), historyEntry],
      };

      const nextList = existing
        ? prev.purchaseOrders.map((p) => (p.id === po.id ? nextPo : p))
        : [nextPo, ...prev.purchaseOrders];

      return {
        ...prev,
        purchaseOrders: nextList,
        activities: [
          {
            id: `act-po-${Date.now()}`,
            type: 'inventory' as const,
            title: existing ? 'Cập nhật phiếu nhập nháp' : 'Tạo phiếu nhập hàng',
            detail: `${nextPo.code} · ${nextPo.supplierName} · ${totalAmount.toLocaleString('vi-VN')} ₫`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const confirmPurchaseOrder = useCallback((poId: string) => {
    setState((prev) => {
      const target = prev.purchaseOrders.find((p) => p.id === poId);
      if (!target) return prev;

      // Strict atomic idempotency guards: never apply stock twice
      if (target.status !== 'draft' || target.stockApplied) {
        return prev;
      }
      const alreadyAppliedInLog = prev.inventoryTransactions.some(
        (tx) => tx.orderCode === target.code && tx.type === 'import'
      );
      if (alreadyAppliedInLog) {
        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === poId
              ? {
                  ...p,
                  status: 'confirmed',
                  stockApplied: true,
                }
              : p
          ),
        };
      }

      const nowIso = new Date().toISOString();
      const actor = prev.user.name;

      // Aggregate line items per ingredient in case an ingredient appears multiple times
      const aggMap = new Map<
        string,
        { quantity: number; unitCost: number; ingredientName: string; unit: string }
      >();
      target.items.forEach((it) => {
        if (it.quantity <= 0) return;
        const current = aggMap.get(it.ingredientId);
        if (current) {
          current.quantity += it.quantity;
          current.unitCost = it.unitCost;
        } else {
          aggMap.set(it.ingredientId, {
            quantity: it.quantity,
            unitCost: it.unitCost,
            ingredientName: it.ingredientName,
            unit: it.unit,
          });
        }
      });

      const nextInventory = prev.inventory.map((inv) => {
        const entry = aggMap.get(inv.id);
        if (!entry) return inv;
        return {
          ...inv,
          stockQty: Number((inv.stockQty + entry.quantity).toFixed(3)),
          unitCost: entry.unitCost > 0 ? entry.unitCost : inv.unitCost,
          supplier: target.supplierName || inv.supplier,
          updatedAt: nowIso,
        };
      });

      const newTransactions: InventoryTransaction[] = target.items
        .filter((it) => it.quantity > 0)
        .map((it, idx) => {
          const invItem = prev.inventory.find((i) => i.id === it.ingredientId);
          return {
            id: `tx-po-${target.code}-${idx}-${Date.now()}`,
            itemId: it.ingredientId,
            itemName: invItem?.name ?? it.ingredientName,
            type: 'import' as const,
            quantityChange: it.quantity,
            unit: invItem?.unit ?? it.unit,
            unitCost: it.unitCost,
            note: `Nhập hàng theo phiếu ${target.code} · NCC: ${target.supplierName}`,
            orderCode: target.code,
            actor,
            createdAt: nowIso,
            source: 'live' as const,
          };
        });

      const nextPurchaseOrders = prev.purchaseOrders.map((p) => {
        if (p.id !== poId) return p;
        return {
          ...p,
          status: 'confirmed' as const,
          stockApplied: true,
          confirmedAt: nowIso,
          confirmedBy: actor,
          history: [
            ...(p.history ?? []),
            {
              id: `poh-confirm-${Date.now()}`,
              action: 'confirmed' as const,
              timestamp: nowIso,
              actor,
              detail: `Xác nhận nhập kho ${target.items.length} mặt hàng · Cập nhật tồn kho & giá nhập`,
            },
          ],
        };
      });

      return {
        ...prev,
        inventory: nextInventory,
        inventoryTransactions: [...newTransactions, ...prev.inventoryTransactions],
        purchaseOrders: nextPurchaseOrders,
        activities: [
          {
            id: `act-po-cf-${Date.now()}`,
            type: 'inventory' as const,
            title: 'Xác nhận nhập kho',
            detail: `${target.code} · ${target.supplierName} · +${target.items.length} mặt hàng (${target.totalAmount.toLocaleString('vi-VN')} ₫)`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
        notifications: [
          {
            id: `notif-po-cf-${Date.now()}`,
            title: `Đã nhập kho phiếu ${target.code}`,
            message: `${target.supplierName} · Tổng giá trị ${target.totalAmount.toLocaleString('vi-VN')} ₫`,
            createdAt: nowIso,
            read: false,
            category: 'inventory' as const,
            source: 'live' as const,
          },
          ...prev.notifications,
        ].slice(0, 50),
      };
    });
  }, []);

  const cancelPurchaseOrder = useCallback((poId: string, reason: string) => {
    const cleanReason = reason.trim();
    if (!cleanReason) return;

    setState((prev) => {
      const target = prev.purchaseOrders.find((p) => p.id === poId);
      if (!target || target.status === 'cancelled') return prev;

      const nowIso = new Date().toISOString();
      const actor = prev.user.name;

      let nextInventory = prev.inventory;
      let reversalTxs: InventoryTransaction[] = [];

      // If PO was already confirmed and applied to stock, record explicit compensating reversal
      if (target.status === 'confirmed' && target.stockApplied) {
        const reversalMap = new Map<string, number>();
        target.items.forEach((it) => {
          if (it.quantity <= 0) return;
          reversalMap.set(
            it.ingredientId,
            (reversalMap.get(it.ingredientId) ?? 0) + it.quantity
          );
        });

        nextInventory = prev.inventory.map((inv) => {
          const dec = reversalMap.get(inv.id);
          if (!dec) return inv;
          return {
            ...inv,
            stockQty: Math.max(0, Number((inv.stockQty - dec).toFixed(3))),
            updatedAt: nowIso,
          };
        });

        reversalTxs = target.items
          .filter((it) => it.quantity > 0)
          .map((it, idx) => {
            const invItem = prev.inventory.find((i) => i.id === it.ingredientId);
            return {
              id: `tx-po-rev-${target.code}-${idx}-${Date.now()}`,
              itemId: it.ingredientId,
              itemName: invItem?.name ?? it.ingredientName,
              type: 'adjust' as const,
              quantityChange: -it.quantity,
              unit: invItem?.unit ?? it.unit,
              unitCost: it.unitCost,
              note: `Hoàn tồn kho do hủy phiếu ${target.code} · Lý do: ${cleanReason}`,
              orderCode: target.code,
              actor,
              createdAt: nowIso,
              source: 'live' as const,
            };
          });
      }

      const nextPurchaseOrders = prev.purchaseOrders.map((p) => {
        if (p.id !== poId) return p;
        return {
          ...p,
          status: 'cancelled' as const,
          cancelReason: cleanReason,
          history: [
            ...(p.history ?? []),
            {
              id: `poh-cancel-${Date.now()}`,
              action: 'cancelled' as const,
              timestamp: nowIso,
              actor,
              detail:
                target.status === 'confirmed'
                  ? 'Hủy phiếu đã nhập kho và ghi nhận bút toán hoàn tồn'
                  : 'Hủy phiếu nhập nháp',
              reason: cleanReason,
            },
          ],
        };
      });

      return {
        ...prev,
        inventory: nextInventory,
        inventoryTransactions: [...reversalTxs, ...prev.inventoryTransactions],
        purchaseOrders: nextPurchaseOrders,
        activities: [
          {
            id: `act-po-cx-${Date.now()}`,
            type: 'inventory' as const,
            title: 'Hủy phiếu nhập hàng',
            detail: `${target.code} · Lý do: ${cleanReason}`,
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
        notifications: [
          {
            id: `notif-po-cx-${Date.now()}`,
            title: `Đã hủy phiếu nhập ${target.code}`,
            message: `Lý do: ${cleanReason}`,
            createdAt: nowIso,
            read: false,
            category: 'inventory' as const,
            source: 'live' as const,
          },
          ...prev.notifications,
        ].slice(0, 50),
      };
    });
  }, []);

  /* Menu Management Actions */
  const upsertMenuProduct = useCallback((product: MenuProduct) => {
    setState((prev) => {
      const exists = prev.menuProducts.some((p) => p.id === product.id);
      const nextProducts = exists
        ? prev.menuProducts.map((p) => (p.id === product.id ? product : p))
        : [...prev.menuProducts, product];
      const catName =
        prev.menuCategories.find((c) => c.id === product.categoryId)?.name ??
        'Thực đơn';

      return {
        ...prev,
        menuProducts: nextProducts,
        activities: [
          {
            id: `act-prd-${Date.now()}`,
            type: 'system' as const,
            title: exists ? 'Cập nhật sản phẩm thực đơn' : 'Thêm sản phẩm mới',
            detail: `${product.name} · Danh mục ${catName}`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const deleteMenuProduct = useCallback((productId: string) => {
    setState((prev) => {
      const target = prev.menuProducts.find((p) => p.id === productId);
      if (!target) return prev;
      return {
        ...prev,
        menuProducts: prev.menuProducts.filter((p) => p.id !== productId),
        activities: [
          {
            id: `act-del-${Date.now()}`,
            type: 'system' as const,
            title: 'Xóa sản phẩm khỏi thực đơn',
            detail: target.name,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const toggleProductHidden = useCallback((productId: string) => {
    setState((prev) => {
      const target = prev.menuProducts.find((p) => p.id === productId);
      if (!target) return prev;
      const nextHidden = !target.isHidden;
      return {
        ...prev,
        menuProducts: prev.menuProducts.map((p) =>
          p.id === productId
            ? { ...p, isHidden: nextHidden, updatedAt: new Date().toISOString() }
            : p
        ),
        activities: [
          {
            id: `act-vis-${Date.now()}`,
            type: 'system' as const,
            title: nextHidden ? 'Ẩn sản phẩm' : 'Hiển thị lại sản phẩm',
            detail: target.name,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const updateProductPrice = useCallback(
    (
      productId: string,
      patch: { price?: number; priceM?: number; priceL?: number }
    ) => {
      setState((prev) => {
        const target = prev.menuProducts.find((p) => p.id === productId);
        if (!target) return prev;
        return {
          ...prev,
          menuProducts: prev.menuProducts.map((p) =>
            p.id === productId
              ? { ...p, ...patch, updatedAt: new Date().toISOString() }
              : p
          ),
          activities: [
            {
              id: `act-price-${Date.now()}`,
              type: 'system' as const,
              title: 'Cập nhật giá bán',
              detail: target.hasSizes
                ? `${target.name} · M ${(patch.priceM ?? target.priceM ?? 0).toLocaleString('vi-VN')} ₫ / L ${(patch.priceL ?? target.priceL ?? 0).toLocaleString('vi-VN')} ₫`
                : `${target.name} · ${(patch.price ?? target.price ?? 0).toLocaleString('vi-VN')} ₫`,
              createdAt: new Date().toISOString(),
              source: 'live' as const,
            },
            ...prev.activities,
          ].slice(0, 50),
        };
      });
    },
    []
  );

  const addMenuCategory = useCallback((category: MenuCategory) => {
    setState((prev) => ({
      ...prev,
      menuCategories: [...prev.menuCategories, category],
      activities: [
        {
          id: `act-cat-${Date.now()}`,
          type: 'system' as const,
          title: 'Thêm danh mục mới',
          detail: category.name,
          createdAt: new Date().toISOString(),
          source: 'live' as const,
        },
        ...prev.activities,
      ].slice(0, 50),
    }));
  }, []);

  const updateMenuCategory = useCallback(
    (categoryId: string, patch: { name: string; description?: string }) => {
      setState((prev) => ({
        ...prev,
        menuCategories: prev.menuCategories.map((c) =>
          c.id === categoryId ? { ...c, ...patch } : c
        ),
      }));
    },
    []
  );

  const deleteMenuCategory = useCallback((categoryId: string) => {
    setState((prev) => {
      const hasProducts = prev.menuProducts.some(
        (p) => p.categoryId === categoryId
      );
      if (hasProducts) return prev;
      return {
        ...prev,
        menuCategories: prev.menuCategories.filter((c) => c.id !== categoryId),
      };
    });
  }, []);

  const upsertMenuTopping = useCallback((topping: MenuTopping) => {
    setState((prev) => {
      const exists = prev.menuToppings.some((t) => t.id === topping.id);
      return {
        ...prev,
        menuToppings: exists
          ? prev.menuToppings.map((t) => (t.id === topping.id ? topping : t))
          : [...prev.menuToppings, topping],
        activities: [
          {
            id: `act-top-${Date.now()}`,
            type: 'system' as const,
            title: exists ? 'Cập nhật topping' : 'Thêm topping mới',
            detail: `${topping.name} · ${topping.price.toLocaleString('vi-VN')} ₫`,
            createdAt: new Date().toISOString(),
            source: 'live' as const,
          },
          ...prev.activities,
        ].slice(0, 50),
      };
    });
  }, []);

  const toggleToppingAvailable = useCallback((toppingId: string) => {
    setState((prev) => ({
      ...prev,
      menuToppings: prev.menuToppings.map((t) =>
        t.id === toppingId
          ? {
              ...t,
              isAvailable: !t.isAvailable,
              updatedAt: new Date().toISOString(),
            }
          : t
      ),
    }));
  }, []);

  const deleteMenuTopping = useCallback((toppingId: string) => {
    setState((prev) => ({
      ...prev,
      menuToppings: prev.menuToppings.filter((t) => t.id !== toppingId),
      menuProducts: prev.menuProducts.map((p) => ({
        ...p,
        toppingIds: p.toppingIds.filter((id) => id !== toppingId),
      })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearSampleData = useCallback(() => {
    setState((prev) => {
      const liveOrders = prev.orders.filter((o) => o.source === 'live');
      const liveExpenses = prev.expenses.filter((e) => e.source === 'live');
      const liveTables = prev.tables.filter((t) => t.source === 'live');
      const liveInventory = prev.inventory.filter((i) => i.source === 'live');
      const liveInventoryTx = prev.inventoryTransactions.filter(
        (tx) => tx.source === 'live'
      );
      const livePurchaseOrders = prev.purchaseOrders.filter(
        (po) => po.source === 'live'
      );
      const liveCustomers = prev.customers.filter((c) => c.source === 'live');
      const liveStaff = prev.staff.filter((s) => s.source === 'live');
      const liveActivities = prev.activities.filter((a) => a.source === 'live');
      const liveNotifications = prev.notifications.filter(
        (n) => n.source === 'live'
      );
      const nowIso = new Date().toISOString();

      return {
        ...prev,
        orders: liveOrders,
        expenses: liveExpenses,
        tables: liveTables,
        inventory: liveInventory,
        inventoryTransactions: liveInventoryTx,
        purchaseOrders: livePurchaseOrders,
        customers: liveCustomers,
        staff: liveStaff,
        activities: [
          {
            id: `act-live-${Date.now()}`,
            type: 'system' as const,
            title: 'Đã xóa dữ liệu mẫu',
            detail: 'Hệ thống giữ nguyên thực đơn và chỉ còn lại các giao dịch thật.',
            createdAt: nowIso,
            source: 'live' as const,
          },
          ...liveActivities,
        ],
        notifications: [
          {
            id: `notif-live-${Date.now()}`,
            title: 'Đã xóa toàn bộ dữ liệu mẫu',
            message:
              'Hệ thống hiện chỉ giữ lại giao dịch thật và toàn bộ thực đơn quán.',
            createdAt: nowIso,
            read: false,
            category: 'system' as const,
            source: 'live' as const,
          },
          ...liveNotifications,
        ],
      };
    });
  }, []);

  const restoreSampleData = useCallback(() => {
    const now = new Date();
    setState((prev) => {
      const liveOrders = prev.orders.filter((o) => o.source === 'live');
      const liveExpenses = prev.expenses.filter((e) => e.source === 'live');
      const liveTables = prev.tables.filter((t) => t.source === 'live');
      const liveInventory = prev.inventory.filter((i) => i.source === 'live');
      const liveInventoryTx = prev.inventoryTransactions.filter(
        (tx) => tx.source === 'live'
      );
      const livePurchaseOrders = prev.purchaseOrders.filter(
        (po) => po.source === 'live'
      );
      const liveCustomers = prev.customers.filter((c) => c.source === 'live');
      const liveStaff = prev.staff.filter((s) => s.source === 'live');
      const liveActivities = prev.activities.filter((a) => a.source === 'live');
      const liveNotifications = prev.notifications.filter(
        (n) => n.source === 'live'
      );

      return {
        ...prev,
        orders: [...liveOrders, ...createSampleOrders(now)].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        expenses: [...liveExpenses, ...createSampleExpenses(now)].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        tables: [...liveTables, ...createSampleTables(now)],
        inventory: [...liveInventory, ...createSampleInventory(now)],
        inventoryTransactions: [
          ...liveInventoryTx,
          ...createSampleInventoryTransactions(now),
        ],
        purchaseOrders: [
          ...livePurchaseOrders,
          ...createSamplePurchaseOrders(now),
        ].sort(
          (a, b) =>
            new Date(b.importDate).getTime() - new Date(a.importDate).getTime()
        ),
        customers: [...liveCustomers, ...createSampleCustomers(now)],
        staff: [...liveStaff, ...createSampleStaff()],
        activities: [...liveActivities, ...createSampleActivities(now)].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        notifications: [...liveNotifications, ...createSampleNotifications(now)],
        settings: { ...prev.settings, showSampleData: true },
      };
    });
  }, []);

  const restoreFromBackupState = useCallback((nextState: AppDataState) => {
    const nowIso = new Date().toISOString();
    const withLog: AppDataState = {
      ...nextState,
      activities: [
        {
          id: `act-restore-${Date.now()}`,
          type: 'system' as const,
          title: 'Phục hồi dữ liệu từ bản sao lưu JSON',
          detail: `${nextState.orders.length} đơn hàng · ${nextState.menuProducts.length} món · ${nextState.expenses.length} khoản chi`,
          createdAt: nowIso,
          source: 'live' as const,
        },
        ...nextState.activities,
      ].slice(0, 80),
    };
    persistAppState(withLog);
    setState(withLog);
    notifyDataUpdated();
  }, []);

  const updateGsConfig = useCallback((patch: Partial<GoogleSheetsConfig>) => {
    const updated = databaseService.updateConfig(patch);
    setGsConfig(updated);
    if (!updated.enabled) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'local',
        message: 'Đang chạy ở chế độ LocalStorage cục bộ.',
      }));
    }
  }, []);

  const testGsConnection = useCallback(async () => {
    setSyncStatus((prev) => ({
      ...prev,
      state: 'checking',
      message: 'Đang kiểm tra kết nối tới Google Apps Script...',
    }));
    const res = await databaseService.testConnection();
    const nextCfg = databaseService.getConfig();
    setGsConfig(nextCfg);
    if (res.success && res.data) {
      setSyncStatus({
        state: 'connected',
        message: res.message || 'Kết nối thành công.',
        latencyMs: res.latencyMs,
        lastCheckedAt: new Date().toISOString(),
        sheetCount: res.data.sheetCount,
        apiVersion: res.data.apiVersion,
      });
      return {
        ok: true,
        message: `Kết nối thành công tới "${res.data.spreadsheetName}" (${res.data.sheetCount} sheets · ${res.latencyMs}ms).`,
      };
    }
    setSyncStatus({
      state: 'error',
      message: res.message || 'Không thể kết nối.',
      latencyMs: res.latencyMs || null,
      lastCheckedAt: new Date().toISOString(),
      sheetCount: null,
      apiVersion: null,
    });
    return { ok: false, message: res.message || 'Kết nối thất bại.' };
  }, []);

  const initGsDatabase = useCallback(async () => {
    setSyncStatus((prev) => ({
      ...prev,
      state: 'syncing',
      message: 'Đang khởi tạo/kiểm tra 21 sheets...',
    }));
    const res = await databaseService.initDatabase();
    if (res.success && res.data) {
      const nextCfg = databaseService.updateConfig({
        spreadsheetName: res.data.spreadsheetName || databaseService.getConfig().spreadsheetName,
        lastRemoteVersion: res.data.dbVersion ?? databaseService.getConfig().lastRemoteVersion,
      });
      setGsConfig(nextCfg);
      setSyncStatus((prev) => ({
        ...prev,
        state: 'connected',
        latencyMs: res.latencyMs,
        lastCheckedAt: new Date().toISOString(),
        sheetCount: res.data.totalSheets ?? 21,
        message: res.message,
      }));
      return {
        ok: true,
        message: `Đã khởi tạo/kiểm tra ${res.data.totalSheets ?? 21} sheets (tạo mới: ${res.data.createdSheets?.length ?? 0}).`,
      };
    }
    setSyncStatus((prev) => ({
      ...prev,
      state: 'error',
      message: res.message,
    }));
    return { ok: false, message: res.message || 'Khởi tạo 21 sheets thất bại.' };
  }, []);

  const syncFromSheets = useCallback(async () => {
    setSyncStatus((prev) => ({
      ...prev,
      state: 'syncing',
      message: 'Đang đồng bộ dữ liệu từ Google Sheets...',
    }));
    const res = await databaseService.fetchSnapshot();
    const nextCfg = databaseService.getConfig();
    setGsConfig(nextCfg);
    if (res.success && res.data) {
      setState((prev) => mergeSnapshotIntoState(prev, res.data!));
      setSyncStatus((prev) => ({
        ...prev,
        state: 'connected',
        latencyMs: res.latencyMs,
        lastCheckedAt: new Date().toISOString(),
        message: `Đã đồng bộ (DB v${res.data!.dbVersion}).`,
      }));
      return {
        ok: true,
        message: `Đã đồng bộ từ "${res.data.spreadsheetName}" (DB v${res.data.dbVersion} · ${res.latencyMs}ms).`,
      };
    }
    setSyncStatus((prev) => ({
      ...prev,
      state: 'error',
      latencyMs: res.latencyMs || null,
      message: res.message || 'Đồng bộ thất bại.',
    }));
    return { ok: false, message: res.message || 'Đồng bộ thất bại.' };
  }, []);

  const migrateLocalToSheets = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
    result?: GoogleSheetsMigrationResult | null;
  }> => {
    setSyncStatus((prev) => ({
      ...prev,
      state: 'syncing',
      message: 'Đang chuyển dữ liệu LocalStorage → Google Sheets...',
    }));
    const res = await databaseService.migrateLocalState(state);
    setGsConfig(databaseService.getConfig());
    if (res.success && res.data) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'connected',
        latencyMs: res.latencyMs,
        lastCheckedAt: new Date().toISOString(),
        message: `Đã di chuyển ${res.data!.totalInserted} bản ghi.`,
      }));
      return {
        ok: true,
        message: `Di chuyển thành công: thêm ${res.data.totalInserted} bản ghi, bỏ qua ${res.data.totalSkipped} bản ghi trùng.`,
        result: res.data,
      };
    }
    setSyncStatus((prev) => ({
      ...prev,
      state: 'error',
      message: res.message || 'Di chuyển dữ liệu thất bại.',
    }));
    return { ok: false, message: res.message || 'Di chuyển dữ liệu thất bại.' };
  }, [state]);

  // Lightweight DB_VERSION polling (avoids re-downloading the entire database continuously)
  useEffect(() => {
    if (!gsConfig.enabled || !gsConfig.autoSyncEnabled || !gsConfig.webAppUrl) {
      return;
    }
    let cancelled = false;
    const intervalMs = Math.max(10, gsConfig.pollIntervalSeconds) * 1000;

    const timer = window.setInterval(async () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      const check = await databaseService.checkVersion();
      if (cancelled) return;
      if (check.success && check.data) {
        const currentCfg = databaseService.getConfig();
        if (check.data.dbVersion > currentCfg.lastRemoteVersion) {
          const snap = await databaseService.fetchSnapshot();
          if (!cancelled && snap.success && snap.data) {
            setGsConfig(databaseService.getConfig());
            setState((prev) => mergeSnapshotIntoState(prev, snap.data!));
            setSyncStatus((prev) => ({
              ...prev,
              state: 'connected',
              latencyMs: snap.latencyMs,
              lastCheckedAt: new Date().toISOString(),
              message: `Tự đồng bộ (DB v${snap.data!.dbVersion}).`,
            }));
          }
        }
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [gsConfig.enabled, gsConfig.autoSyncEnabled, gsConfig.webAppUrl, gsConfig.pollIntervalSeconds]);

  return {
    state,
    gsConfig,
    syncStatus,
    updateGsConfig,
    testGsConnection,
    initGsDatabase,
    syncFromSheets,
    migrateLocalToSheets,
    setTheme,
    toggleTheme,
    updateSettings,
    addOrder,
    addExpense,
    upsertExpense,
    deleteExpense,
    addInventoryTransaction,
    completePosOrder,
    addTable,
    updateTableInfo,
    deleteTable,
    setTableStatus,
    saveOpenTableOrder,
    addItemToTableOrder,
    removeItemFromTableOrder,
    transferTable,
    mergeTables,
    closeTable,
    cancelOrder,
    refundOrder,
    upsertInventoryItem,
    deleteInventoryItem,
    adjustInventoryStock,
    upsertProductRecipe,
    deleteProductRecipe,
    upsertSupplier,
    deleteSupplier,
    upsertPurchaseOrder,
    confirmPurchaseOrder,
    cancelPurchaseOrder,
    upsertCustomer,
    deleteCustomer,
    adjustCustomerPoints,
    updateMembershipTiers,
    upsertPromotion,
    togglePromotionActive,
    deletePromotion,
    upsertStaffMember,
    deleteStaffMember,
    upsertAccount,
    toggleAccountLock,
    updateAccountPassword,
    syncActiveUserFromSession,
    recordLogoutActivity,
    upsertMenuProduct,
    deleteMenuProduct,
    toggleProductHidden,
    updateProductPrice,
    addMenuCategory,
    updateMenuCategory,
    deleteMenuCategory,
    upsertMenuTopping,
    toggleToppingAvailable,
    deleteMenuTopping,
    markNotificationRead,
    markAllNotificationsRead,
    clearSampleData,
    restoreSampleData,
    restoreFromBackupState,
  };
}
