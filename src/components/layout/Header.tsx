import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useClock } from '../../hooks/useClock';
import {
  MenuPageId,
  NavigationItem,
  NotificationItem,
  ThemeMode,
  UserProfile,
} from '../../types';
import {
  formatClockTime,
  formatRelativeTime,
  formatVietnameseDate,
} from '../../utils/format';
import { UserAvatar } from '../common/UserAvatar';

interface HeaderProps {
  currentNav: NavigationItem;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  user: UserProfile;
  onNavigate: (page: MenuPageId) => void;
  canOpenSettings?: boolean;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
}

export function Header({
  currentNav,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  user,
  onNavigate,
  canOpenSettings = true,
  onOpenChangePassword,
  onLogout,
}: HeaderProps) {
  const now = useClock();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 shrink-0 bg-white/95 dark:bg-[#221B18]/95 backdrop-blur-sm border-b border-[#E4DBD0] dark:border-[#362B26] px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      {/* Left Zone: Mobile toggle + current page title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu điều hướng"
          className="lg:hidden w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex items-baseline gap-2.5">
          <h1 className="text-[17px] sm:text-[18px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] tracking-tight whitespace-nowrap truncate">
            {currentNav.label}
          </h1>
          <span
            className="hidden xl:inline text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap"
            aria-hidden="true"
          >
            /
          </span>
          <span className="hidden xl:inline text-xs text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap truncate">
            {user.branch}
          </span>
        </div>
      </div>

      {/* Right Zone: Clock & Date · Theme · Notifications · Account */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Real-time clock & Vietnamese date */}
        <div className="hidden md:flex items-center gap-2 pr-3 border-r border-[#E4DBD0] dark:border-[#362B26] text-[13px] whitespace-nowrap shrink-0">
          <span className="font-mono font-medium tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
            {formatClockTime(now)}
          </span>
          <span className="text-[#68554D]/60 dark:text-[#B9ACA1]/50" aria-hidden="true">
            ·
          </span>
          <span className="text-[#68554D] dark:text-[#B9ACA1]">
            {formatVietnameseDate(now)}
          </span>
        </div>

        {/* Light / Dark Mode Switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'
          }
          title={
            theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'
          }
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952]"
        >
          {theme === 'dark' ? (
            <Sun className="w-[18px] h-[18px]" />
          ) : (
            <Moon className="w-[18px] h-[18px]" />
          )}
        </button>

        {/* Notifications Popover */}
        <div className="relative shrink-0" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Thông báo${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ''}`}
            aria-expanded={notifOpen}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952]"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#A87952] text-white text-[10px] font-semibold leading-4 text-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-[320px] sm:w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-xl overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                    Thông báo
                  </h2>
                  <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                    {unreadCount > 0
                      ? `${unreadCount} thông báo chưa đọc`
                      : 'Tất cả đã được đọc'}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Đọc tất cả</span>
                  </button>
                )}
              </div>

              <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]">
                    Chưa có thông báo nào.
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onMarkNotificationRead(item.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer hover:bg-[#F5F0E8]/70 dark:hover:bg-[#2D2420]/80 ${
                        item.read ? 'opacity-75' : 'bg-[#F5F0E8]/40 dark:bg-[#2D2420]/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap shrink-0 tabular-nums">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                        <span>
                          {item.source === 'sample' ? 'Dữ liệu mẫu' : 'Hệ thống'}
                        </span>
                        {!item.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#A87952] dark:text-[#C49368]">
                              Chưa đọc
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Account Profile Dropdown */}
        <div className="relative shrink-0" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex items-center gap-2.5 pl-1 pr-1.5 sm:pr-2 py-1 rounded-xl hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952]"
          >
            <UserAvatar src={user.avatarUrl} name={user.name} size="sm" />
            <div className="hidden sm:flex flex-col text-left leading-tight">
              <span className="text-[13px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] whitespace-nowrap max-w-[140px] truncate">
                {user.name}
              </span>
              <span className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] whitespace-nowrap">
                {user.role}
              </span>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-[260px] rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-xl overflow-hidden z-40">
              <div className="p-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center gap-3">
                <UserAvatar src={user.avatarUrl} name={user.name} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate">
                    {user.name}
                  </div>
                  <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] truncate">
                    {user.email}
                  </div>
                </div>
              </div>
              <div className="px-4 py-2.5 text-xs text-[#68554D] dark:text-[#B9ACA1] border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between">
                <span>Vai trò</span>
                <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                  {user.role}
                </span>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setProfileOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[#A87952] dark:text-[#C49368]" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#A87952]" />
                  )}
                  <span>
                    {theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
                  </span>
                </button>
                {canOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1]" />
                    <span>Cài đặt hệ thống</span>
                  </button>
                )}
                {onOpenChangePassword && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChangePassword();
                      setProfileOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#68554D] dark:text-[#B9ACA1]" />
                    <span>Đổi mật khẩu</span>
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-[13px] font-medium text-[#9E2A22] dark:text-[#F5B4AE] hover:bg-[#FCEBE9] dark:hover:bg-[#3A1E1C] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
