import React, { useState } from 'react';
import { NAVIGATION_ITEMS } from '../../config/navigation';
import { MenuPageId, NotificationItem, ThemeMode, UserProfile } from '../../types';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  activePage: MenuPageId;
  onSelectPage: (page: MenuPageId) => void;
  allowedPages?: MenuPageId[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  user: UserProfile;
  storeName: string;
  slogan: string;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activePage,
  onSelectPage,
  allowedPages,
  theme,
  onToggleTheme,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  user,
  storeName,
  slogan,
  onOpenChangePassword,
  onLogout,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav =
    NAVIGATION_ITEMS.find((item) => item.id === activePage) ?? NAVIGATION_ITEMS[0];
  const canOpenSettings = allowedPages ? allowedPages.includes('settings') : true;

  return (
    <div className="min-h-screen flex bg-[#F5F0E8] dark:bg-[#171210] text-[#3B2924] dark:text-[#F5F0E8] transition-colors">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        allowedPages={allowedPages}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        storeName={storeName}
        slogan={slogan}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          currentNav={currentNav}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          notifications={notifications}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllRead={onMarkAllRead}
          user={user}
          onNavigate={onSelectPage}
          canOpenSettings={canOpenSettings}
          onOpenChangePassword={onOpenChangePassword}
          onLogout={onLogout}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-[#E4DBD0]/70 dark:border-[#362B26]/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#68554D] dark:text-[#B9ACA1]">
          <span>
            {storeName} · <span className="font-serif italic">{slogan}</span>
          </span>
          <span>Dữ liệu được lưu cục bộ trên trình duyệt (LocalStorage)</span>
        </footer>
      </div>
    </div>
  );
}
