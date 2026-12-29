import { useMemo, useState } from 'react';
import {
  Award,
  Coins,
  Eye,
  Pencil,
  Plus,
  Search,
  Tag,
  Users,
} from 'lucide-react';
import {
  CustomerPromotion,
  CustomerRecord,
  MembershipTierConfig,
  MembershipTierId,
  OrderRecord,
} from '../../types';
import { computeCustomerStats } from '../../utils/customers';
import { formatVND } from '../../utils/format';
import { CustomerDetailDrawer } from './CustomerDetailDrawer';
import { CustomerModal } from './CustomerModal';
import { PromotionsTab } from './PromotionsTab';
import { TiersConfigTab } from './TiersConfigTab';

interface CustomersPageProps {
  customers: CustomerRecord[];
  orders: OrderRecord[];
  tiers: MembershipTierConfig[];
  promotions: CustomerPromotion[];
  showSampleData: boolean;
  onUpsertCustomer: (customer: CustomerRecord) => void;
  onDeleteCustomer: (customerId: string) => void;
  onAdjustPoints: (customerId: string, delta: number, reason: string) => void;
  onSaveTiers: (tiers: MembershipTierConfig[]) => void;
  onUpsertPromotion: (promo: CustomerPromotion) => void;
  onTogglePromotionActive: (promoId: string) => void;
  onDeletePromotion: (promoId: string) => void;
}

type ActiveTab = 'list' | 'promotions' | 'tiers';

