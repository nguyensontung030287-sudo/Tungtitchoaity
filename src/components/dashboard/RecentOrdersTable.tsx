import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { OrderRecord, OrderStatus } from '../../types';
import { formatShortTime, formatVND } from '../../utils/format';

interface RecentOrdersTableProps {
  orders: OrderRecord[];
  activeSourceFilterLabel: string;
  onResetSourceFilter: () => void;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  completed: 'Hoàn thành',
  preparing: 'Đang phục vụ',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
};

const STATUS_COLOR: Record<OrderStatus, string> = {
  completed: 'text-[#5A6B49] dark:text-[#9CB086]',
  preparing: 'text-[#A87952] dark:text-[#C49368]',
  cancelled: 'text-[#B5473C] dark:text-[#E58A80]',
  refunded: 'text-[#1D4ED8] dark:text-[#93C5FD]',
};

type StatusFilter = 'all' | OrderStatus;

export function RecentOrdersTable({
  orders,
  activeSourceFilterLabel,
  onResetSourceFilter,
}: RecentOrdersTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) {
          return false;
        }
        if (!q) return true;
        const itemNames = order.items.map((i) => i.productName).join(' ').toLowerCase();
        return (
          order.code.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.tableLabel.toLowerCase().includes(q) ||
          itemNames.includes(q)
        );
      })
      .slice(0, 12);
  }, [orders, searchQuery, statusFilter]);

  const statusTabs: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'completed', label: 'Hoàn thành' },
    { id: 'preparing', label: 'Đang phục vụ' },
    { id: 'cancelled', label: 'Đã hủy' },
    { id: 'refunded', label: 'Hoàn tiền' },
  ];

  return (
    <section
      aria-label="Danh sách đơn hàng gần đây"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden transition-colors"
    >
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-[#E4DBD0] dark:border-[#362B26] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Đơn hàng gần đây
          </h2>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Hiển thị tối đa 12 đơn mới nhất
            <span aria-hidden="true"> · </span>
            Nguồn: {activeSourceFilterLabel}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, khách, món..."
              aria-label="Tìm kiếm đơn hàng"
              className="w-full sm:w-[230px] h-9 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-[13px] text-[#3B2924] dark:text-[#F5F0E8] placeholder:text-[#68554D]/70 dark:placeholder:text-[#B9ACA1]/60 focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          {/* Status Segmented Filter */}
          <div
            className="flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] overflow-x-auto"
            role="group"
            aria-label="Lọc trạng thái đơn hàng"
          >
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Content */}
      {filteredOrders.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
            {orders.length === 0
              ? 'Chưa có giao dịch thật nào được ghi nhận'
              : 'Không tìm thấy đơn hàng phù hợp'}
          </p>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1.5 max-w-md mx-auto leading-relaxed">
            {orders.length === 0
              ? 'Phân hệ Bán hàng POS ở giai đoạn tiếp theo sẽ lưu trực tiếp các giao dịch thật tại đây, tách biệt hoàn toàn với dữ liệu mẫu.'
              : 'Thử thay đổi từ khóa tìm kiếm hoặc chọn lại trạng thái đơn hàng.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            {orders.length === 0 ? (
              <button
                type="button"
                onClick={onResetSourceFilter}
                className="px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Xem cả dữ liệu mẫu
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[12px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-3 pl-5 sm:pl-6 pr-3 whitespace-nowrap">Mã đơn</th>
                <th className="py-3 px-3 whitespace-nowrap">Thời gian</th>
                <th className="py-3 px-3 whitespace-nowrap">Khách &amp; Bàn</th>
                <th className="py-3 px-3">Món đặt</th>
                <th className="py-3 px-3 whitespace-nowrap">Nguồn</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-3 whitespace-nowrap">Thanh toán</th>
                <th className="py-3 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
                  Tổng tiền
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 text-[13px]">
              {filteredOrders.map((order) => {
                const totalQty = order.items.reduce(
                  (sum, item) => sum + item.quantity,
                  0
                );
                const firstItem = order.items[0]?.productName ?? '—';
                const itemSummary =
                  order.items.length > 1
                    ? `${firstItem} +${order.items.length - 1} món`
                    : firstItem;

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-[#F5F0E8]/55 dark:hover:bg-[#2D2420]/55 transition-colors"
                  >
                    <td className="py-3 pl-5 sm:pl-6 pr-3 font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap tabular-nums">
                      {order.code}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap tabular-nums">
                      {formatShortTime(order.createdAt)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                        {order.customerName}
                      </span>
                      <span className="text-[#68554D] dark:text-[#B9ACA1] text-xs ml-1.5">
                        · {order.tableLabel}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#3B2924] dark:text-[#F5F0E8] max-w-[260px]">
                      <div className="truncate" title={order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}>
                        {itemSummary}
                      </div>
                      <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                        {totalQty} sản phẩm
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-xs font-medium">
                      {order.source === 'live' ? (
                        <span className="text-[#5A6B49] dark:text-[#9CB086]">
                          Giao dịch thật
                        </span>
                      ) : (
                        <span className="text-[#68554D] dark:text-[#B9ACA1]">
                          Dữ liệu mẫu
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-xs font-medium">
                      <span className={STATUS_COLOR[order.status]}>
                        {STATUS_LABEL[order.status]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                      {order.paymentMethod}
                    </td>
                    <td className="py-3 pl-3 pr-5 sm:pr-6 text-right font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap tabular-nums">
                      {formatVND(order.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
