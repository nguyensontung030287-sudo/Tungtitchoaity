import { useEffect, useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { localAuthAdapter } from '../../services/auth/localAuthAdapter';
import { UserAccount } from '../../types';

interface ChangePasswordModalProps {
  open: boolean;
  account: UserAccount | null;
  /** When true (admin/manager resetting another user), current password check is skipped. */
  isAdminReset: boolean;
  onClose: () => void;
  onSuccess: (accountId: string, passwordHash: string, passwordSalt: string) => void;
}

export function ChangePasswordModal({
  open,
  account,
  isAdminReset,
  onClose,
  onSuccess,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const needsCurrentPassword = !isAdminReset && Boolean(account?.passwordHash);

  useEffect(() => {
    if (!open) return;
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  }, [open, account]);

  if (!open || !account) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsCurrentPassword && !currentPassword) {
      setError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }

    setSubmitting(true);
    try {
      if (needsCurrentPassword) {
        const ok = await localAuthAdapter.verifyPassword(
          account,
          currentPassword
        );
        if (!ok) {
          setError('Mật khẩu hiện tại không chính xác.');
          return;
        }
      }
      const salt = localAuthAdapter.generateSalt();
      const hash = await localAuthAdapter.hashPassword(newPassword, salt);
      onSuccess(account.id, hash, salt);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] flex items-center justify-center text-[#A87952]">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="change-pw-title"
                className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
              >
                {isAdminReset ? 'Đặt lại mật khẩu' : 'Đổi mật khẩu'}
              </h2>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                {account.displayName} ({account.username})
              </p>
            </div>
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

          {!needsCurrentPassword && !isAdminReset && (
            <div className="px-3.5 py-2.5 rounded-xl text-xs bg-[#FAF0E4] text-[#8A5A2F] border border-[#E6CEB2] dark:bg-[#36271C] dark:text-[#E8C5A0] dark:border-[#5B412D]">
              Tài khoản chưa có mật khẩu. Hãy thiết lập mật khẩu mới để bảo vệ quyền truy cập khi đăng nhập.
            </div>
          )}

          {needsCurrentPassword && (
            <div>
              <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
              Mật khẩu mới
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              autoComplete="new-password"
              className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] mb-1.5">
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full h-10 px-3 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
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
              {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
