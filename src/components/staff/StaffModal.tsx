import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EmploymentStatus, StaffMember } from '../../types';

const STAFF_ROLES: StaffMember['role'][] = [
  'Chủ quán',
  'Quản lý',
  'Pha chế',
  'Thu ngân',
  'Phục vụ',
];

const EMPLOYMENT_STATUSES: { value: EmploymentStatus; label: string }[] = [
  { value: 'active', label: 'Đang làm việc' },
  { value: 'on_leave', label: 'Tạm nghỉ' },
  { value: 'resigned', label: 'Đã nghỉ việc' },
];

interface StaffModalProps {
  open: boolean;
  editing: StaffMember | null;
  existingStaff: StaffMember[];
  onClose: () => void;
  onSave: (member: StaffMember) => void;
}

function generateNextStaffCode(existing: StaffMember[]): string {
  const maxNum = existing.reduce((max, s) => {
    const match = (s.code ?? '').match(/(\d+)$/);
    const num = match ? Number(match[1]) : 0;
    return Math.max(max, num);
  }, 0);
  return `NV-${String(maxNum + 1).padStart(3, '0')}`;
}

export function StaffModal({
  open,
  editing,
  existingStaff,
  onClose,
  onSave,
}: StaffModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffMember['role']>('Pha chế');
  const [shiftLabel, setShiftLabel] = useState('Ca sáng · 07:00 - 15:00');
  const [startDate, setStartDate] = useState('');
  const [employmentStatus, setEmploymentStatus] =
    useState<EmploymentStatus>('active');
  const [onShift, setOnShift] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setCode(editing.code ?? generateNextStaffCode(existingStaff));
      setName(editing.name);
      setPhone(editing.phone);
      setRole(editing.role);
      setShiftLabel(editing.shiftLabel);
      setStartDate(
        editing.startDate ?? new Date().toISOString().slice(0, 10)
      );
      setEmploymentStatus(editing.employmentStatus ?? 'active');
      setOnShift(editing.onShift);
    } else {
      setCode(generateNextStaffCode(existingStaff));
      setName('');
      setPhone('');
      setRole('Pha chế');
      setShiftLabel('Ca sáng · 07:00 - 15:00');
      setStartDate(new Date().toISOString().slice(0, 10));
      setEmploymentStatus('active');
      setOnShift(false);
    }
  }, [open, editing, existingStaff]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanCode) {
      setError('Vui lòng nhập mã nhân viên.');
      return;
    }
    if (!cleanName) {
      setError('Vui lòng nhập họ tên nhân viên.');
      return;
    }
    const duplicateCode = existingStaff.some(
      (s) =>
        s.id !== editing?.id && (s.code ?? '').toUpperCase() === cleanCode
    );
    if (duplicateCode) {
      setError(`Mã nhân viên "${cleanCode}" đã tồn tại.`);
      return;
    }

    onSave({
      id: editing?.id ?? `stf-${Date.now()}`,
      code: cleanCode,
      name: cleanName,
      phone: cleanPhone,
      role,
      shiftLabel: shiftLabel.trim() || 'Ca linh hoạt',
      startDate: startDate || new Date().toISOString().slice(0, 10),
      employmentStatus,
      onShift: employmentStatus === 'active' ? onShift : false,
      checkInTime: editing?.checkInTime,
      source: editing?.source ?? 'live',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3">
          <div>
            <h2
              id="staff-modal-title"
              className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
            >
              {editing ? 'Chỉnh sửa hồ sơ nhân viên' : 'Thêm nhân viên mới'}
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
              Cập nhật thông tin cá nhân, chức vụ và trạng thái làm việc
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl text-xs font-medium bg-[#FCEBE9] text-[#9E2A22] border border-[#F0C7C2] dark:bg-[#3A1E1C] dark:text-[#F5B4AE] dark:border-[#5D2E2A]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Mã nhân viên *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="NV-007"
                className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901 234 567"
                className="w-full h-10 px-3 rounded-xl text-sm tabular-nums bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
              Họ và tên *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh Anh"
              className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Chức vụ
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as StaffMember['role'])
                }
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Ngày vào làm
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm tabular-nums bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Trạng thái làm việc
              </label>
              <select
                value={employmentStatus}
                onChange={(e) =>
                  setEmploymentStatus(e.target.value as EmploymentStatus)
                }
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                {EMPLOYMENT_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Ca làm việc
              </label>
              <input
                type="text"
                value={shiftLabel}
                onChange={(e) => setShiftLabel(e.target.value)}
                placeholder="Ca sáng · 07:00 - 15:00"
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#3B2924] dark:text-[#F5F0E8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={employmentStatus === 'active' && onShift}
              disabled={employmentStatus !== 'active'}
              onChange={(e) => setOnShift(e.target.checked)}
              className="w-4 h-4 rounded accent-[#A87952]"
            />
            <span>Đang trực ca hôm nay</span>
          </label>

          <div className="pt-3 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-medium border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              {editing ? 'Lưu thay đổi' : 'Thêm nhân viên'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