export function CustomersPage({
  customers,
  orders,
  tiers,
  promotions,
  showSampleData,
  onUpsertCustomer,
  onDeleteCustomer,
  onAdjustPoints,
  onSaveTiers,
  onUpsertPromotion,
  onTogglePromotionActive,
  onDeletePromotion,
}: CustomersPageProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | MembershipTierId>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );

  const visibleCustomers = useMemo(
    () =>
      showSampleData
        ? customers
        : customers.filter((c) => c.source === 'live'),
    [customers, showSampleData]
  );

  const visibleOrders = useMemo(
    () => (showSampleData ? orders : orders.filter((o) => o.source === 'live')),
    [orders, showSampleData]
  );

  const enriched = useMemo(
    () =>
      visibleCustomers.map((customer) => ({
        customer,
        stats: computeCustomerStats(customer, visibleOrders, tiers),
      })),
    [visibleCustomers, visibleOrders, tiers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter(({ customer, stats }) => {
        if (tierFilter !== 'all' && stats.tier.id !== tierFilter) return false;
        if (q) {
          return (
            customer.code.toLowerCase().includes(q) ||
            customer.name.toLowerCase().includes(q) ||
            customer.phone.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.stats.totalSpent - a.stats.totalSpent);
  }, [enriched, search, tierFilter]);

  const kpis = useMemo(() => {
    const totalMembers = enriched.length;
    const totalPoints = enriched.reduce(
      (sum, row) => sum + row.customer.points,
      0
    );
    const totalMemberSpend = enriched.reduce(
      (sum, row) => sum + row.stats.totalSpent,
      0
    );
    const vipCount = enriched.filter(
      (row) => row.stats.tier.id === 'gold' || row.stats.tier.id === 'diamond'
    ).length;
    return { totalMembers, totalPoints, totalMemberSpend, vipCount };
  }, [enriched]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2E201C] dark:text-[#F5F0E8]">
            Quản lý khách hàng
          </h1>
          <p className="text-sm text-[#7D6B62] dark:text-[#B9AAA1] mt-1">
            Hồ sơ thành viên, lịch sử mua hàng, tích điểm và ưu đãi phân hạng liên kết trực tiếp với POS
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCustomer(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm khách hàng
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Tổng thành viên
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
              {kpis.totalMembers}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
            <Users className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Hạng Vàng / Kim cương
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#A87952] mt-1">
              {kpis.vipCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#A87952] flex items-center justify-center">
            <Award className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Tổng chi tiêu KH
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
              {formatVND(kpis.totalMemberSpend)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#EEF2E8] dark:bg-[#2B3422] text-[#4E613B] dark:text-[#B6C8A3] flex items-center justify-center">
            <Tag className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Điểm đang lưu hành
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
              {kpis.totalPoints.toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#A87952] flex items-center justify-center">
            <Coins className="w-4.5 h-4.5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE8DC] dark:bg-[#1E1512] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'list'
              ? 'bg-white dark:bg-[#2E211D] text-[#2E201C] dark:text-[#F5F0E8] shadow-xs'
              : 'text-[#6F5D54] dark:text-[#B9AAA1]'
          }`}
        >
          <Users className="w-4 h-4" />
          Danh sách ({visibleCustomers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('promotions')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'promotions'
              ? 'bg-white dark:bg-[#2E211D] text-[#2E201C] dark:text-[#F5F0E8] shadow-xs'
              : 'text-[#6F5D54] dark:text-[#B9AAA1]'
          }`}
        >
          <Tag className="w-4 h-4" />
          Ưu đãi ({promotions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tiers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'tiers'
              ? 'bg-white dark:bg-[#2E211D] text-[#2E201C] dark:text-[#F5F0E8] shadow-xs'
              : 'text-[#6F5D54] dark:text-[#B9AAA1]'
          }`}
        >
          <Award className="w-4 h-4" />
          Phân hạng ({tiers.length})
        </button>
      </div>

      {activeTab === 'promotions' ? (
        <PromotionsTab
          promotions={promotions}
          tiers={tiers}
          onUpsertPromotion={onUpsertPromotion}
          onToggleActive={onTogglePromotionActive}
          onDeletePromotion={onDeletePromotion}
        />
      ) : activeTab === 'tiers' ? (
        <TiersConfigTab tiers={tiers} onSaveTiers={onSaveTiers} />
      ) : (
        <div className="space-y-4">
          {/* Search & Tier filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8B786E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo mã KH, họ tên, số điện thoại..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#42322C] bg-white dark:bg-[#261B18] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </div>

            <select
              value={tierFilter}
              onChange={(e) =>
                setTierFilter(e.target.value as 'all' | MembershipTierId)
              }
              className="px-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#42322C] bg-white dark:bg-[#261B18] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
            >
              <option value="all">Tất cả hạng</option>
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  Hạng {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[820px]">
                <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
                  <tr>
                    <th className="py-3 px-4 text-left">Mã KH</th>
                    <th className="py-3 px-4 text-left">Họ tên</th>
                    <th className="py-3 px-4 text-left">Số điện thoại</th>
                    <th className="py-3 px-4 text-left">Ngày sinh</th>
                    <th className="py-3 px-4 text-right">Lượt mua</th>
                    <th className="py-3 px-4 text-right">Tổng đã chi</th>
                    <th className="py-3 px-4 text-right">Điểm</th>
                    <th className="py-3 px-4 text-left">Hạng</th>
                    <th className="py-3 px-4 text-right w-24">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-10 text-center text-sm text-[#7D6B62] dark:text-[#B9AAA1]"
                      >
                        Không tìm thấy khách hàng phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filtered.map(({ customer, stats }) => (
                      <tr
                        key={customer.id}
                        className="hover:bg-[#FAF7F2]/70 dark:hover:bg-[#2E211D]/50 transition-colors cursor-pointer"
                        onClick={() => setSelectedCustomerId(customer.id)}
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF]">
                          {customer.code}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                          {customer.name}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#5A4942] dark:text-[#D9CCC3]">
                          {customer.phone || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#5A4942] dark:text-[#D9CCC3]">
                          {customer.birthDate
                            ? customer.birthDate.split('-').reverse().join('/')
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                          {stats.orderCount}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                          {formatVND(stats.totalSpent)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums text-[#A87952]">
                          {customer.points}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#3B2924] dark:text-[#E8DACB]">
                          {stats.tier.name}
                        </td>
                        <td
                          className="py-3 px-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerId(customer.id)}
                              className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:bg-[#332520]"
                              title="Xem lịch sử & tích điểm"
                              aria-label={`Xem ${customer.name}`}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCustomer(customer);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:bg-[#332520]"
                              title="Chỉnh sửa"
                              aria-label={`Sửa ${customer.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <CustomerModal
        open={modalOpen}
        customer={editingCustomer}
        existingCustomers={customers}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={onUpsertCustomer}
      />

      <CustomerDetailDrawer
        customer={selectedCustomer}
        orders={visibleOrders}
        tiers={tiers}
        onClose={() => setSelectedCustomerId(null)}
        onEdit={(c) => {
          setSelectedCustomerId(null);
          setEditingCustomer(c);
          setModalOpen(true);
        }}
        onDelete={onDeleteCustomer}
        onAdjustPoints={onAdjustPoints}
      />
    </div>
  );
}
