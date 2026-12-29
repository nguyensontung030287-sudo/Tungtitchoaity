import { ActivityLog } from '../../types';
import { formatRelativeTime } from '../../utils/format';

interface ActivityFeedPanelProps {
  activities: ActivityLog[];
}

const TYPE_LABEL: Record<ActivityLog['type'], string> = {
  order: 'Đơn hàng',
  expense: 'Chi phí',
  inventory: 'Kho',
  table: 'Bàn',
  staff: 'Nhân sự',
  system: 'Hệ thống',
};

export function ActivityFeedPanel({ activities }: ActivityFeedPanelProps) {
  const recent = [...activities]
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 6);

  return (
    <section
      aria-label="Hoạt động gần đây"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden flex flex-col"
    >
      <div className="p-5 border-b border-[#E4DBD0] dark:border-[#362B26]">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          Hoạt động gần đây
        </h3>
        <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
          Tự động cập nhật khi phát sinh đơn, chi phí hoặc giao dịch kho
        </p>
      </div>

      {recent.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Chưa có hoạt động nào được ghi nhận.
        </div>
      ) : (
        <div className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 flex-1">
          {recent.map((act) => (
            <div
              key={act.id}
              className="px-5 py-3.5 hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                  {act.title}
                </span>
                <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap shrink-0 tabular-nums">
                  {formatRelativeTime(act.createdAt)}
                </span>
              </div>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1 leading-relaxed">
                {act.detail}
              </p>
              <div className="mt-1 text-[11px] text-[#68554D]/90 dark:text-[#B9ACA1]/90">
                <span>{TYPE_LABEL[act.type]}</span>
                <span aria-hidden="true"> · </span>
                <span
                  className={
                    act.source === 'live'
                      ? 'text-[#5A6B49] dark:text-[#9CB086] font-medium'
                      : ''
                  }
                >
                  {act.source === 'live' ? 'Giao dịch thật' : 'Dữ liệu mẫu'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
