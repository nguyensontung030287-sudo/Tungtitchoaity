import { useMemo, useState } from 'react';
import {
  Boxes,
  Clock,
  ReceiptText,
  Search,
  Settings2,
  UserCog,
  Wallet,
} from 'lucide-react';
import { ActivityLog } from '../../types';
import { formatRelativeTime } from '../../utils/format';

interface ActivityHistoryTabProps {
  activities: ActivityLog[];
}

const TYPE_META: Record<
  ActivityLog['type'],
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  staff: { label: 'Nhân sự & Tài khoản', icon: UserCog },
  order: { label: 'Đơn hàng', icon: ReceiptText },
  inventory: { label: 'Kho & Nhập hàng', icon: Boxes },
  expense: { label: 'Chi phí', icon: Wallet },
  table: { label: 'Bàn', icon: Clock },
  system: { label: 'Hệ thống', icon: Settings2 },
};

const FILTER_OPTIONS: { value: 'all' | ActivityLog['type']; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'staff', label: 'Nhân sự & Tài khoản' },
  { value: 'order', label: 'Đơn hàng' },
  { value: 'inventory', label: 'Kho & Nhập hàng' },
  { value: 'expense', label: 'Chi phí' },
];

export function ActivityHistoryTab({ activities }: ActivityHistoryTabProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ActivityLog['type']>(
    'all'
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activities.filter((act) => {
      if (typeFilter !== 'all' && act.type !== typeFilter) return false;
      if (!q) return true;
      return (
        act.title.toLowerCase().includes(q) ||
        act.detail.toLowerCase().includes(q)
      );
    });
  }, [activities, query, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo thao tác, tên nhân viên..."
            className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {FILTER_OPTIONS.map((opt) => {
            const active = typeFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                className={`h-9 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                    : 'bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]">
            Không có hoạt động nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
            {filtered.map((act) => {
              const meta = TYPE_META[act.type] ?? TYPE_META.system;
              const Icon = meta.icon;
              const exactTime = new Date(act.createdAt).toLocaleString(
                'vi-VN',
                {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }
              );
              return (
                <div
                  key={act.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] flex items-center justify-center text-[#A87952] shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                          {act.title}
                        </span>
                        <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 leading-relaxed">
                        {act.detail}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] tabular-nums whitespace-nowrap">
                      {formatRelativeTime(act.createdAt)}
                    </div>
                    <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap mt-0.5">
                      {exactTime}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
