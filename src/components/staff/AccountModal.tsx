import { useEffect, useState } from 'react';
import { Shield, X } from 'lucide-react';
import { NAVIGATION_ITEMS } from '../../config/navigation';
import { localAuthAdapter } from '../../services/auth/localAuthAdapter';
import {
  AccountRole,
  AccountStatus,
  MenuPageId,
  StaffMember,
  UserAccount,
} from '../../types';
import {
  ALL_MENU_PAGES,
  ROLE_META,
  getEffectivePermissions,
} from '../../utils/rbac';

interface AccountModalProps {
  open: boolean;
  editing: UserAccount | null;
  preselectedStaffId?: string;
  actorRole: AccountRole;
  actorAccountId: string;
  staff: StaffMember[];
  existingAccounts: UserAccount[];
  onClose: () => void;
  onSave: (account: UserAccount) => void;
}

const ASSIGNABLE_ROLES: AccountRole[] = [
  'admin',
  'manager',
  'cashier',
  'staff',
];

export function AccountModal({
  open,
  editing,
  preselectedStaffId,
  actorRole,
  actorAccountId,
  staff,
  existingAccounts,
  onClose,
  onSave,
}: AccountModalProps) {
  const [staffId, setStaffId] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AccountRole>('staff');
  const [status, setStatus] = useState<AccountStatus>('active');
  const [permissions, setPermissions] = useState<MenuPageId[]>([
    'pos',
    'tables',
  ]);
  const [initialPassword, setInitialPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const availableRoles =
    actorRole === 'admin'
      ? ASSIGNABLE_ROLES
      : ASSIGNABLE_ROLES.filter((r) => r !== 'admin');

  const isEditingSelf = editing?.id === actorAccountId;

  useEffect(() => {
    if (!open) return;
    setError('');
    setInitialPassword('');

    if (editing) {
      setStaffId(editing.staffId);
      setUsername(editing.username);
      setEmail(editing.email);
      setDisplayName(editing.displayName);
      setRole(editing.role);
      setStatus(editing.status);
      setPermissions(
        getEffectivePermissions(editing.role, editing.permissions)
      );
    } else {
      const targetStaff =
        staff.find((s) => s.id === preselectedStaffId) ??
        staff.find((s) => !existingAccounts.some((a) => a.staffId === s.id)) ??
        staff[0];
      setStaffId(targetStaff?.id ?? '');
      setDisplayName(targetStaff?.name ?? '');
      setUsername('');
      setEmail('');
      setRole('cashier');
      setStatus('active');
      setPermissions(ROLE_META.cashier.defaultPermissions);
    }
  }, [open, editing, preselectedStaffId, staff, existingAccounts]);

  if (!open) return null;

  const handleStaffChange = (nextId: string) => {
    setStaffId(nextId);
    const match = staff.find((s) => s.id === nextId);
    if (match && !editing) {
      setDisplayName(match.name);
    }
  };

  const handleRoleChange = (nextRole: AccountRole) => {
    setRole(nextRole);
    setPermissions(ROLE_META[nextRole].defaultPermissions);
  };

  const togglePermission = (pageId: MenuPageId) => {
    if (role !== 'staff') return;
    if (pageId === 'settings' || pageId === 'staff') return;
    setPermissions((prev) =>
      prev.includes(pageId)
        ? prev.filter((p) => p !== pageId)
        : [...prev, pageId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    if (!cleanUsername || !/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      setError(
        'Tên đăng nhập từ 3–32 ký tự, chỉ gồm chữ thường, số, dấu chấm, gạch ngang hoặc gạch dưới.'
      );
      return;
    }
    if (!cleanDisplayName) {
      setError('Vui lòng nhập tên hiển thị tài khoản.');
      return;
    }
    if (
      cleanEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setError('Định dạng email không hợp lệ.');
      return;
    }
    const dupUsername = existingAccounts.some(
      (a) => a.id !== editing?.id && a.username.toLowerCase() === cleanUsername
    );
    if (dupUsername) {
      setError(`Tên đăng nhập "${cleanUsername}" đã được sử dụng.`);
      return;
    }
    if (cleanEmail) {
      const dupEmail = existingAccounts.some(
        (a) =>
          a.id !== editing?.id &&
          a.email.toLowerCase() === cleanEmail
      );
      if (dupEmail) {
        setError(`Email "${cleanEmail}" đã được liên kết với tài khoản khác.`);
        return;
      }
    }
    if (initialPassword && initialPassword.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (isEditingSelf && status === 'locked') {
      setError('Không thể tự khóa tài khoản đang đăng nhập.');
      return;
    }

    setSubmitting(true);
    try {
      let passwordHash = editing?.passwordHash ?? '';
      let passwordSalt = editing?.passwordSalt ?? '';

      if (initialPassword) {
        passwordSalt = localAuthAdapter.generateSalt();
        passwordHash = await localAuthAdapter.hashPassword(
          initialPassword,
          passwordSalt
        );
      }

      const nowIso = new Date().toISOString();
      const effectivePerms = getEffectivePermissions(role, permissions);

      onSave({
        id: editing?.id ?? `acc-${Date.now()}`,
        staffId: staffId || editing?.staffId || '',
        username: cleanUsername,
        email: cleanEmail || `${cleanUsername}@dripcoffee.local`,
        displayName: cleanDisplayName,
        role,
        status,
        permissions: effectivePerms,
        passwordHash,
        passwordSalt,
        createdAt: editing?.createdAt ?? nowIso,
        updatedAt: nowIso,
        lastLoginAt: editing?.lastLoginAt,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const effectivePreview = getEffectivePermissions(role, permissions);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="shrink-0 px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3">
          <div>
            <h2
              id="account-modal-title"
              className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
            >
              {editing ? 'Chỉnh sửa tài khoản & phân quyền' : 'Tạo tài khoản đăng nhập'}
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
              Liên kết hồ sơ nhân viên, gán vai trò RBAC và thiết lập mật khẩu an toàn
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl text-xs font-medium bg-[#FCEBE9] text-[#9E2A22] border border-[#F0C7C2] dark:bg-[#3A1E1C] dark:text-[#F5B4AE] dark:border-[#5D2E2A]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Nhân viên liên kết
              </label>
              <select
                value={staffId}
                onChange={(e) => handleStaffChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              >
                <option value="">-- Không liên kết --</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code ? `${s.code} · ` : ''}
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Tên hiển thị *
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="minhanh.pos"
                autoComplete="off"
                className="w-full h-10 px-3 rounded-xl text-sm font-mono bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="minhanh@dripcoffee.vn"
                autoComplete="off"
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Vai trò phân quyền
              </label>
              <select
                value={role}
                disabled={isEditingSelf && actorRole === 'admin'}
                onChange={(e) =>
                  handleRoleChange(e.target.value as AccountRole)
                }
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952] disabled:opacity-60"
              >
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label} — {ROLE_META[r].shortLabel}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
                {ROLE_META[role].description}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Trạng thái tài khoản
              </label>
              <select
                value={status}
                disabled={isEditingSelf}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952] disabled:opacity-60"
              >
                <option value="active">Đang hoạt động</option>
                <option value="locked">Đã khóa</option>
              </select>
              {isEditingSelf && (
                <p className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
                  Không thể tự khóa tài khoản hiện tại.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
              {editing
                ? 'Đặt lại mật khẩu mới (tùy chọn)'
                : 'Mật khẩu khởi tạo (để trống nếu muốn nhân viên tự đặt lần đầu)'}
            </label>
            <input
              type="password"
              value={initialPassword}
              onChange={(e) => setInitialPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự (mã hóa SHA-256 kèm salt)"
              autoComplete="new-password"
              className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          {/* Permissions Matrix */}
          <div className="rounded-xl border border-[#E4DBD0] dark:border-[#3A2E29] bg-[#F5F0E8]/40 dark:bg-[#1A1412]/70 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#A87952]" />
                <span className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Quyền truy cập menu ({effectivePreview.length}/{ALL_MENU_PAGES.length})
                </span>
              </div>
              {role !== 'staff' && (
                <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                  Tự động áp dụng theo vai trò {ROLE_META[role].label}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NAVIGATION_ITEMS.map((item) => {
                const checked = effectivePreview.includes(item.id);
                const lockedByPolicy =
                  role !== 'staff' ||
                  item.id === 'settings' ||
                  item.id === 'staff';
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs border transition-colors ${
                      checked
                        ? 'bg-white dark:bg-[#221B18] border-[#C9B7A2] dark:border-[#5C4639] text-[#3B2924] dark:text-[#F5F0E8] font-medium'
                        : 'bg-transparent border-transparent text-[#68554D] dark:text-[#B9ACA1]'
                    } ${
                      lockedByPolicy
                        ? 'opacity-80 cursor-default'
                        : 'cursor-pointer hover:border-[#A87952]/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={lockedByPolicy}
                      onChange={() => togglePermission(item.id)}
                      className="w-3.5 h-3.5 rounded accent-[#A87952]"
                    />
                    <span className="truncate">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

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
              disabled={submitting}
              className="h-10 px-5 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Đang lưu...'
                : editing
                ? 'Lưu tài khoản'
                : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
