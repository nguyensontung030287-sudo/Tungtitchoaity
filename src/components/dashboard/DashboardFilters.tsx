import { Calendar } from 'lucide-react';
import { DataFilter, DateFilterPreset } from '../../types';

interface DashboardFiltersProps {
  preset: DateFilterPreset;
  onChangePreset: (preset: DateFilterPreset) => void;
  customStart: string;
  customEnd: string;
  onChangeCustomStart: (value: string) => void;
  onChangeCustomEnd: (value: string) => void;
  sourceFilter: DataFilter;
  onChangeSourceFilter: (filter: DataFilter) => void;
  showSampleData: boolean;
}

const DATE_PRESETS: { id: DateFilterPreset; label: string }[] = [
  { id: 'today', label: 'Hôm nay' },
  { id: 'yesterday', label: 'Hôm qua' },
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' },
  { id: 'thisMonth', label: 'Tháng này' },
  { id: 'lastMonth', label: 'Tháng trước' },
  { id: 'custom', label: 'Tùy chọn' },
];

export function DashboardFilters({
  preset,
  onChangePreset,
  customStart,
  customEnd,
  onChangeCustomStart,
  onChangeCustomEnd,
  sourceFilter,
  onChangeSourceFilter,
  showSampleData,
}: DashboardFiltersProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-3.5 sm:p-4 space-y-3 transition-colors">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Date Presets */}
        <div
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420]"
          role="group"
          aria-label="Chọn khoảng thời gian"
        >
          {DATE_PRESETS.map((opt) => {
            const active = preset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePreset(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Data Source Filter */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] self-start xl:self-auto"
          role="group"
          aria-label="Lọc nguồn dữ liệu"
        >
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'live', label: 'Giao dịch thật' },
              { id: 'sample', label: 'Dữ liệu mẫu' },
            ] as const
          ).map((opt) => {
            const disabled = !showSampleData && opt.id !== 'live';
            const active = sourceFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => onChangeSourceFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  disabled
                    ? 'opacity-40 cursor-not-allowed text-[#68554D] dark:text-[#B9ACA1]'
                    : 'cursor-pointer'
                } ${
                  active
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Date Range Pickers */}
      {preset === 'custom' && (
        <div className="pt-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#68554D] dark:text-[#B9ACA1]">
            <Calendar className="w-3.5 h-3.5 text-[#A87952] dark:text-[#C49368]" />
            <span>Chọn khoảng ngày:</span>
          </span>

          <label className="flex items-center gap-2">
            <span className="text-[#68554D] dark:text-[#B9ACA1]">Từ ngày</span>
            <input
              type="date"
              value={customStart}
              max={customEnd || undefined}
              onChange={(e) => onChangeCustomStart(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] font-mono text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="text-[#68554D] dark:text-[#B9ACA1]">Đến ngày</span>
            <input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              onChange={(e) => onChangeCustomEnd(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] font-mono text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>
        </div>
      )}
    </div>
  );
}
