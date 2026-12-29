import { ArrowLeft, Settings } from 'lucide-react';
import { MenuPageId, NavigationItem } from '../../types';

interface ModulePlaceholderPageProps {
  item: NavigationItem;
  recordCount: number | null;
  onNavigate: (page: MenuPageId) => void;
}

export function ModulePlaceholderPage({
  item,
  recordCount,
  onNavigate,
}: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#A87952] dark:text-[#C49368] mb-1.5">
            Giai đoạn {item.phase} · Khung phân hệ đã sẵn sàng
          </div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
            {item.label}
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1.5 max-w-2xl leading-relaxed">
            {item.summary}
          </p>
        </div>
      </div>

      {/* Planned Scope Grid */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Phạm vi dự kiến tích hợp ở Giai đoạn {item.phase}
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Phân hệ này được giữ gọn ở giai đoạn nền tảng để dễ dàng mở rộng mà không ảnh hưởng cấu trúc chung.
          </p>
        </div>

        <div className="divide-y divide-[#E4DBD0] dark:divide-[#362B26]">
          {item.plannedFeatures.map((feature, index) => (
            <div
              key={feature.title}
              className="py-4 first:pt-0 last:pb-0 flex items-start gap-4"
            >
              <span className="font-mono text-xs font-medium text-[#A87952] dark:text-[#C49368] pt-0.5 tabular-nums shrink-0">
                0{index + 1}.
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  {feature.title}
                </h4>
                <p className="text-[13px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5 leading-relaxed">
                  {feature.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture Readiness Metadata */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Khóa lưu trữ LocalStorage dự kiến
          </div>
          <div className="text-sm font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
            {item.storageKey}
          </div>
          {recordCount !== null && (
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
              Hiện có {recordCount} bản ghi đang dùng chung trên Dashboard.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về Tổng quan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Cài đặt</span>
          </button>
        </div>
      </section>
    </div>
  );
}
