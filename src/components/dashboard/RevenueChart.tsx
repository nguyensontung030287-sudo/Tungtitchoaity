import { useEffect, useRef, useState } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { DailyMetricPoint, ThemeMode } from '../../types';
import { formatCompactVND, formatVND } from '../../utils/format';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend
);

interface RevenueChartProps {
  points: DailyMetricPoint[];
  theme: ThemeMode;
  rangeLabel: string;
}

type ChartStyle = 'bar' | 'line';

export function RevenueChart({ points, theme, rangeLabel }: RevenueChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const [chartStyle, setChartStyle] = useState<ChartStyle>('bar');

  const totalRevenue = points.reduce((sum, p) => sum + p.revenue, 0);
  const totalLive = points.reduce((sum, p) => sum + p.liveRevenue, 0);
  const totalSample = points.reduce((sum, p) => sum + p.sampleRevenue, 0);
  const hasAnyData = totalRevenue > 0 || points.some((p) => p.expenses > 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const isDark = theme === 'dark';
    const textColor = isDark ? '#B9ACA1' : '#68554D';
    const gridColor = isDark
      ? 'rgba(245, 240, 232, 0.08)'
      : 'rgba(59, 41, 36, 0.07)';
    const sampleColor = isDark ? '#C49368' : '#A87952';
    const sampleFill = isDark
      ? 'rgba(196, 147, 104, 0.18)'
      : 'rgba(168, 121, 82, 0.14)';
    const liveColor = isDark ? '#93A47E' : '#7B8B68';
    const expenseColor = isDark ? '#8C7A70' : '#3B2924';

    const labels = points.map((p) => p.label);

    const config: ChartConfiguration =
      chartStyle === 'bar'
        ? {
            type: 'bar',
            data: {
              labels,
              datasets: [
                {
                  label: 'Giao dịch thật',
                  data: points.map((p) => p.liveRevenue),
                  backgroundColor: liveColor,
                  borderRadius: 6,
                  maxBarThickness: 28,
                  stack: 'revenue',
                },
                {
                  label: 'Doanh thu mẫu',
                  data: points.map((p) => p.sampleRevenue),
                  backgroundColor: sampleColor,
                  borderRadius: 6,
                  maxBarThickness: 28,
                  stack: 'revenue',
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
                  backgroundColor: isDark ? '#171210' : '#3B2924',
                  titleColor: '#F5F0E8',
                  bodyColor: '#EAE0D7',
                  padding: 12,
                  cornerRadius: 10,
                  borderColor: isDark ? '#362B26' : '#3B2924',
                  borderWidth: 1,
                  callbacks: {
                    label: (context) => {
                      const val = Number(context.parsed.y ?? 0);
                      return ` ${context.dataset.label}: ${formatVND(val)}`;
                    },
                    afterBody: (items) => {
                      if (!items.length) return [];
                      const idx = items[0].dataIndex;
                      const pt = points[idx];
                      return [
                        ` Tổng cộng: ${formatVND(pt.revenue)}`,
                        ` Số đơn: ${pt.orders}`,
                        ...(pt.expenses > 0
                          ? [` Chi phí ngày: ${formatVND(pt.expenses)}`]
                          : []),
                      ];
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
                    color: textColor,
                    font: { family: 'Plus Jakarta Sans', size: 11 },
                    maxRotation: 0,
                    autoSkipPadding: 10,
                  },
                },
                y: {
                  stacked: true,
                  beginAtZero: true,
                  grid: { color: gridColor },
                  border: { display: false },
                  ticks: {
                    color: textColor,
                    font: { family: 'JetBrains Mono', size: 11 },
                    maxTicksLimit: 5,
                    callback: (value) => formatCompactVND(Number(value)),
                  },
                },
              },
            },
          }
        : {
            type: 'line',
            data: {
              labels,
              datasets: [
                {
                  label: 'Tổng doanh thu',
                  data: points.map((p) => p.revenue),
                  borderColor: sampleColor,
                  backgroundColor: sampleFill,
                  borderWidth: 2.2,
                  fill: true,
                  tension: 0.35,
                  pointRadius: points.length <= 14 ? 3.5 : 0,
                  pointHoverRadius: 5,
                  pointBackgroundColor: sampleColor,
                },
                {
                  label: 'Chi phí',
                  data: points.map((p) => p.expenses),
                  borderColor: expenseColor,
                  backgroundColor: 'transparent',
                  borderWidth: 1.75,
                  borderDash: [4, 4],
                  tension: 0.25,
                  pointRadius: 0,
                  pointHoverRadius: 4,
                  pointBackgroundColor: expenseColor,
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
                  backgroundColor: isDark ? '#171210' : '#3B2924',
                  titleColor: '#F5F0E8',
                  bodyColor: '#EAE0D7',
                  padding: 12,
                  cornerRadius: 10,
                  callbacks: {
                    label: (context) => {
                      const val = Number(context.parsed.y ?? 0);
                      return ` ${context.dataset.label}: ${formatVND(val)}`;
                    },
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
                    color: textColor,
                    font: { family: 'Plus Jakarta Sans', size: 11 },
                    maxRotation: 0,
                    autoSkipPadding: 10,
                  },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: gridColor },
                  border: { display: false },
                  ticks: {
                    color: textColor,
                    font: { family: 'JetBrains Mono', size: 11 },
                    maxTicksLimit: 5,
                    callback: (value) => formatCompactVND(Number(value)),
                  },
                },
              },
            },
          };

    chartInstanceRef.current = new Chart(ctx, config);

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [points, theme, chartStyle]);

  return (
    <section
      aria-label="Biểu đồ doanh thu"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="text-[16px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Biểu đồ doanh thu
          </h2>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Tổng quan doanh thu theo ngày trong {rangeLabel}
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] font-medium">
              {formatVND(totalRevenue)}
            </span>
          </p>
        </div>

        {/* Interactive Chart Type Toggle */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] self-start shrink-0"
          role="group"
          aria-label="Chọn kiểu biểu đồ"
        >
          <button
            type="button"
            onClick={() => setChartStyle('bar')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              chartStyle === 'bar'
                ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
            }`}
          >
            Biểu đồ cột
          </button>
          <button
            type="button"
            onClick={() => setChartStyle('line')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              chartStyle === 'line'
                ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
            }`}
          >
            Biểu đồ đường
          </button>
        </div>
      </div>

      {/* Inline Legend (zero pill clutter) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-4 text-xs text-[#68554D] dark:text-[#B9ACA1]">
        {chartStyle === 'bar' ? (
          <>
            <span className="inline-flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-[3px] bg-[#7B8B68] dark:bg-[#93A47E]"
                aria-hidden="true"
              />
              <span>
                Giao dịch thật{' '}
                <strong className="font-mono tabular-nums font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                  ({formatVND(totalLive)})
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-[3px] bg-[#A87952] dark:bg-[#C49368]"
                aria-hidden="true"
              />
              <span>
                Doanh thu mẫu{' '}
                <strong className="font-mono tabular-nums font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                  ({formatVND(totalSample)})
                </strong>
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-2">
              <span
                className="w-3 h-[2.5px] rounded-full bg-[#A87952] dark:bg-[#C49368]"
                aria-hidden="true"
              />
              <span>Tổng doanh thu</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="w-3 border-t-2 border-dashed border-[#3B2924] dark:border-[#8C7A70]"
                aria-hidden="true"
              />
              <span>Chi phí phát sinh</span>
            </span>
          </>
        )}
      </div>

      <div className="relative h-[280px] sm:h-[320px] w-full">
        <canvas ref={canvasRef} />
        {!hasAnyData && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-[#221B18]/80 backdrop-blur-[1px] rounded-xl text-center px-4">
            <p className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
              Chưa có dữ liệu doanh thu trong bộ lọc hiện tại
            </p>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1 max-w-sm">
              Khi bạn tạo đơn hàng thật ở giai đoạn POS hoặc bật hiển thị dữ liệu mẫu,
              biểu đồ sẽ tự động cập nhật.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
