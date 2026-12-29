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
import { ThemeMode } from '../../types';
import { formatCompactVND, formatNumber, formatVND } from '../../utils/format';
import { CategoryReportRow, PeriodReportRow } from '../../utils/reports';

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

function getPalette(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return {
    text: isDark ? '#B9ACA1' : '#68554D',
    title: isDark ? '#F5F0E8' : '#3B2924',
    grid: isDark ? 'rgba(245, 240, 232, 0.08)' : 'rgba(59, 41, 36, 0.07)',
    tooltipBg: isDark ? '#171210' : '#3B2924',
    tooltipBorder: isDark ? '#362B26' : '#3B2924',
    coffee: isDark ? '#E7C29E' : '#3B2924',
    caramel: isDark ? '#C49368' : '#A87952',
    caramelFill: isDark
      ? 'rgba(196, 147, 104, 0.2)'
      : 'rgba(168, 121, 82, 0.14)',
    sage: isDark ? '#93A47E' : '#7B8B68',
    expense: isDark ? '#9C7B6E' : '#6B4E44',
    pieColors: isDark
      ? ['#E7C29E', '#C49368', '#93A47E', '#8F7B70', '#B6957A', '#6E8264', '#5A4A42']
      : ['#3B2924', '#A87952', '#7B8B68', '#C8B8A6', '#8C5E3C', '#566945', '#9C8A7B'],
    surfaceBorder: isDark ? '#221B18' : '#FFFFFF',
  };
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/85 dark:bg-[#221B18]/85 px-4 text-center">
      <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] max-w-xs leading-relaxed">
        {message}
      </p>
    </div>
  );
}

