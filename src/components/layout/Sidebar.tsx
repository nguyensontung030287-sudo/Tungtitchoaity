import React from 'react';
import {
  Armchair,
  BarChart3,
  Boxes,
  Coffee,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Settings,
  ShoppingBag,
  Truck,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NAV_SECTION_LABELS, NAVIGATION_ITEMS } from '../../config/navigation';
import { MenuPageId, NavigationItem } from '../../types';
import { BrandLogo } from '../common/BrandLogo';

const ICON_MAP: Record<NavigationItem['iconName'], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  ShoppingBag,
  Armchair,
  Coffee,
  ReceiptText,
  Boxes,
  Truck,
  Wallet,
  Users,
  UserCog,
  BarChart3,
  Settings,
};

interface SidebarProps {
  activePage: MenuPageId;
  onSelectPage: (page: MenuPageId) => void;
  allowedPages?: MenuPageId[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  storeName: string;
  slogan: string;
}

const SECTION_ORDER: NavigationItem['section'][] = [
  'main',
  'operations',
  'people',
  'system',
];

export function Sidebar({
  activePage,
  onSelectPage,
  allowedPages,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  storeName,
  slogan,
}: SidebarProps) {
  const handleSelect = (page: MenuPageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const visibleItems = allowedPages
    ? NAVIGATION_ITEMS.filter((item) => allowedPages.includes(item.id))
    : NAVIGATION_ITEMS;
  const brandTargetPage = visibleItems[0]?.id ?? 'pos';

  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex h-full flex-col bg-[#3B2924] dark:bg-[#1E1714] text-[#F5F0E8] border-r border-[#3B2924] dark:border-[#362B26] transition-colors">
        {/* Brand Header */}
        <div
          className={`h-16 shrink-0 flex items-center border-b border-white/10 ${
            isCollapsed ? 'justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect(brandTargetPage)}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] rounded-lg py-1 min-w-0"
            title={storeName}
          >
            <BrandLogo
              collapsed={isCollapsed}
              onDark
              storeName={storeName}
              slogan={slogan}
            />
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng thanh điều hướng"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#D6C6B8] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="flex-1 overflow-y-auto py-4 px-3 space-y-5"
        >
          {SECTION_ORDER.map((section) => {
            const items = visibleItems.filter(
              (item) => item.section === section
            );
            if (items.length === 0) return null;
            return (
              <div key={section} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 pb-1 text-[11px] font-medium text-[#C8B8AB]/75 tracking-[0.02em]">
                    {NAV_SECTION_LABELS[section]}
                  </div>
                )}

                {items.map((item) => {
                  const Icon = ICON_MAP[item.iconName];
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={isCollapsed ? item.label : undefined}
                      className={`group relative w-full flex items-center rounded-xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] ${
                        isCollapsed
                          ? 'justify-center h-11 px-0'
                          : 'justify-between h-10 px-3'
                      } ${
                        isActive
                          ? 'bg-[#A87952] text-white font-semibold shadow-sm'
                          : 'text-[#EAE0D7]/85 hover:bg-white/10 hover:text-white font-medium'
                      }`}
                    >
                      <span
                        className={`flex items-center min-w-0 ${
                          isCollapsed ? 'justify-center' : 'gap-3'
                        }`}
                      >
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                            isActive
                              ? 'text-white'
                              : 'text-[#D6C6B8]/85 group-hover:text-white'
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="text-[13.5px] whitespace-nowrap truncate">
                            {item.label}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Collapse Control (Desktop only) */}
        {!isMobileDrawer && (
          <div className="shrink-0 p-3 border-t border-white/10">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              className={`w-full h-10 rounded-xl flex items-center text-[13px] font-medium text-[#D6C6B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] ${
                isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
              }`}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="w-[18px] h-[18px] shrink-0" />
                  <span className="whitespace-nowrap truncate">
                    Thu gọn thanh bên
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed/Sticky Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 z-20 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[78px]' : 'w-[258px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-[#1B1310]/60 backdrop-blur-[2px]"
          onClick={onCloseMobile}
        />
        <aside
          className={`relative h-full w-[272px] max-w-[82vw] shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderNavContent(true)}
        </aside>
      </div>
    </>
  );
}
