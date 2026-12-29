import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { InventoryTransaction } from '../../types';
import {
  formatDecimal,
  formatFullDateTime,
  formatVND,
} from '../../utils/format';

interface InventoryHistoryTabProps {
  transactions: InventoryTransaction[];
}

const TX_TYPE_META: Record<
  InventoryTransaction['type'],
  { label: string; badgeClass: string }
> = {
  import: {
    label: 'Nhập kho',
    badgeClass:
      'bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 text-[#4F613E] dark:text-[#A4B88E] border-[#7B8B68]/35',
  },
  export: {
    label: 'Xuất kho',
    badgeClass:
      'bg-[#A87952]/12 dark:bg-[#C49368]/15 text-[#8A5D39] dark:text-[#E2B48D] border-[#A87952]/35',
  },
  stocktake: {
    label: 'Kiểm kê',
    badgeClass:
      'bg-[#2563EB]/10 dark:bg-[#60A5FA]/12 text-[#1D4ED8] dark:text-[#93C5FD] border-[#2563EB]/35',
  },
  adjust: {
    label: 'Điều chỉnh',
    badgeClass:
      'bg-[#68554D]/12 dark:bg-[#B9ACA1]/12 text-[#3B2924] dark:text-[#EAE0D7] border-[#68554D]/30',
  },
};

export function InventoryHistoryTab({ transactions }: InventoryHistoryTabProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | InventoryTransaction['type']>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (!q) return true;
        return [tx.itemName, tx.note ?? '', tx.orderCode ?? '', tx.actor ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [transactions, search, typeFilter]);

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên nguyên liệu, mã đơn, ghi chú..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
        </div>

        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-[#EDE6DA] dark:bg-[#2D2420] overflow-x-auto"
          role="group"
          aria-label="Lọc loại giao dịch kho"
        >
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'import', label: 'Nhập kho' },
              { id: 'export', label: 'Xuất kho' },
              { id: 'stocktake', label: 'Kiểm kê' },
              { id: 'adjust', label: 'Điều chỉnh' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                typeFilter === tab.id
                  ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                  : 'text-[#68554D] dark:text-[#B9ACA1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] bg-[#F5F0E8]/60 dark:bg-[#1E1714] text-[11.5px] font-semibold text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-3 px-4 whitespace-nowrap">Ngày giờ</th>
                <th className="py-3 px-3 whitespace-nowrap">Loại phiếu</th>
                <th className="py-3 px-3 whitespace-nowrap">Nguyên liệu</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Thay đổi</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Đơn giá</th>
                <th className="py-3 px-3 whitespace-nowrap">Mã đơn</th>
                <th className="py-3 px-3 whitespace-nowrap">Người thực hiện</th>
                <th className="py-3 px-4">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] text-[12.5px]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 px-4 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]"
                  >
                    Chưa có lịch sử nhập xuất kho phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const meta = TX_TYPE_META[tx.type];
                  const isPos = tx.quantityChange > 0;
                  const isNeg = tx.quantityChange < 0;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#F5F0E8]/45 dark:hover:bg-[#2D2420]/45"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                        {formatFullDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                        {tx.itemName}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isPos
                            ? 'text-[#5A6B49] dark:text-[#9CB086]'
                            : isNeg
                            ? 'text-[#B5473C] dark:text-[#E58A80]'
                            : 'text-[#68554D] dark:text-[#B9ACA1]'
                        }`}
                      >
                        {isPos ? '+' : ''}
                        {formatDecimal(tx.quantityChange, 3)} {tx.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                        {formatVND(tx.unitCost)}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#A87952] dark:text-[#C49368] whitespace-nowrap">
                        {tx.orderCode ?? '—'}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                        {tx.actor ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#68554D] dark:text-[#B9ACA1] max-w-[260px] truncate" title={tx.note}>
                        {tx.note ?? '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
