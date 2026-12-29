import {
  ExpenseCategory,
  ExpenseRecord,
  InventoryTransaction,
  OrderRecord,
} from '../types';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Tiền thuê mặt bằng',
  'Tiền điện',
  'Tiền nước',
  'Internet',
  'Lương nhân viên',
  'Nguyên vật liệu',
  'Sửa chữa',
  'Chi phí khác',
];

export function normalizeExpenseCategory(raw: string): ExpenseCategory {
  if ((EXPENSE_CATEGORIES as string[]).includes(raw)) {
    return raw as ExpenseCategory;
  }
  const lower = raw.toLowerCase();
  if (lower.includes('thuê') || lower.includes('mặt bằng')) {
    return 'Tiền thuê mặt bằng';
  }
  if (lower.includes('điện')) return 'Tiền điện';
  if (lower.includes('nước')) return 'Tiền nước';
  if (lower.includes('internet') || lower.includes('wifi') || lower.includes('mạng')) {
    return 'Internet';
  }
  if (lower.includes('nhân sự') || lower.includes('lương') || lower.includes('nhân viên')) {
    return 'Lương nhân viên';
  }
  if (lower.includes('nguyên') || lower.includes('vật liệu')) {
    return 'Nguyên vật liệu';
  }
  if (lower.includes('sửa') || lower.includes('bảo trì')) {
    return 'Sửa chữa';
  }
  return 'Chi phí khác';
}

export function canDeleteExpense(role: string): boolean {
  const normalized = role.trim().toLowerCase();
  return (
    normalized.includes('chủ') ||
    normalized.includes('quản lý') ||
    normalized.includes('admin') ||
    normalized.includes('owner') ||
    normalized.includes('manager')
  );
}

export function isCountableExpense(expense: ExpenseRecord): boolean {
  return !expense.isCogsRecorded;
}

export function computeExportCogs(
  transactions: InventoryTransaction[],
  range?: { startMs: number; endMs: number }
): number {
  return transactions.reduce((sum, tx) => {
    if (tx.type !== 'export' || !tx.orderCode) return sum;
    if (range) {
      const t = new Date(tx.createdAt).getTime();
      if (t < range.startMs || t > range.endMs) return sum;
    }
    const qty = Math.abs(tx.quantityChange);
    return sum + Math.round(qty * tx.unitCost);
  }, 0);
}

export interface ProfitBreakdown {
  revenue: number;
  operatingExpenses: number;
  excludedCogsExpenses: number;
  inventoryCogs: number;
  totalRecognizedCost: number;
  estimatedProfit: number;
  marginPercent: number;
}

/**
 * Single source of truth for profit across Dashboard and Expenses module.
 * Expenses flagged `isCogsRecorded` are excluded so raw material costs already
 * tracked via inventory recipe exports (COGS) are never double-counted.
 */
export function computeProfitBreakdown(
  orders: OrderRecord[],
  expenses: ExpenseRecord[],
  inventoryTransactions: InventoryTransaction[] = [],
  range?: { startMs: number; endMs: number }
): ProfitBreakdown {
  const revenue = orders.reduce((sum, o) => {
    if (o.status === 'cancelled' || o.status === 'refunded') return sum;
    if (range) {
      const t = new Date(o.createdAt).getTime();
      if (t < range.startMs || t > range.endMs) return sum;
    }
    return sum + o.totalAmount;
  }, 0);

  let operatingExpenses = 0;
  let excludedCogsExpenses = 0;

  expenses.forEach((exp) => {
    if (range) {
      const t = new Date(exp.createdAt).getTime();
      if (t < range.startMs || t > range.endMs) return;
    }
    if (exp.isCogsRecorded) {
      excludedCogsExpenses += exp.amount;
    } else {
      operatingExpenses += exp.amount;
    }
  });

  const inventoryCogs = computeExportCogs(inventoryTransactions, range);
  const totalRecognizedCost = operatingExpenses + inventoryCogs;
  const estimatedProfit = revenue - totalRecognizedCost;
  const marginPercent = revenue > 0 ? (estimatedProfit / revenue) * 100 : 0;

  return {
    revenue,
    operatingExpenses,
    excludedCogsExpenses,
    inventoryCogs,
    totalRecognizedCost,
    estimatedProfit,
    marginPercent,
  };
}
