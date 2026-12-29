import { AccountRole, MenuPageId } from '../types';

export const ALL_MENU_PAGES: MenuPageId[] = [
  'dashboard',
  'pos',
  'tables',
  'menu',
  'orders',
  'inventory',
  'imports',
  'expenses',
  'customers',
  'staff',
  'reports',
  'settings',
];

export const ROLE_META: Record<
  AccountRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultPermissions: MenuPageId[];
    badgeClass: string;
  }
> = {
  admin: {
    label: 'ADMIN',
    shortLabel: 'Admin',
    description: 'Toàn quyền hệ thống, cấu hình cài đặt và quản trị tất cả tài khoản.',
    defaultPermissions: ALL_MENU_PAGES,
    badgeClass:
      'text-[#3B2924] bg-[#EFE8DC] border border-[#D7C7B2] dark:text-[#F5F0E8] dark:bg-[#3A2B25] dark:border-[#584239]',
  },
  manager: {
    label: 'QUẢN LÝ',
    shortLabel: 'Quản lý',
    description: 'Quản lý bán hàng, kho, nhân viên, chi phí và báo cáo.',
    defaultPermissions: [
      'dashboard',
      'pos',
      'tables',
      'menu',
      'orders',
      'inventory',
      'imports',
      'expenses',
      'customers',
      'staff',
      'reports',
    ],
    badgeClass:
      'text-[#3D4F2E] bg-[#EEF2E8] border border-[#CAD5BC] dark:text-[#C9D8B8] dark:bg-[#2B3422] dark:border-[#49573A]',
  },
  cashier: {
    label: 'THU NGÂN',
    shortLabel: 'Thu ngân',
    description: 'Bán hàng tại quầy, thanh toán và xem hóa đơn.',
    defaultPermissions: ['pos', 'tables', 'orders'],
    badgeClass:
      'text-[#8A5A2F] bg-[#FAF0E4] border border-[#E6CEB2] dark:text-[#E8C5A0] dark:bg-[#36271C] dark:border-[#5B412D]',
  },
  staff: {
    label: 'NHÂN VIÊN',
    shortLabel: 'Nhân viên',
    description: 'Chỉ truy cập những chức năng được quản trị viên cấp quyền.',
    defaultPermissions: ['pos', 'tables'],
    badgeClass:
      'text-[#5A4942] bg-[#F5F0E8] border border-[#DDD2C4] dark:text-[#D9CCC3] dark:bg-[#2E211D] dark:border-[#4B3932]',
  },
};

export function getEffectivePermissions(
  role: AccountRole,
  customPermissions: MenuPageId[] = []
): MenuPageId[] {
  if (role === 'admin') return ALL_MENU_PAGES;
  if (role === 'manager') return ROLE_META.manager.defaultPermissions;
  if (role === 'cashier') return ROLE_META.cashier.defaultPermissions;
  // For 'staff', strictly honor granted permissions (can be empty)
  return customPermissions.filter((p) =>
    ALL_MENU_PAGES.includes(p) && p !== 'settings' && p !== 'staff'
  );
}

export function canAccessPage(
  role: AccountRole,
  permissions: MenuPageId[],
  pageId: MenuPageId
): boolean {
  const effective = getEffectivePermissions(role, permissions);
  return effective.includes(pageId);
}

export function getDefaultLandingPage(
  role: AccountRole,
  permissions: MenuPageId[]
): MenuPageId {
  const effective = getEffectivePermissions(role, permissions);
  if (effective.includes('dashboard')) return 'dashboard';
  if (effective.includes('pos')) return 'pos';
  return effective[0] ?? 'pos';
}

export function canManageAccounts(role: AccountRole): boolean {
  return role === 'admin' || role === 'manager';
}

export function canManageRoleTarget(
  actorRole: AccountRole,
  targetRole: AccountRole
): boolean {
  if (actorRole === 'admin') return true;
  if (actorRole === 'manager') return targetRole !== 'admin';
  return false;
}
