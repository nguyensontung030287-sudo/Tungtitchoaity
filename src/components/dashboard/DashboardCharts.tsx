import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import {
  DailyMetricPoint,
  MonthlyMetricPoint,
  ThemeMode,
} from '../../types';
import { formatCompactVND, formatNumber, formatVND } from '../../utils/format';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  DoughnutController,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend
);

function useChartInstance(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  buildConfig: () => ChartConfiguration | null,
  deps: React.DependencyList
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config = buildConfig();
    if (!config) return;

    const instance = new Chart(ctx, config);
    return () => {
      instance.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function getThemePalette(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return {
    isDark,
    text: isDark ? '#B9ACA1' : '#68554D',
    title: isDark ? '#F5F0E8' : '#3B2924',
    grid: isDark ? 'rgba(245, 240, 232, 0.08)' : 'rgba(59, 41, 36, 0.07)',
    tooltipBg: isDark ? '#171210' : '#3B2924',
    tooltipBorder: isDark ? '#362B26' : '#3B2924',
    coffee: isDark ? '#E7C29E' : '#3B2924',
    caramel: isDark ? '#C49368' : '#A87952',
    caramelFill: isDark
      ? 'rgba(196, 147, 104, 0.18)'
      : 'rgba(168, 121, 82, 0.14)',
    sage: isDark ? '#93A47E' : '#7B8B68',
    expense: isDark ? '#8F7B70' : '#5D4841',
    taupe: isDark ? '#6E5D55' : '#C8B8A6',
  };
}

function ChartEmptyOverlay({ message }: { message: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/80 dark:bg-[#221B18]/80 px-4 text-center">
      <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] max-w-xs leading-relaxed">
        {message}
      </p>
    </div>
  );
}

/* 1. Doanh thu 7 ngày gần nhất */
export function Revenue7DaysChart({
  points,
  theme,
}: {
  points: DailyMetricPoint[];
  theme: ThemeMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = points.reduce((sum, p) => sum + p.revenue, 0);
  const hasData = total > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getThemePalette(theme);
      return {
        type: 'bar',
        data: {
          labels: points.map((pt) => pt.label),
          datasets: [
            {
              label: 'Giao dịch thật',
              data: points.map((pt) => pt.liveRevenue),
              backgroundColor: p.sage,
              borderRadius: 6,
              maxBarThickness: 32,
              stack: 'rev7',
            },
            {
              label: 'Doanh thu mẫu',
              data: points.map((pt) => pt.sampleRevenue),
              backgroundColor: p.caramel,
              borderRadius: 6,
              maxBarThickness: 32,
              stack: 'rev7',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              borderColor: p.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) =>
                  ` ${ctx.dataset.label}: ${formatVND(Number(ctx.parsed.y ?? 0))}`,
                afterBody: (items) => {
                  if (!items.length) return [];
                  const pt = points[items[0].dataIndex];
                  return [` Tổng ngày: ${formatVND(pt.revenue)} · ${pt.orders} đơn`];
                },
              },
            },
          },
          scales: {
            x: {
              stacked: true,
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'Plus Jakarta Sans', size: 11 },
              },
            },
            y: {
              stacked: true,
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'JetBrains Mono', size: 11 },
                maxTicksLimit: 5,
                callback: (v) => formatCompactVND(Number(v)),
              },
            },
          },
        },
      };
    },
    [points, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Doanh thu 7 ngày gần nhất
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
            Tổng cộng: <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">{formatVND(total)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#68554D] dark:text-[#B9ACA1] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-[#7B8B68] dark:bg-[#93A47E]" />
            Thật
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-[#A87952] dark:bg-[#C49368]" />
            Mẫu
          </span>
        </div>
      </div>
      <div className="relative h-[240px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <ChartEmptyOverlay message="Chưa có doanh thu trong 7 ngày gần nhất theo bộ lọc nguồn dữ liệu." />
        )}
      </div>
    </section>
  );
}

