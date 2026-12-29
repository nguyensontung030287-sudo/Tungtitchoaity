import { formatNumber, formatVND } from '../../utils/format';
import { TopProductMetric } from './DashboardCharts';

interface TopProductsPanelProps {
  items: TopProductMetric[];
  rangeLabel: string;
}

export function TopProductsPanel({ items, rangeLabel }: TopProductsPanelProps) {
  const totalRevenue = items.reduce((sum, i) => sum + i.revenue, 0);
  const topList = items.slice(0, 6);

  return (
    <section
      aria-label="Sản phẩm bán chạy"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden flex flex-col"
    >
      <div className="p-5 border-b border-[#E4DBD0] dark:border-[#362B26]">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Sản phẩm bán chạy
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
          Tính từ đơn hàng hợp lệ trong {rangeLabel}
        </p>
      </div>

      {topList.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Chưa có sản phẩm bán ra trong kỳ lọc hiện tại.
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[12px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
                <th className="py-2.5 pl-5 pr-2 w-10">#</th>
                <th className="py-2.5 px-2">Sản phẩm</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">SL</th>
                <th className="py-2.5 pl-2 pr-5 text-right whitespace-nowrap">
                  Doanh thu
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 text-[13px]">
              {topList.map((item, idx) => {
                const share =
                  totalRevenue > 0 ? (item.revenue / totalRevenue) * 100 : 0;
                return (
                  <tr
                    key={item.productName}
                    className="hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50 transition-colors"
                  >
                    <td className="py-3 pl-5 pr-2 font-mono text-xs text-[#A87952] dark:text-[#C49368] tabular-nums">
                      0{idx + 1}
                    </td>
                    <td className="py-3 px-2 min-w-0">
                      <div className="font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                        {item.productName}
                      </div>
                      <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                        {item.category} · {share.toFixed(1)}%
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap tabular-nums">
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap tabular-nums">
                      {formatVND(item.revenue)}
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
