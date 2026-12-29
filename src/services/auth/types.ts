import { AccountRole, AuthSession, UserAccount } from '../../types';

/**
 * Pluggable authentication adapter contract.
 * Replace LocalAuthAdapter with a FirebaseAuthAdapter or SupabaseAuthAdapter
 * to upgrade from browser-only demo storage to server-verified authentication
 * without modifying UI components.
 */
export interface AuthSignInResult {
  ok: boolean;
  session?: AuthSession;
  error?: string;
  needsPasswordSetup?: boolean;
  account?: UserAccount;
}

export interface AuthAdapter {
  readonly provider: 'local-demo' | 'firebase' | 'supabase';
  hashPassword(password: string, salt: string): Promise<string>;
  generateSalt(): string;
  verifyPassword(account: UserAccount, password: string): Promise<boolean>;
  signIn(
    accounts: UserAccount[],
    identifier: string,
    password: string
  ): Promise<AuthSignInResult>;
  buildSession(account: UserAccount): AuthSession;
}

export const AUTH_PROVIDER_LABELS: Record<
  AuthAdapter['provider'],
  string
> = {
  'local-demo': 'LocalStorage (Bản thử nghiệm)',
  firebase: 'Firebase Authentication',
  supabase: 'Supabase Auth',
};

export interface UpgradeGuideEntry {
  provider: 'Firebase Authentication' | 'Supabase Auth';
  summary: string;
  steps: string[];
}

export const AUTH_UPGRADE_GUIDES: UpgradeGuideEntry[] = [
  {
    provider: 'Firebase Authentication',
    summary: 'Thay thế LocalAuthAdapter bằng SDK firebase/auth và Custom Claims.',
    steps: [
      'Lưu thông tin nhân viên, vai trò và quyền trên Firestore (bảo vệ bằng Security Rules).',
      'Xác thực đăng nhập qua signInWithEmailAndPassword và quản lý phiên tự động.',
      'Chặn tài khoản bị khóa ở cả Firebase Auth (disabled) lẫn Firestore Rules.',
    ],
  },
  {
    provider: 'Supabase Auth',
    summary: 'Thay thế LocalAuthAdapter bằng @supabase/supabase-js và Row Level Security.',
    steps: [
      'Dùng supabase.auth.signInWithPassword và lưu hồ sơ vai trò trong bảng public.profiles.',
      'Thiết lập chính sách RLS theo role (admin / manager / cashier / staff) trên PostgreSQL.',
      'Ghi nhật ký hoạt động bất biến bằng database trigger ở phía máy chủ.',
    ],
  },
];

export const ROLE_TO_USER_LABEL: Record<AccountRole, string> = {
  admin: 'Admin',
  manager: 'Quản lý',
  cashier: 'Thu ngân',
  staff: 'Nhân viên',
};