/* 2. Doanh thu 30 ngày gần nhất */
export function Revenue30DaysChart({
  points,
  theme,
}: {
  points: DailyMetricPoint[];
  theme: ThemeMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = points.reduce((sum, p) => sum + p.revenue, 0);
  const hasData = total > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getThemePalette(theme);
      return {
        type: 'line',
        data: {
          labels: points.map((pt) => pt.label),
          datasets: [
            {
              label: 'Doanh thu',
              data: points.map((pt) => pt.revenue),
              borderColor: p.caramel,
              backgroundColor: p.caramelFill,
              borderWidth: 2,
              fill: true,
              tension: 0.32,
              pointRadius: 0,
              pointHoverRadius: 4.5,
              pointBackgroundColor: p.caramel,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) =>
                  ` Doanh thu: ${formatVND(Number(ctx.parsed.y ?? 0))}`,
                afterBody: (items) => {
                  if (!items.length) return [];
                  const pt = points[items[0].dataIndex];
                  return [` Số đơn: ${pt.orders}`];
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'Plus Jakarta Sans', size: 11 },
                maxRotation: 0,
                autoSkipPadding: 14,
              },
            },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'JetBrains Mono', size: 11 },
                maxTicksLimit: 5,
                callback: (v) => formatCompactVND(Number(v)),
              },
            },
          },
        },
      };
    },
    [points, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Doanh thu 30 ngày gần nhất
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
          Trung bình ngày:{' '}
          <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
            {formatVND(points.length ? total / points.length : 0)}
          </span>
        </p>
      </div>
      <div className="relative h-[240px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <ChartEmptyOverlay message="Chưa có dữ liệu doanh thu trong 30 ngày gần nhất." />
        )}
      </div>
    </section>
  );
}

/* 3. Doanh thu theo tháng */
export function MonthlyRevenueChart({
  points,
  theme,
}: {
  points: MonthlyMetricPoint[];
  theme: ThemeMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = points.reduce((sum, p) => sum + p.revenue, 0);
  const hasData = total > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getThemePalette(theme);
      return {
        type: 'bar',
        data: {
          labels: points.map((pt) => pt.label),
          datasets: [
            {
              label: 'Doanh thu tháng',
              data: points.map((pt) => pt.revenue),
              backgroundColor: p.coffee,
              borderRadius: 8,
              maxBarThickness: 40,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) =>
                  ` Doanh thu: ${formatVND(Number(ctx.parsed.y ?? 0))}`,
                afterBody: (items) => {
                  if (!items.length) return [];
                  const pt = points[items[0].dataIndex];
                  return [` Số đơn: ${formatNumber(pt.orders)}`];
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'Plus Jakarta Sans', size: 11 },
              },
            },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'JetBrains Mono', size: 11 },
                maxTicksLimit: 5,
                callback: (v) => formatCompactVND(Number(v)),
              },
            },
          },
        },
      };
    },
    [points, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Doanh thu theo tháng
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
          6 tháng gần nhất:{' '}
          <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
            {formatVND(total)}
          </span>
        </p>
      </div>
      <div className="relative h-[240px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <ChartEmptyOverlay message="Chưa có dữ liệu doanh thu theo tháng." />
        )}
      </div>
    </section>
  );
}

/* 4. So sánh doanh thu và chi phí */
export function RevenueExpenseCompareChart({
  points,
  theme,
}: {
  points: MonthlyMetricPoint[];
  theme: ThemeMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const totalRev = points.reduce((sum, p) => sum + p.revenue, 0);
  const totalExp = points.reduce((sum, p) => sum + p.expenses, 0);
  const hasData = totalRev > 0 || totalExp > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getThemePalette(theme);
      return {
        type: 'bar',
        data: {
          labels: points.map((pt) => pt.label),
          datasets: [
            {
              label: 'Doanh thu',
              data: points.map((pt) => pt.revenue),
              backgroundColor: p.sage,
              borderRadius: 6,
              maxBarThickness: 24,
            },
            {
              label: 'Chi phí',
              data: points.map((pt) => pt.expenses),
              backgroundColor: p.caramel,
              borderRadius: 6,
              maxBarThickness: 24,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) =>
                  ` ${ctx.dataset.label}: ${formatVND(Number(ctx.parsed.y ?? 0))}`,
                afterBody: (items) => {
                  if (!items.length) return [];
                  const pt = points[items[0].dataIndex];
                  const profit = pt.revenue - pt.expenses;
                  return [` Chênh lệch: ${formatVND(profit)}`];
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'Plus Jakarta Sans', size: 11 },
              },
            },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'JetBrains Mono', size: 11 },
                maxTicksLimit: 5,
                callback: (v) => formatCompactVND(Number(v)),
              },
            },
          },
        },
      };
    },
    [points, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            So sánh doanh thu và chi phí
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
            Lợi nhuận 6 tháng:{' '}
            <span className="font-mono font-medium text-[#5A6B49] dark:text-[#9CB086]">
              {formatVND(totalRev - totalExp)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#68554D] dark:text-[#B9ACA1] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-[#7B8B68] dark:bg-[#93A47E]" />
            Doanh thu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[2px] bg-[#A87952] dark:bg-[#C49368]" />
            Chi phí
          </span>
        </div>
      </div>
      <div className="relative h-[240px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <ChartEmptyOverlay message="Chưa có dữ liệu doanh thu hoặc chi phí để so sánh." />
        )}
      </div>
    </section>
  );
}

