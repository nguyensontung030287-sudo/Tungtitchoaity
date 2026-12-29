import { useEffect, useMemo, useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { CustomersPage } from './components/customers/CustomersPage';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { ExpensesPage } from './components/expenses/ExpensesPage';
import { ImportsPage } from './components/imports/ImportsPage';
import { InventoryPage } from './components/inventory/InventoryPage';
import { AppShell } from './components/layout/AppShell';
import { MenuPage } from './components/menu/MenuPage';
import { ModulePlaceholderPage } from './components/modules/ModulePlaceholderPage';
import { InvoicePrintModal } from './components/orders/InvoicePrintModal';
import { OrdersPage } from './components/orders/OrdersPage';
import { PosPage } from './components/pos/PosPage';
import { ReportsPage } from './components/reports/ReportsPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { ChangePasswordModal } from './components/staff/ChangePasswordModal';
import { StaffPage } from './components/staff/StaffPage';
import { TablesPage } from './components/tables/TablesPage';
import { NAVIGATION_ITEMS } from './config/navigation';
import { useAppState } from './hooks/useAppState';
import { localAuthAdapter } from './services/auth/localAuthAdapter';
import { AuthSession, MenuPageId, OrderRecord } from './types';
import {
  canAccessPage,
  getDefaultLandingPage,
  getEffectivePermissions,
} from './utils/rbac';

export default function App() {
  const [activePage, setActivePage] = useState<MenuPageId>('dashboard');
  const [posPreselectedTableId, setPosPreselectedTableId] = useState<
    string | null
  >(null);
  const [sharedPrintOrder, setSharedPrintOrder] = useState<OrderRecord | null>(
    null
  );

  const {
    state,
    gsConfig,
    syncStatus,
    updateGsConfig,
    testGsConnection,
    initGsDatabase,
    syncFromSheets,
    migrateLocalToSheets,
    setTheme,
    toggleTheme,
    updateSettings,
    upsertExpense,
    deleteExpense,
    completePosOrder,
    addTable,
    updateTableInfo,
    deleteTable,
    setTableStatus,
    saveOpenTableOrder,
    addItemToTableOrder,
    removeItemFromTableOrder,
    transferTable,
    mergeTables,
    closeTable,
    cancelOrder,
    refundOrder,
    upsertInventoryItem,
    deleteInventoryItem,
    adjustInventoryStock,
    upsertProductRecipe,
    deleteProductRecipe,
    upsertSupplier,
    deleteSupplier,
    upsertPurchaseOrder,
    confirmPurchaseOrder,
    cancelPurchaseOrder,
    upsertCustomer,
    deleteCustomer,
    adjustCustomerPoints,
    updateMembershipTiers,
    upsertPromotion,
    togglePromotionActive,
    deletePromotion,
    upsertStaffMember,
    deleteStaffMember,
    upsertAccount,
    toggleAccountLock,
    updateAccountPassword,
    syncActiveUserFromSession,
    recordLogoutActivity,
    upsertMenuProduct,
    deleteMenuProduct,
    toggleProductHidden,
    updateProductPrice,
    addMenuCategory,
    updateMenuCategory,
    deleteMenuCategory,
    upsertMenuTopping,
    toggleToppingAvailable,
    deleteMenuTopping,
    markNotificationRead,
    markAllNotificationsRead,
    clearSampleData,
    restoreSampleData,
    restoreFromBackupState,
  } = useAppState();

  const [activeSession, setActiveSession] = useState<AuthSession | null>(() => {
    const bootAccount =
      state.accounts.find((a) => a.role === 'admin' && a.status === 'active') ??
      state.accounts.find((a) => a.status === 'active') ??
      null;
    return bootAccount ? localAuthAdapter.buildSession(bootAccount) : null;
  });
  const [changePwOpen, setChangePwOpen] = useState(false);

  const currentAccount = useMemo(
    () =>
      activeSession
        ? state.accounts.find((a) => a.id === activeSession.accountId) ?? null
        : null,
    [activeSession, state.accounts]
  );

  const effectiveRole = currentAccount?.role ?? activeSession?.role ?? 'staff';
  const effectivePermissions = useMemo(
    () =>
      activeSession
        ? getEffectivePermissions(
            effectiveRole,
            currentAccount?.permissions ?? activeSession.permissions
          )
        : [],
    [activeSession, effectiveRole, currentAccount?.permissions]
  );

  const safeActivePage: MenuPageId = useMemo(() => {
    if (!activeSession) return 'dashboard';
    if (canAccessPage(effectiveRole, effectivePermissions, activePage)) {
      return activePage;
    }
    return getDefaultLandingPage(effectiveRole, effectivePermissions);
  }, [activeSession, effectiveRole, effectivePermissions, activePage]);

  useEffect(() => {
    if (activeSession && safeActivePage !== activePage) {
      setActivePage(safeActivePage);
    }
  }, [activeSession, safeActivePage, activePage]);

  // Keep state.user aligned with activeSession after page reload so RBAC guards & order staff attribution stay accurate
  useEffect(() => {
    if (activeSession && state.user.accountId !== activeSession.accountId) {
      syncActiveUserFromSession(activeSession);
    }
  }, [activeSession, state.user.accountId, syncActiveUserFromSession]);

  const handleSelectPage = (page: MenuPageId) => {
    if (activeSession && !canAccessPage(effectiveRole, effectivePermissions, page)) {
      setActivePage(getDefaultLandingPage(effectiveRole, effectivePermissions));
      return;
    }
    setActivePage(page);
  };

  const handleLoginSuccess = (session: AuthSession) => {
    setActiveSession(session);
    syncActiveUserFromSession(session);
    const landing = getDefaultLandingPage(session.role, session.permissions);
    setActivePage(landing);
  };

  const handleLogout = () => {
    if (activeSession) {
      recordLogoutActivity(activeSession.displayName, activeSession.username);
    }
    setChangePwOpen(false);
    setActiveSession(null);
  };

  const currentNav =
    NAVIGATION_ITEMS.find((item) => item.id === safeActivePage) ??
    NAVIGATION_ITEMS[0];

  const getModuleRecordCount = (pageId: MenuPageId): number | null => {
    if (pageId === 'orders' || pageId === 'pos' || pageId === 'reports') {
      return state.orders.length;
    }
    if (pageId === 'tables') {
      return state.tables.length;
    }
    if (pageId === 'menu') {
      return state.menuProducts.length;
    }
    if (pageId === 'inventory') {
      return state.inventory.length;
    }
    if (pageId === 'imports') {
      return state.purchaseOrders.length;
    }
    if (pageId === 'expenses') {
      return state.expenses.length;
    }
    if (pageId === 'customers') {
      return state.customers.length;
    }
    if (pageId === 'staff') {
      return state.staff.length;
    }
    return null;
  };

  const renderPage = () => {
    if (
      activeSession &&
      !canAccessPage(effectiveRole, effectivePermissions, safeActivePage)
    ) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-8 text-center">
          <h2 className="text-lg font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Không có quyền truy cập
          </h2>
          <p className="text-sm text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Tài khoản hiện tại không được cấp quyền sử dụng chức năng này.
          </p>
        </div>
      );
    }

    if (safeActivePage === 'dashboard') {
      return (
        <DashboardPage
          orders={state.orders}
          expenses={state.expenses}
          tables={state.tables}
          inventory={state.inventory}
          inventoryTransactions={state.inventoryTransactions}
          staff={state.staff}
          activities={state.activities}
          showSampleData={state.settings.showSampleData}
          theme={state.settings.theme}
          onNavigate={handleSelectPage}
        />
      );
    }

    if (safeActivePage === 'pos') {
      return (
        <PosPage
          categories={state.menuCategories}
          products={state.menuProducts}
          toppings={state.menuToppings}
          tables={state.tables}
          orders={state.orders}
          inventory={state.inventory}
          productRecipes={state.productRecipes}
          customers={state.customers}
          membershipTiers={state.membershipTiers}
          promotions={state.promotions}
          preselectedTableId={posPreselectedTableId}
          onClearPreselectedTable={() => setPosPreselectedTableId(null)}
          onSaveOpenTableOrder={saveOpenTableOrder}
          onCompleteOrder={completePosOrder}
          onPrintOrder={setSharedPrintOrder}
          onNavigate={handleSelectPage}
        />
      );
    }

    if (safeActivePage === 'tables') {
      return (
        <TablesPage
          tables={state.tables}
          orders={state.orders}
          categories={state.menuCategories}
          products={state.menuProducts}
          toppings={state.menuToppings}
          inventory={state.inventory}
          productRecipes={state.productRecipes}
          onAddTable={addTable}
          onUpdateTableInfo={updateTableInfo}
          onDeleteTable={deleteTable}
          onSetTableStatus={setTableStatus}
          onAddItemToTableOrder={addItemToTableOrder}
          onRemoveItemFromTableOrder={removeItemFromTableOrder}
          onTransferTable={transferTable}
          onMergeTables={mergeTables}
          onCompleteOrder={completePosOrder}
          onCloseTable={closeTable}
          onPrintOrder={setSharedPrintOrder}
          onOpenTableInPos={(tableId) => {
            setPosPreselectedTableId(tableId);
            handleSelectPage('pos');
          }}
          onNavigate={handleSelectPage}
        />
      );
    }

    if (safeActivePage === 'menu') {
      return (
        <MenuPage
          categories={state.menuCategories}
          products={state.menuProducts}
          toppings={state.menuToppings}
          onUpsertProduct={upsertMenuProduct}
          onDeleteProduct={deleteMenuProduct}
          onToggleHidden={toggleProductHidden}
          onUpdatePrice={updateProductPrice}
          onAddCategory={addMenuCategory}
          onUpdateCategory={updateMenuCategory}
          onDeleteCategory={deleteMenuCategory}
          onUpsertTopping={upsertMenuTopping}
          onToggleToppingAvailable={toggleToppingAvailable}
          onDeleteTopping={deleteMenuTopping}
        />
      );
    }

    if (safeActivePage === 'orders') {
      return (
        <OrdersPage
          orders={state.orders}
          staff={state.staff}
          settings={state.settings}
          showSampleData={state.settings.showSampleData}
          onUpdateSettings={updateSettings}
          onCancelOrder={cancelOrder}
          onRefundOrder={refundOrder}
        />
      );
    }

    if (safeActivePage === 'inventory') {
      return (
        <InventoryPage
          inventory={state.inventory}
          transactions={state.inventoryTransactions}
          categories={state.menuCategories}
          products={state.menuProducts}
          recipes={state.productRecipes}
          onUpsertItem={upsertInventoryItem}
          onDeleteItem={deleteInventoryItem}
          onAdjustStock={adjustInventoryStock}
          onSaveRecipe={upsertProductRecipe}
          onDeleteRecipe={deleteProductRecipe}
        />
      );
    }

    if (safeActivePage === 'imports') {
      return (
        <ImportsPage
          suppliers={state.suppliers}
          purchaseOrders={state.purchaseOrders}
          inventory={state.inventory}
          settings={state.settings}
          showSampleData={state.settings.showSampleData}
          defaultImporterName={state.user.name}
          onUpsertSupplier={upsertSupplier}
          onDeleteSupplier={deleteSupplier}
          onUpsertPurchaseOrder={upsertPurchaseOrder}
          onConfirmPurchaseOrder={confirmPurchaseOrder}
          onCancelPurchaseOrder={cancelPurchaseOrder}
        />
      );
    }

    if (safeActivePage === 'expenses') {
      return (
        <ExpensesPage
          expenses={state.expenses}
          orders={state.orders}
          inventoryTransactions={state.inventoryTransactions}
          user={state.user}
          showSampleData={state.settings.showSampleData}
          onUpsertExpense={upsertExpense}
          onDeleteExpense={deleteExpense}
        />
      );
    }

    if (safeActivePage === 'customers') {
      return (
        <CustomersPage
          customers={state.customers}
          orders={state.orders}
          tiers={state.membershipTiers}
          promotions={state.promotions}
          showSampleData={state.settings.showSampleData}
          onUpsertCustomer={upsertCustomer}
          onDeleteCustomer={deleteCustomer}
          onAdjustPoints={adjustCustomerPoints}
          onSaveTiers={updateMembershipTiers}
          onUpsertPromotion={upsertPromotion}
          onTogglePromotionActive={togglePromotionActive}
          onDeletePromotion={deletePromotion}
        />
      );
    }

    if (safeActivePage === 'staff' && activeSession) {
      return (
        <StaffPage
          staff={state.staff}
          accounts={state.accounts}
          activities={state.activities}
          activeSession={activeSession}
          onUpsertStaff={upsertStaffMember}
          onDeleteStaff={deleteStaffMember}
          onUpsertAccount={upsertAccount}
          onToggleAccountLock={toggleAccountLock}
          onUpdateAccountPassword={updateAccountPassword}
        />
      );
    }

    if (safeActivePage === 'reports') {
      return (
        <ReportsPage
          orders={state.orders}
          expenses={state.expenses}
          inventory={state.inventory}
          inventoryTransactions={state.inventoryTransactions}
          purchaseOrders={state.purchaseOrders}
          menuCategories={state.menuCategories}
          menuProducts={state.menuProducts}
          staff={state.staff}
          settings={state.settings}
          showSampleData={state.settings.showSampleData}
          theme={state.settings.theme}
        />
      );
    }

    if (safeActivePage === 'settings') {
      return (
        <SettingsPage
          state={state}
          gsConfig={gsConfig}
          syncStatus={syncStatus}
          onUpdateGsConfig={updateGsConfig}
          onTestGsConnection={testGsConnection}
          onInitGsDatabase={initGsDatabase}
          onSyncFromSheets={syncFromSheets}
          onMigrateLocalToSheets={migrateLocalToSheets}
          onUpdateSettings={updateSettings}
          onSetTheme={setTheme}
          onClearSampleData={clearSampleData}
          onRestoreSampleData={restoreSampleData}
          onRestoreBackup={restoreFromBackupState}
        />
      );
    }

    return (
      <ModulePlaceholderPage
        item={currentNav}
        recordCount={getModuleRecordCount(safeActivePage)}
        onNavigate={handleSelectPage}
      />
    );
  };

  if (!activeSession || currentAccount?.status === 'locked') {
    return (
      <LoginScreen
        storeName={state.settings.storeName}
        slogan={state.settings.slogan}
        theme={state.settings.theme}
        onToggleTheme={toggleTheme}
        accounts={state.accounts}
        onClaimPassword={updateAccountPassword}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <AppShell
      activePage={safeActivePage}
      onSelectPage={handleSelectPage}
      allowedPages={effectivePermissions}
      theme={state.settings.theme}
      onToggleTheme={toggleTheme}
      notifications={state.notifications}
      onMarkNotificationRead={markNotificationRead}
      onMarkAllRead={markAllNotificationsRead}
      user={state.user}
      storeName={state.settings.storeName}
      slogan={state.settings.slogan}
      onOpenChangePassword={() => setChangePwOpen(true)}
      onLogout={handleLogout}
    >
      {renderPage()}
      <InvoicePrintModal
        open={Boolean(sharedPrintOrder)}
        order={sharedPrintOrder}
        settings={state.settings}
        onClose={() => setSharedPrintOrder(null)}
        onUpdateSettings={updateSettings}
      />
      <ChangePasswordModal
        open={changePwOpen}
        account={currentAccount}
        isAdminReset={false}
        onClose={() => setChangePwOpen(false)}
        onSuccess={updateAccountPassword}
      />
    </AppShell>
  );
}
