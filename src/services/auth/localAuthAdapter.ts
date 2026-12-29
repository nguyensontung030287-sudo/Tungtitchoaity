import { AuthSession, UserAccount } from '../../types';
import { getEffectivePermissions } from '../../utils/rbac';
import { AuthAdapter, AuthSignInResult } from './types';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(buffer));
  }
  // Fallback non-cryptographic digest only when Web Crypto is unavailable
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Browser-only demo authentication adapter.
 * Passwords are stored as salted SHA-256 digests (never plaintext).
 * Note: Client-side LocalStorage cannot defend against users with direct
 * browser access; swap with Firebase/Supabase adapter for production.
 */
export const localAuthAdapter: AuthAdapter = {
  provider: 'local-demo',

  generateSalt(): string {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint8Array(16);
      crypto.getRandomValues(buf);
      return bytesToHex(buf);
    }
    return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
  },

  async hashPassword(password: string, salt: string): Promise<string> {
    return sha256Hex(`drip-coffee-v1:${salt}:${password}`);
  },

  async verifyPassword(
    account: UserAccount,
    password: string
  ): Promise<boolean> {
    if (!account.passwordHash || !account.passwordSalt) return false;
    const candidate = await this.hashPassword(password, account.passwordSalt);
    return candidate === account.passwordHash;
  },

  buildSession(account: UserAccount): AuthSession {
    return {
      accountId: account.id,
      staffId: account.staffId,
      username: account.username,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      permissions: getEffectivePermissions(account.role, account.permissions),
      provider: 'local-demo',
      loggedInAt: new Date().toISOString(),
    };
  },

  async signIn(
    accounts: UserAccount[],
    identifier: string,
    password: string
  ): Promise<AuthSignInResult> {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId) {
      return {
        ok: false,
        error: 'Vui lòng nhập tên đăng nhập hoặc email.',
      };
    }

    const account = accounts.find(
      (a) =>
        a.username.toLowerCase() === cleanId ||
        a.email.toLowerCase() === cleanId
    );

    if (!account) {
      return {
        ok: false,
        error: 'Tài khoản không tồn tại trên hệ thống.',
      };
    }

    if (account.status === 'locked') {
      return {
        ok: false,
        error:
          'Tài khoản này đã bị khóa. Vui lòng liên hệ Admin để mở khóa.',
      };
    }

    if (!account.passwordHash) {
      return {
        ok: false,
        needsPasswordSetup: true,
        account,
        error:
          'Tài khoản chưa thiết lập mật khẩu. Vui lòng tạo mật khẩu mới để bắt đầu đăng nhập.',
      };
    }

    if (!password) {
      return { ok: false, error: 'Vui lòng nhập mật khẩu.' };
    }

    const valid = await this.verifyPassword(account, password);
    if (!valid) {
      return { ok: false, error: 'Mật khẩu không chính xác.' };
    }

    return {
      ok: true,
      session: this.buildSession(account),
      account,
    };
  },
};
