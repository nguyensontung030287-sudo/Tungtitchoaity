import {
  CustomerPromotion,
  CustomerRecord,
  MembershipTierConfig,
  MembershipTierId,
  OrderRecord,
} from '../types';

export const TIER_ORDER: MembershipTierId[] = [
  'member',
  'silver',
  'gold',
  'diamond',
];

export function getTierRank(tierId: MembershipTierId): number {
  return TIER_ORDER.indexOf(tierId);
}

export function resolveCustomerTier(
  totalSpent: number,
  tiers: MembershipTierConfig[]
): MembershipTierConfig {
  const sorted = [...tiers].sort((a, b) => b.minSpend - a.minSpend);
  return (
    sorted.find((t) => totalSpent >= t.minSpend) ??
    sorted[sorted.length - 1] ?? {
      id: 'member',
      name: 'Thành viên',
      minSpend: 0,
      pointsPer10k: 1,
      defaultDiscountPercent: 0,
      description: 'Tích điểm cho mỗi hóa đơn',
    }
  );
}

export function getNextTier(
  currentTierId: MembershipTierId,
  tiers: MembershipTierConfig[]
): MembershipTierConfig | null {
  const sortedAsc = [...tiers].sort((a, b) => a.minSpend - b.minSpend);
  const idx = sortedAsc.findIndex((t) => t.id === currentTierId);
  if (idx === -1 || idx >= sortedAsc.length - 1) return null;
  return sortedAsc[idx + 1];
}

export function getCustomerOrders(
  customer: CustomerRecord,
  orders: OrderRecord[]
): OrderRecord[] {
  const cleanPhone = customer.phone.replace(/\s+/g, '');
  const lowerName = customer.name.trim().toLowerCase();

  return orders.filter((order) => {
    if (order.customerId) {
      return order.customerId === customer.id;
    }
    if (cleanPhone && order.customerPhone) {
      return order.customerPhone.replace(/\s+/g, '') === cleanPhone;
    }
    return (
      lowerName !== '' &&
      lowerName !== 'khách lẻ' &&
      order.customerName.trim().toLowerCase() === lowerName
    );
  });
}

export interface CustomerComputedStats {
  orderCount: number;
  totalSpent: number;
  tier: MembershipTierConfig;
  nextTier: MembershipTierConfig | null;
  orders: OrderRecord[];
}

export function computeCustomerStats(
  customer: CustomerRecord,
  orders: OrderRecord[],
  tiers: MembershipTierConfig[]
): CustomerComputedStats {
  const linked = getCustomerOrders(customer, orders);
  const validOrders = linked.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'refunded'
  );
  const totalSpent = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const tier = resolveCustomerTier(totalSpent, tiers);
  const nextTier = getNextTier(tier.id, tiers);

  return {
    orderCount: validOrders.length,
    totalSpent,
    tier,
    nextTier,
    orders: linked,
  };
}

export function calculatePointsEarned(
  totalAmount: number,
  tier: MembershipTierConfig
): number {
  if (totalAmount <= 0 || tier.pointsPer10k <= 0) return 0;
  return Math.floor((totalAmount / 10_000) * tier.pointsPer10k);
}

export function isPromotionEligible(
  promo: CustomerPromotion,
  tierId: MembershipTierId,
  subtotal: number
): boolean {
  if (!promo.isActive) return false;
  if (subtotal < promo.minOrderAmount) return false;
  return getTierRank(tierId) >= getTierRank(promo.minTier);
}

export function calculatePromotionDiscount(
  promo: CustomerPromotion,
  subtotal: number
): number {
  if (subtotal <= 0) return 0;
  const raw =
    promo.discountType === 'percent'
      ? Math.round((subtotal * promo.discountValue) / 100)
      : promo.discountValue;
  return Math.min(subtotal, Math.max(0, raw));
}

export function generateNextCustomerCode(existing: CustomerRecord[]): string {
  const maxNum = existing.reduce((max, c) => {
    const m = /^KH-(\d+)$/i.exec(c.code.trim());
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  return `KH-${String(maxNum + 1).padStart(4, '0')}`;
}
