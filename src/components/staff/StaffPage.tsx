import { useMemo, useState } from 'react';
import {
  Edit2,
  History,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { AUTH_UPGRADE_GUIDES } from '../../services/auth/types';
import {
  AccountRole,
  ActivityLog,
  AuthSession,
  EmploymentStatus,
  StaffMember,
  UserAccount,
} from '../../types';
import {
  ALL_MENU_PAGES,
  ROLE_META,
  canManageRoleTarget,
  getEffectivePermissions,
} from '../../utils/rbac';
import { AccountModal } from './AccountModal';
import { ActivityHistoryTab } from './ActivityHistoryTab';
import { ChangePasswordModal } from './ChangePasswordModal';
import { StaffModal } from './StaffModal';

interface StaffPageProps {
  staff: StaffMember[];
  accounts: UserAccount[];
  activities: ActivityLog[];
  activeSession: AuthSession;
  onUpsertStaff: (member: StaffMember) => void;
  onDeleteStaff: (staffId: string) => void;
  onUpsertAccount: (account: UserAccount) => void;
  onToggleAccountLock: (accountId: string) => void;
  onUpdateAccountPassword: (
    accountId: string,
    passwordHash: string,
    passwordSalt: string
  ) => void;
}

type TabId = 'staff' | 'accounts' | 'history';

const EMPLOYMENT_LABEL: Record<EmploymentStatus, { label: string; cls: string }> = {
  active: {
    label: 'Đang làm việc',
    cls: 'text-[#3D4F2E] dark:text-[#C4D6B2]',
  },
  on_leave: {
    label: 'Tạm nghỉ',
    cls: 'text-[#8A5A2F] dark:text-[#E8C5A0]',
  },
  resigned: {
    label: 'Đã nghỉ việc',
    cls: 'text-[#9E2A22] dark:text-[#F5B4AE]',
  },
};

function formatDateVN(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN');
}

export function StaffPage({
  staff,
  accounts,
  activities,
  activeSession,
  onUpsertStaff,
  onDeleteStaff,
  onUpsertAccount,
  onToggleAccountLock,
  onUpdateAccountPassword,
}: StaffPageProps) {
  const [tab, setTab] = useState<TabId>('staff');
  const [staffQuery, setStaffQuery] = useState('');
  const [staffStatusFilter, setStaffStatusFilter] = useState<
    'all' | EmploymentStatus
  >('all');
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(
    null
  );

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [preselectedStaffId, setPreselectedStaffId] = useState<
    string | undefined
  >(undefined);

  const [passwordTarget, setPasswordTarget] = useState<UserAccount | null>(null);
  const [toast, setToast] = useState('');

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const accountByStaffId = useMemo(() => {
    const map = new Map<string, UserAccount>();
    accounts.forEach((acc) => {
      if (acc.staffId) map.set(acc.staffId, acc);
    });
    return map;
  }, [accounts]);

  const filteredStaff = useMemo(() => {
    const q = staffQuery.trim().toLowerCase();
    return staff.filter((m) => {
      const status = m.employmentStatus ?? 'active';
      if (staffStatusFilter !== 'all' && status !== staffStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (m.code ?? '').toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  }, [staff, staffQuery, staffStatusFilter]);

  const stats = useMemo(() => {
    const working = staff.filter(
      (s) => (s.employmentStatus ?? 'active') === 'active'
    ).length;
    const onShiftCount = staff.filter(
      (s) => (s.employmentStatus ?? 'active') === 'active' && s.onShift
    ).length;
    const activeAccounts = accounts.filter((a) => a.status === 'active').length;
    const lockedAccounts = accounts.filter((a) => a.status === 'locked').length;
    return { working, onShiftCount, activeAccounts, lockedAccounts };
  }, [staff, accounts]);

  const openCreateAccountForStaff = (staffId?: string) => {
    setEditingAccount(null);
    setPreselectedStaffId(staffId);
    setAccountModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#3B2924] dark:text-[#F5F0E8] tracking-tight">
            Nhân viên & Tài khoản
          </h2>
          <p className="text-sm text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Quản lý hồ sơ nhân sự, tài khoản đăng nhập, phân quyền và lịch sử hoạt động hệ thống.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openCreateAccountForStaff(undefined)}
            className="h-10 px-4 rounded-xl text-sm font-medium bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] inline-flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#A87952]" />
            <span>Tạo tài khoản</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingStaff(null);
              setStaffModalOpen(true);
            }}
            className="h-10 px-4 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm nhân viên</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[#EEF2E8] text-[#3D4F2E] border border-[#CAD5BC] dark:bg-[#2B3422] dark:text-[#C9D8B8] dark:border-[#49573A]">
          {toast}
        </div>
      )}

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Nhân sự đang làm
          </div>
          <div className="text-2xl font-semibold text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {stats.working}
            <span className="text-xs font-normal text-[#68554D] dark:text-[#B9ACA1] ml-1.5">
              / {staff.length} hồ sơ
            </span>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Đang trực ca
          </div>
          <div className="text-2xl font-semibold text-[#7B8B68] dark:text-[#A8BA92] mt-1 tabular-nums">
            {stats.onShiftCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Tài khoản hoạt động
          </div>
          <div className="text-2xl font-semibold text-[#3B2924] dark:text-[#F5F0E8] mt-1 tabular-nums">
            {stats.activeAccounts}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4">
          <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Tài khoản bị khóa
          </div>
          <div className="text-2xl font-semibold text-[#9E2A22] dark:text-[#F5B4AE] mt-1 tabular-nums">
            {stats.lockedAccounts}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
        {(
          [
            { id: 'staff', label: 'Nhân viên', icon: Users, count: staff.length },
            {
              id: 'accounts',
              label: 'Tài khoản & Phân quyền',
              icon: ShieldCheck,
              count: accounts.length,
            },
            {
              id: 'history',
              label: 'Lịch sử hoạt động',
              icon: History,
              count: activities.length,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-11 px-4 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#A87952] text-[#3B2924] dark:text-[#F5F0E8]'
                  : 'border-transparent text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              <span className="text-xs tabular-nums opacity-75">
                ({item.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Staff Directory */}
      {tab === 'staff' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={staffQuery}
                onChange={(e) => setStaffQuery(e.target.value)}
                placeholder="Tìm mã NV, tên, SĐT, chức vụ..."
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {(
                [
                  { value: 'all', label: 'Tất cả' },
                  { value: 'active', label: 'Đang làm việc' },
                  { value: 'on_leave', label: 'Tạm nghỉ' },
                  { value: 'resigned', label: 'Đã nghỉ việc' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStaffStatusFilter(opt.value)}
                  className={`h-9 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    staffStatusFilter === opt.value
                      ? 'bg-[#3B2924] dark:bg-[#A87952] text-white'
                      : 'bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
            <table className="w-full min-w-[820px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                  <th className="py-3 px-4">Mã NV</th>
                  <th className="py-3 px-4">Họ tên</th>
                  <th className="py-3 px-4">Số điện thoại</th>
                  <th className="py-3 px-4">Chức vụ</th>
                  <th className="py-3 px-4">Ngày vào làm</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Tài khoản</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] text-sm">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-[#68554D] dark:text-[#B9ACA1]"
                    >
                      Không tìm thấy hồ sơ nhân viên nào.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((member) => {
                    const st = member.employmentStatus ?? 'active';
                    const linkedAcc = accountByStaffId.get(member.id);
                    const isConfirmingDel = confirmDeleteStaffId === member.id;
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                          {member.code ?? '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                            {member.name}
                          </div>
                          <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                            {member.shiftLabel}
                            {member.onShift ? ' · Đang trực' : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                          {member.phone || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap">
                          {member.role}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                          {formatDateVN(member.startDate)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${EMPLOYMENT_LABEL[st].cls}`}
                          >
                            {EMPLOYMENT_LABEL[st].label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {linkedAcc ? (
                            <div className="text-xs">
                              <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                                {linkedAcc.username}
                              </span>
                              <span className="text-[#68554D] dark:text-[#B9ACA1] ml-1.5">
                                · {ROLE_META[linkedAcc.role].shortLabel}
                                {linkedAcc.status === 'locked' ? ' (Đã khóa)' : ''}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openCreateAccountForStaff(member.id)}
                              className="text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline cursor-pointer"
                            >
                              + Cấp tài khoản
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaff(member);
                                setStaffModalOpen(true);
                              }}
                              title="Sửa hồ sơ"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {isConfirmingDel ? (
                              <div className="inline-flex items-center gap-1 ml-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteStaff(member.id);
                                    setConfirmDeleteStaffId(null);
                                    showNotice(`Đã xóa hồ sơ ${member.name}.`);
                                  }}
                                  className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-[#9E2A22] text-white cursor-pointer"
                                >
                                  Xóa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteStaffId(null)}
                                  className="h-8 px-2 rounded-lg text-xs border border-[#E4DBD0] dark:border-[#3A2E29] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteStaffId(member.id)}
                                title="Xóa hồ sơ"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#FCEBE9] dark:hover:bg-[#3A1E1C] hover:text-[#9E2A22] dark:hover:text-[#F5B4AE] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Accounts & RBAC */}
      {tab === 'accounts' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto">
            <table className="w-full min-w-[820px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DBD0] dark:border-[#362B26] text-[11px] font-semibold uppercase tracking-wide text-[#68554D] dark:text-[#B9ACA1]">
                  <th className="py-3 px-4">Tài khoản</th>
                  <th className="py-3 px-4">Nhân viên</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-4">Quyền truy cập</th>
                  <th className="py-3 px-4">Mật khẩu</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26] text-sm">
                {accounts.map((acc) => {
                  const canManage = canManageRoleTarget(
                    activeSession.role,
                    acc.role
                  );
                  const isSelf = acc.id === activeSession.accountId;
                  const permCount = getEffectivePermissions(
                    acc.role,
                    acc.permissions
                  ).length;

                  return (
                    <tr
                      key={acc.id}
                      className="hover:bg-[#F5F0E8]/40 dark:hover:bg-[#2D2420]/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                          {acc.username}
                          {isSelf && (
                            <span className="ml-2 font-sans font-medium text-[#A87952] dark:text-[#C49368]">
                              (Đang đăng nhập)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                          {acc.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                        {acc.displayName}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${ROLE_META[acc.role].badgeClass}`}
                        >
                          {ROLE_META[acc.role].label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums whitespace-nowrap">
                        {permCount}/{ALL_MENU_PAGES.length} chức năng
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {acc.passwordHash ? (
                          <span className="text-[#3D4F2E] dark:text-[#C4D6B2] font-medium">
                            Đã thiết lập
                          </span>
                        ) : (
                          <span className="text-[#8A5A2F] dark:text-[#E8C5A0] font-medium">
                            Chưa thiết lập
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        {acc.status === 'active' ? (
                          <span className="text-[#3D4F2E] dark:text-[#C4D6B2]">
                            Hoạt động
                          </span>
                        ) : (
                          <span className="text-[#9E2A22] dark:text-[#F5B4AE]">
                            Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {canManage ? (
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAccount(acc);
                                setPreselectedStaffId(undefined);
                                setAccountModalOpen(true);
                              }}
                              title="Chỉnh sửa & phân quyền"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPasswordTarget(acc)}
                              title="Đổi / đặt lại mật khẩu"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] hover:text-[#3B2924] dark:hover:text-[#F5F0E8] cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => {
                                  onToggleAccountLock(acc.id);
                                  showNotice(
                                    acc.status === 'locked'
                                      ? `Đã mở khóa tài khoản ${acc.username}.`
                                      : `Đã khóa tài khoản ${acc.username}.`
                                  );
                                }}
                                title={
                                  acc.status === 'locked'
                                    ? 'Mở khóa tài khoản'
                                    : 'Khóa tài khoản'
                                }
                                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                  acc.status === 'locked'
                                    ? 'text-[#3D4F2E] dark:text-[#C4D6B2] hover:bg-[#EEF2E8] dark:hover:bg-[#2B3422]'
                                    : 'text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#FCEBE9] dark:hover:bg-[#3A1E1C] hover:text-[#9E2A22] dark:hover:text-[#F5B4AE]'
                                }`}
                              >
                                {acc.status === 'locked' ? (
                                  <Unlock className="w-4 h-4" />
                                ) : (
                                  <Lock className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                            Chỉ Admin
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Role Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {(['admin', 'manager', 'cashier', 'staff'] as AccountRole[]).map(
              (r) => (
                <div
                  key={r}
                  className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${ROLE_META[r].badgeClass}`}
                    >
                      {ROLE_META[r].label}
                    </span>
                    <span className="text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                      {ROLE_META[r].defaultPermissions.length} menu mặc định
                    </span>
                  </div>
                  <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] leading-relaxed">
                    {ROLE_META[r].description}
                  </p>
                </div>
              )
            )}
          </div>

          {/* Security Notice & Upgrade Path */}
          <div className="rounded-2xl bg-[#FAF5EE] dark:bg-[#261D19] border border-[#E4D3BE] dark:border-[#49372C] p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Lưu ý bảo mật phiên bản LocalStorage
              </h3>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1 leading-relaxed">
                Phiên bản LocalStorage chỉ là bản thử nghiệm cục bộ và không thể bảo đảm an toàn tài khoản trước người có quyền truy cập trực tiếp trình duyệt. Mật khẩu được băm bằng SHA-256 kèm salt ngẫu nhiên, phiên đăng nhập không lưu token thô, và toàn bộ giao diện xác thực đã tách riêng qua tầng adapter để sẵn sàng nâng cấp lên máy chủ thật:
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {AUTH_UPGRADE_GUIDES.map((guide) => (
                <div
                  key={guide.provider}
                  className="rounded-xl bg-white dark:bg-[#1E1714] border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-2"
                >
                  <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                    {guide.provider}
                  </div>
                  <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                    {guide.summary}
                  </p>
                  <ul className="space-y-1 text-xs text-[#68554D] dark:text-[#B9ACA1] list-disc pl-4">
                    {guide.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Activity History */}
      {tab === 'history' && <ActivityHistoryTab activities={activities} />}

      {/* Modals */}
      <StaffModal
        open={staffModalOpen}
        editing={editingStaff}
        existingStaff={staff}
        onClose={() => setStaffModalOpen(false)}
        onSave={(member) => {
          onUpsertStaff(member);
          showNotice(
            editingStaff
              ? `Đã cập nhật hồ sơ ${member.name}.`
              : `Đã thêm nhân viên ${member.name}.`
          );
        }}
      />

      <AccountModal
        open={accountModalOpen}
        editing={editingAccount}
        preselectedStaffId={preselectedStaffId}
        actorRole={activeSession.role}
        actorAccountId={activeSession.accountId}
        staff={staff}
        existingAccounts={accounts}
        onClose={() => setAccountModalOpen(false)}
        onSave={(acc) => {
          onUpsertAccount(acc);
          showNotice(
            editingAccount
              ? `Đã cập nhật tài khoản ${acc.username}.`
              : `Đã tạo tài khoản ${acc.username}.`
          );
        }}
      />

      <ChangePasswordModal
        open={Boolean(passwordTarget)}
        account={passwordTarget}
        isAdminReset={passwordTarget?.id !== activeSession.accountId}
        onClose={() => setPasswordTarget(null)}
        onSuccess={(accountId, hash, salt) => {
          onUpdateAccountPassword(accountId, hash, salt);
          showNotice('Đã cập nhật mật khẩu tài khoản.');
        }}
      />
    </div>
  );
}
