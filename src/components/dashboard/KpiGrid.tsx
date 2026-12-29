import { formatNumber, formatVND } from '../../utils/format';

export interface DashboardSummary {
  todayRevenue: number;
  todayOrderCount: number;
  monthRevenue: number;
  monthOrderCount: number;
  periodRevenue: number;
  orderCount: number;
  liveOrderCount: number;
  itemsSold: number;
  totalExpenses: number;
  estimatedProfit: number;
  activeTableCount: number;
  totalTableCount: number;
  inventoryValue: number;
  lowStockCount: number;
  rangeLabel: string;
  hasSample: boolean;
}

interface KpiGridProps {
  summary: DashboardSummary;
}

export function KpiGrid({ summary }: KpiGridProps) {
  const isProfitPositive = summary.estimatedProfit >= 0;
  const avgOrderValue =
    summary.orderCount > 0 ? summary.periodRevenue / summary.orderCount : 0;
  const profitMargin =
    summary.periodRevenue > 0
      ? (summary.estimatedProfit / summary.periodRevenue) * 100
      : 0;

  const cards = [
    {
      label: 'Doanh thu hôm nay',
      value: formatVND(summary.todayRevenue),
      meta: `${formatNumber(summary.todayOrderCount)} đơn hợp lệ hôm nay`,
      accentClass: 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
    {
      label: 'Doanh thu tháng này',
      value: formatVND(summary.monthRevenue),
      meta: `${formatNumber(summary.monthOrderCount)} đơn trong tháng`,
      accentClass: 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
    {
      label: 'Tổng đơn hàng',
      value: formatNumber(summary.orderCount),
      meta: `${summary.rangeLabel} · ${formatNumber(summary.liveOrderCount)} giao dịch thật`,
      accentClass: 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
    {
      label: 'Sản phẩm đã bán',
      value: formatNumber(summary.itemsSold),
      meta: `TB ${formatVND(avgOrderValue)} / đơn`,
      accentClass: 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
    {
      label: 'Tổng chi phí',
      value: formatVND(summary.totalExpenses),
      meta: `Ghi nhận trong ${summary.rangeLabel}`,
      accentClass: 'text-[#A87952] dark:text-[#C49368]',
    },
    {
      label: 'Lợi nhuận tạm tính',
      value: formatVND(summary.estimatedProfit),
      meta:
        summary.periodRevenue > 0
          ? `${isProfitPositive ? 'Biên lãi' : 'Tạm lỗ'} ${Math.abs(
              profitMargin
            ).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`
          : `Kỳ lọc: ${summary.rangeLabel}`,
      accentClass: isProfitPositive
        ? 'text-[#5A6B49] dark:text-[#9CB086]'
        : 'text-[#B5473C] dark:text-[#E58A80]',
    },
    {
      label: 'Bàn đang hoạt động',
      value: `${formatNumber(summary.activeTableCount)} / ${formatNumber(
        summary.totalTableCount
      )}`,
      meta:
        summary.totalTableCount > 0
          ? `Công suất ${Math.round(
              (summary.activeTableCount / summary.totalTableCount) * 100
            )}%`
          : 'Chưa có dữ liệu bàn',
      accentClass: 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
    {
      label: 'Giá trị hàng tồn kho',
      value: formatVND(summary.inventoryValue),
      meta:
        summary.lowStockCount > 0
          ? `${formatNumber(summary.lowStockCount)} nguyên liệu cần nhập`
          : 'Đủ định mức tồn kho',
      accentClass:
        summary.lowStockCount > 0
          ? 'text-[#A87952] dark:text-[#C49368]'
          : 'text-[#3B2924] dark:text-[#F5F0E8]',
    },
  ];

  return (
    <section
      aria-label="8 chỉ số thống kê chính"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 flex flex-col justify-between gap-3 transition-colors"
        >
          <h3 className="text-[13px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
            {card.label}
          </h3>
          <div>
            <div
              className={`text-[21px] sm:text-[22px] font-semibold tracking-tight font-mono tabular-nums leading-tight ${card.accentClass}`}
            >
              {card.value}
            </div>
            <p className="mt-1.5 text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
              {card.meta}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
