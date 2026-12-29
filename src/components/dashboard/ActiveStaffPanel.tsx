import { ArrowRight } from 'lucide-react';
import { MenuPageId, StaffMember } from '../../types';

interface ActiveStaffPanelProps {
  staff: StaffMember[];
  onNavigate: (page: MenuPageId) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ActiveStaffPanel({ staff, onNavigate }: ActiveStaffPanelProps) {
  const onShiftList = staff.filter((member) => member.onShift);
  const offShiftCount = Math.max(0, staff.length - onShiftList.length);

  return (
    <section
      aria-label="Nhân viên đang làm việc"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden flex flex-col"
    >
      <div className="p-5 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Nhân viên đang làm việc
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
            {onShiftList.length} đang trong ca · {offShiftCount} ngoài ca
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('staff')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Quản lý</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {onShiftList.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Chưa có nhân viên nào điểm danh vào ca.
        </div>
      ) : (
        <div className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 flex-1">
          {onShiftList.map((member) => (
            <div
              key={member.id}
              className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-full bg-[#3B2924] dark:bg-[#A87952]/30 text-[#F5F0E8] text-xs font-semibold flex items-center justify-center shrink-0 select-none"
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                    {member.name}
                  </div>
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] truncate">
                    {member.role} · {member.shiftLabel}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-medium text-[#5A6B49] dark:text-[#9CB086]">
                  Đang trực
                </div>
                {member.checkInTime && (
                  <div className="font-mono text-[11px] text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                    Vào {member.checkInTime}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