/* 1. Biểu đồ đường doanh thu */
export function RevenueLineChart({
  rows,
  theme,
  subtitle,
}: {
  rows: PeriodReportRow[];
  theme: ThemeMode;
  subtitle: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = rows.reduce((s, r) => s + r.revenue, 0);
  const hasData = total > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getPalette(theme);
      return {
        type: 'line',
        data: {
          labels: rows.map((r) => r.label),
          datasets: [
            {
              label: 'Doanh thu',
              data: rows.map((r) => r.revenue),
              borderColor: p.caramel,
              backgroundColor: p.caramelFill,
              borderWidth: 2.2,
              fill: true,
              tension: 0.3,
              pointRadius: rows.length <= 16 ? 3.5 : 0,
              pointHoverRadius: 5,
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
              borderColor: p.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (ctx) =>
                  ` Doanh thu: ${formatVND(Number(ctx.parsed.y ?? 0))}`,
                afterBody: (items) => {
                  const row = rows[items[0]?.dataIndex ?? 0];
                  return row
                    ? [` Số đơn: ${formatNumber(row.orders)} · ${formatNumber(row.itemsSold)} món`]
                    : [];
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
    [rows, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Biểu đồ đường doanh thu
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
          {subtitle} · Tổng:{' '}
          <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
            {formatVND(total)}
          </span>
        </p>
      </div>
      <div className="relative h-[250px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <EmptyChart message="Chưa có dữ liệu doanh thu trong khoảng thời gian và bộ lọc đã chọn." />
        )}
      </div>
    </section>
  );
}

/* 2. Biểu đồ cột doanh thu */
export function RevenueBarChart({
  rows,
  theme,
  subtitle,
}: {
  rows: PeriodReportRow[];
  theme: ThemeMode;
  subtitle: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = rows.reduce((s, r) => s + r.revenue, 0);
  const hasData = total > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getPalette(theme);
      return {
        type: 'bar',
        data: {
          labels: rows.map((r) => r.label),
          datasets: [
            {
              label: 'Doanh thu',
              data: rows.map((r) => r.revenue),
              backgroundColor: p.coffee,
              borderRadius: 6,
              maxBarThickness: 38,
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
                  const row = rows[items[0]?.dataIndex ?? 0];
                  return row ? [` Số đơn: ${formatNumber(row.orders)}`] : [];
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
                autoSkipPadding: 10,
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
    [rows, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Biểu đồ cột doanh thu
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
          {subtitle} · {rows.length} kỳ
        </p>
      </div>
      <div className="relative h-[250px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <EmptyChart message="Chưa có dữ liệu doanh thu để hiển thị biểu đồ cột." />
        )}
      </div>
    </section>
  );
}

/* 3. Biểu đồ tròn danh mục */
export function CategoryPieChart({
  items,
  theme,
  rangeLabel,
}: {
  items: CategoryReportRow[];
  theme: ThemeMode;
  rangeLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const total = items.reduce((s, i) => s + i.netRevenue, 0);
  const p = getPalette(theme);

  useChartInstance(
    canvasRef,
    () => {
      if (!items.length || total <= 0) return null;
      return {
        type: 'doughnut',
        data: {
          labels: items.map((i) => i.category),
          datasets: [
            {
              data: items.map((i) => i.netRevenue),
              backgroundColor: items.map(
                (_, idx) => p.pieColors[idx % p.pieColors.length]
              ),
              borderColor: p.surfaceBorder,
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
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
          Biểu đồ tròn doanh thu danh mục
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
          Tỷ trọng doanh thu thuần trong {rangeLabel}
        </p>
      </div>

      {total <= 0 ? (
        <div className="h-[250px] flex items-center justify-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Chưa có doanh thu danh mục trong khoảng thời gian đã chọn.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div className="relative h-[220px] w-full max-w-[230px] mx-auto">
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

          <div className="space-y-2.5 max-h-[230px] overflow-y-auto pr-1">
            {items.map((item, idx) => (
              <div
                key={item.category}
                className="flex items-center justify-between gap-3 text-[13px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                    style={{
                      backgroundColor: p.pieColors[idx % p.pieColors.length],
                    }}
                  />
                  <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                    {item.category}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                    {formatVND(item.netRevenue)}
                  </div>
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                    {item.sharePercent.toFixed(1)}% · {formatNumber(item.quantity)} món
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* 4. Biểu đồ so sánh chi phí và doanh thu */
export function RevenueVsCostChart({
  rows,
  theme,
  subtitle,
}: {
  rows: PeriodReportRow[];
  theme: ThemeMode;
  subtitle: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const totalRev = rows.reduce((s, r) => s + r.revenue, 0);
  const totalCost = rows.reduce((s, r) => s + r.totalCost, 0);
  const hasData = totalRev > 0 || totalCost > 0;

  useChartInstance(
    canvasRef,
    () => {
      const p = getPalette(theme);
      return {
        type: 'bar',
        data: {
          labels: rows.map((r) => r.label),
          datasets: [
            {
              label: 'Doanh thu',
              data: rows.map((r) => r.revenue),
              backgroundColor: p.sage,
              borderRadius: 5,
              maxBarThickness: 26,
            },
            {
              label: 'Chi phí ghi nhận',
              data: rows.map((r) => r.totalCost),
              backgroundColor: p.caramel,
              borderRadius: 5,
              maxBarThickness: 26,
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
                  const row = rows[items[0]?.dataIndex ?? 0];
                  if (!row) return [];
                  return [
                    ` (VH: ${formatVND(row.expenses)} · COGS: ${formatVND(row.inventoryCogs)})`,
                    ` Lợi nhuận: ${formatVND(row.profit)}`,
                  ];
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
                autoSkipPadding: 10,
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
    [rows, theme]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            So sánh doanh thu và chi phí
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
            {subtitle} · Chênh lệch:{' '}
            <span className="font-mono font-medium text-[#5A6B49] dark:text-[#A8BA92]">
              {formatVND(totalRev - totalCost)}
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
      <div className="relative h-[250px] w-full">
        <canvas ref={canvasRef} />
        {!hasData && (
          <EmptyChart message="Chưa có dữ liệu doanh thu hoặc chi phí để so sánh." />
        )}
      </div>
    </section>
  );
}
