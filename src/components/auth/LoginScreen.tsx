import { useState } from 'react';
import {
  AlertCircle,
  Coffee,
  KeyRound,
  LogIn,
  Moon,
  Sun,
} from 'lucide-react';
import { localAuthAdapter } from '../../services/auth/localAuthAdapter';
import { AuthSession, ThemeMode, UserAccount } from '../../types';
import { ROLE_META } from '../../utils/rbac';

interface LoginScreenProps {
  storeName: string;
  slogan: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  accounts: UserAccount[];
  onClaimPassword: (
    accountId: string,
    passwordHash: string,
    passwordSalt: string
  ) => void;
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginScreen({
  storeName,
  slogan,
  theme,
  onToggleTheme,
  accounts,
  onClaimPassword,
  onLoginSuccess,
}: LoginScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // First-run password setup state for unclaimed accounts
  const [setupAccount, setSetupAccount] = useState<UserAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await localAuthAdapter.signIn(
        accounts,
        identifier,
        password
      );
      if (result.ok && result.session) {
        onLoginSuccess(result.session);
        return;
      }
      if (result.needsPasswordSetup && result.account) {
        setSetupAccount(result.account);
        setNewPassword('');
        setConfirmPassword('');
        setError('');
        return;
      }
      setError(result.error ?? 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupAccount) return;
    setError('');

    if (newPassword.length < 6) {
      setError('Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu chưa khớp.');
      return;
    }

    setLoading(true);
    try {
      const salt = localAuthAdapter.generateSalt();
      const hash = await localAuthAdapter.hashPassword(newPassword, salt);
      onClaimPassword(setupAccount.id, hash, salt);
      const session = localAuthAdapter.buildSession({
        ...setupAccount,
        passwordHash: hash,
        passwordSalt: salt,
      });
      onLoginSuccess(session);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E8] dark:bg-[#171210] text-[#3B2924] dark:text-[#F5F0E8] transition-colors">
      {/* Minimal Top Bar */}
      <div className="h-16 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white flex items-center justify-center">
            <Coffee className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-wide">{storeName}</div>
            <div className="text-[10px] tracking-[0.12em] uppercase text-[#68554D] dark:text-[#B9ACA1]">
              {slogan}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'
          }
          className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#E4DBD0] dark:border-[#362B26] bg-white dark:bg-[#221B18] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#EFE8DC] dark:hover:bg-[#2D2420] cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Centered Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
                {setupAccount
                  ? 'Thiết lập mật khẩu lần đầu'
                  : 'Đăng nhập hệ thống'}
              </h1>
              <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] leading-relaxed">
                {setupAccount
                  ? `Tài khoản "${setupAccount.username}" (${ROLE_META[setupAccount.role].shortLabel}) chưa có mật khẩu. Hãy tạo mật khẩu riêng để bảo vệ quyền truy cập.`
                  : 'Sử dụng tài khoản nhân viên do quản trị viên cấp để truy cập đúng phân quyền.'}
              </p>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-xl text-xs font-medium bg-[#FCEBE9] text-[#9E2A22] border border-[#F0C7C2] dark:bg-[#3A1E1C] dark:text-[#F5B4AE] dark:border-[#5D2E2A] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {setupAccount ? (
              <form onSubmit={handleClaimPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Mật khẩu mới
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    autoFocus
                    autoComplete="new-password"
                    className="w-full h-11 px-3.5 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    className="w-full h-11 px-3.5 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                  />
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSetupAccount(null);
                      setError('');
                    }}
                    className="h-11 px-4 rounded-xl text-sm font-medium border border-[#E4DBD0] dark:border-[#3A2E29] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 h-11 px-4 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{loading ? 'Đang lưu...' : 'Lưu & Đăng nhập'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Tên đăng nhập hoặc email
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Ví dụ: admin, quanly, thungan, nhanvien"
                    autoComplete="username"
                    className="w-full h-11 px-3.5 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Mật khẩu
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Để trống nếu tài khoản chưa đặt mật khẩu lần đầu"
                    autoComplete="current-password"
                    className="w-full h-11 px-3.5 rounded-xl text-sm bg-[#F5F0E8]/60 dark:bg-[#1A1412] border border-[#E4DBD0] dark:border-[#3A2E29] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 px-4 rounded-xl text-sm font-semibold bg-[#3B2924] dark:bg-[#A87952] text-white hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'Đang kiểm tra...' : 'Đăng nhập'}</span>
                </button>
              </form>
            )}

            {/* Quick Username Directory (No Hardcoded Passwords) */}
            {!setupAccount && accounts.length > 0 && (
              <div className="pt-4 border-t border-[#E4DBD0] dark:border-[#362B26] space-y-2.5">
                <div className="text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Danh sách tài khoản hiện có (chọn để điền nhanh tên đăng nhập)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {accounts.slice(0, 6).map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setIdentifier(acc.username);
                        setPassword('');
                        setError('');
                      }}
                      className="text-left px-3 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] bg-[#F5F0E8]/40 dark:bg-[#1A1412]/70 hover:border-[#A87952] transition-colors cursor-pointer"
                    >
                      <div className="font-mono text-xs font-semibold truncate">
                        {acc.username}
                      </div>
                      <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] truncate">
                        {ROLE_META[acc.role].shortLabel}
                        {acc.status === 'locked'
                          ? ' · Đã khóa'
                          : !acc.passwordHash
                          ? ' · Chưa đặt MK'
                          : ''}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-[#68554D] dark:text-[#B9ACA1] leading-relaxed px-2">
            Phiên bản LocalStorage chỉ dùng để thử nghiệm cục bộ và không bảo đảm an toàn trước người có quyền truy cập trình duyệt. Kiến trúc xác thực đã tách sẵn để nâng cấp lên Firebase Authentication hoặc Supabase Auth.
          </p>
        </div>
      </div>
    </div>
  );
}