/* 5. Doanh thu theo danh mục */
export interface CategoryRevenuePoint {
  category: string;
  revenue: number;
  quantity: number;
}

const CATEGORY_COLORS_LIGHT = ['#3B2924', '#A87952', '#7B8B68', '#C8B8A6'];
const CATEGORY_COLORS_DARK = ['#E7C29E', '#C49368', '#93A47E', '#6E5D55'];

export function CategoryRevenueChart({
  items,
  theme,
  rangeLabel,
}: {
  items: CategoryRevenuePoint[];
  theme: ThemeMode;
  rangeLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = items.reduce((sum, i) => sum + i.revenue, 0);
  const paletteColors =
    theme === 'dark' ? CATEGORY_COLORS_DARK : CATEGORY_COLORS_LIGHT;

  useChartInstance(
    canvasRef,
    () => {
      if (!items.length || total <= 0) return null;
      const p = getThemePalette(theme);
      return {
        type: 'doughnut',
        data: {
          labels: items.map((i) => i.category),
          datasets: [
            {
              data: items.map((i) => i.revenue),
              backgroundColor: items.map(
                (_, idx) => paletteColors[idx % paletteColors.length]
              ),
              borderColor: theme === 'dark' ? '#221B18' : '#FFFFFF',
              borderWidth: 2.5,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) => {
                  const val = Number(ctx.parsed ?? 0);
                  const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0';
                  return ` ${formatVND(val)} (${pct}%)`;
                },
              },
            },
          },
        },
      };
    },
    [items, theme, total]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Doanh thu theo danh mục
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
          Cơ cấu nhóm sản phẩm trong {rangeLabel}
        </p>
      </div>

      {total <= 0 ? (
        <div className="h-[240px] flex items-center justify-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Chưa có doanh thu danh mục trong khoảng thời gian đã chọn.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div className="relative h-[220px] w-full max-w-[240px] mx-auto">
            <canvas ref={canvasRef} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                Tổng cộng
              </span>
              <span className="text-sm font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums mt-0.5">
                {formatCompactVND(total)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => {
              const pct = total > 0 ? (item.revenue / total) * 100 : 0;
              return (
                <div
                  key={item.category}
                  className="flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                      style={{
                        backgroundColor:
                          paletteColors[idx % paletteColors.length],
                      }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                      {item.category}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                      {formatVND(item.revenue)}
                    </div>
                    <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {pct.toFixed(1)}% · {formatNumber(item.quantity)} món
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

/* 6. Top 10 sản phẩm bán chạy */
export interface TopProductMetric {
  productName: string;
  category: string;
  quantity: number;
  revenue: number;
}

export function TopProductsBarChart({
  items,
  theme,
  rangeLabel,
}: {
  items: TopProductMetric[];
  theme: ThemeMode;
  rangeLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const top10 = items.slice(0, 10);
  const hasData = top10.length > 0;

  useChartInstance(
    canvasRef,
    () => {
      if (!hasData) return null;
      const p = getThemePalette(theme);
      return {
        type: 'bar',
        data: {
          labels: top10.map((i) =>
            i.productName.length > 22
              ? `${i.productName.slice(0, 22)}…`
              : i.productName
          ),
          datasets: [
            {
              label: 'Số lượng bán',
              data: top10.map((i) => i.quantity),
              backgroundColor: top10.map((_, idx) =>
                idx < 3 ? p.caramel : p.sage
              ),
              borderRadius: 6,
              barThickness: 16,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: p.tooltipBg,
              titleColor: '#F5F0E8',
              bodyColor: '#EAE0D7',
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                title: (ctx) => top10[ctx[0]?.dataIndex ?? 0]?.productName ?? '',
                label: (ctx) => {
                  const row = top10[ctx.dataIndex];
                  return [
                    ` Số lượng: ${formatNumber(row.quantity)} món`,
                    ` Doanh thu: ${formatVND(row.revenue)}`,
                  ];
                },
              },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { color: p.grid },
              border: { display: false },
              ticks: {
                color: p.text,
                font: { family: 'JetBrains Mono', size: 11 },
                precision: 0,
              },
            },
            y: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: p.title,
                font: { family: 'Plus Jakarta Sans', size: 11.5 },
              },
            },
          },
        },
      };
    },
    [top10, theme, hasData]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Top 10 sản phẩm bán chạy
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
          Xếp hạng theo số lượng bán ra trong {rangeLabel}
        </p>
      </div>
      <div className="relative h-[270px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <ChartEmptyOverlay message="Chưa có sản phẩm bán ra trong khoảng thời gian đã chọn." />
        )}
      </div>
    </section>
  );
}
