import React, { useMemo, useState } from 'react';
import { Check, Plus, Users, X } from 'lucide-react';
import {
  CartItem,
  InventoryItem,
  MenuCategory,
  MenuPageId,
  MenuProduct,
  MenuTopping,
  OrderItem,
  OrderRecord,
  ProductRecipe,
  TableRecord,
  TableStatus,
} from '../../types';
import { formatRelativeTime, formatVND } from '../../utils/format';
import { generateInvoiceCode } from '../../utils/posRecipes';
import { PosCheckoutModal } from '../pos/PosCheckoutModal';
import { TABLE_STATUS_META, TableDetailDrawer } from './TableDetailDrawer';
import { TableOrderAddModal } from './TableOrderAddModal';

interface TablesPageProps {
  tables: TableRecord[];
  orders: OrderRecord[];
  categories: MenuCategory[];
  products: MenuProduct[];
  toppings: MenuTopping[];
  inventory: InventoryItem[];
  productRecipes: ProductRecipe[];
  onAddTable: (payload: {
    name: string;
    area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
    capacity: number;
  }) => void;
  onUpdateTableInfo: (
    tableId: string,
    patch: {
      name: string;
      area: 'Tầng trệt' | 'Ban công' | 'Sân vườn';
      capacity: number;
    }
  ) => void;
  onDeleteTable: (tableId: string) => void;
  onSetTableStatus: (tableId: string, status: TableStatus) => void;
  onAddItemToTableOrder: (
    tableId: string,
    item: OrderItem,
    newOrderCode: string
  ) => void;
  onRemoveItemFromTableOrder: (tableId: string, itemIndex: number) => void;
  onTransferTable: (sourceId: string, targetId: string) => void;
  onMergeTables: (primaryId: string, secondaryId: string) => void;
  onCompleteOrder: (order: OrderRecord) => void;
  onCloseTable: (tableId: string) => void;
  onPrintOrder?: (order: OrderRecord) => void;
  onOpenTableInPos: (tableId: string) => void;
  onNavigate: (page: MenuPageId) => void;
}

type StatusFilter = 'all' | TableStatus;
type AreaFilter = 'all' | 'Tầng trệt' | 'Ban công' | 'Sân vườn';

export function TablesPage({
  tables,
  orders,
  categories,
  products,
  toppings,
  inventory,
  productRecipes,
  onAddTable,
  onUpdateTableInfo,
  onDeleteTable,
  onSetTableStatus,
  onAddItemToTableOrder,
  onRemoveItemFromTableOrder,
  onTransferTable,
  onMergeTables,
  onCompleteOrder,
  onCloseTable,
  onPrintOrder,
  onOpenTableInPos,
  onNavigate,
}: TablesPageProps) {
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState<'Tầng trệt' | 'Ban công' | 'Sân vườn'>(
    'Tầng trệt'
  );
  const [newCapacity, setNewCapacity] = useState(4);

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutSnapshot, setCheckoutSnapshot] = useState<{
    invoiceCode: string;
    cart: CartItem[];
    table: TableRecord;
    customerName: string;
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // Find active preparing order linked to each table
  const getOpenOrderForTable = (table: TableRecord): OrderRecord | null => {
    return (
      orders.find(
        (o) =>
          o.status === 'preparing' &&
          (o.tableId === table.id ||
            (table.activeOrderCode && o.code === table.activeOrderCode))
      ) ?? null
    );
  };

  const counts = useMemo(() => {
    return {
      all: tables.length,
      available: tables.filter((t) => t.status === 'available').length,
      occupied: tables.filter((t) => t.status === 'occupied').length,
      reserved: tables.filter((t) => t.status === 'reserved').length,
      awaiting_payment: tables.filter((t) => t.status === 'awaiting_payment')
        .length,
    };
  }, [tables]);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      if (areaFilter !== 'all' && t.area !== areaFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tables, areaFilter, statusFilter]);

  const selectedTable =
    selectedTableId ? tables.find((t) => t.id === selectedTableId) ?? null : null;
  const selectedOrder = selectedTable
    ? getOpenOrderForTable(selectedTable)
    : null;

  const checkoutCartItems = useMemo<CartItem[]>(() => {
    if (!selectedOrder) return [];
    return selectedOrder.items.map((item, idx) => {
      const toppingSum = (item.toppings ?? []).reduce((s, t) => s + t.price, 0);
      return {
        cartKey: `tbl-item-${idx}`,
        productId: item.productId ?? `ord-item-${idx}`,
        productName: item.productName,
        categoryName: item.category ?? 'Khác',
        hasSizes: Boolean(item.sizeLabel),
        sizeLabel: item.sizeLabel,
        basePrice: Math.max(0, item.unitPrice - toppingSum),
        toppings: (item.toppings ?? []).map((t, ti) => ({
          id: `t-${idx}-${ti}`,
          name: t.name,
          price: t.price,
        })),
        note: item.note ?? '',
        quantity: item.quantity,
      };
    });
  }, [selectedOrder]);

  const handleCreateTable = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim() || `Bàn ${String(tables.length + 1).padStart(2, '0')}`;
    onAddTable({
      name: trimmed,
      area: newArea,
      capacity: Math.max(1, newCapacity),
    });
    setNewName('');
    setNewCapacity(4);
    setAddModalOpen(false);
    flashNotice(`Đã thêm ${trimmed}.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
            Quản lý bàn
          </h2>
          <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1 tabular-nums">
            Sơ đồ trực quan {tables.length} bàn · Liên kết trực tiếp với POS và đơn hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewName(`Bàn ${String(tables.length + 1).padStart(2, '0')}`);
            setAddModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm bàn</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 border border-[#7B8B68]/30 px-4 py-2.5 text-[13px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 4 Status Overview Filter Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(
          ['available', 'occupied', 'reserved', 'awaiting_payment'] as const
        ).map((status) => {
          const meta = TABLE_STATUS_META[status];
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === status ? 'all' : status))
              }
              className={`rounded-2xl bg-white dark:bg-[#221B18] border p-4 text-left transition-all cursor-pointer ${
                active ? meta.cardBorder + ' ring-1 ring-current/15' : 'border-[#E4DBD0] dark:border-[#362B26] hover:border-[#A87952]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-medium ${meta.textColor}`}>
                  {meta.label}
                </span>
                <span
                  className={`w-2.5 h-2.5 rounded-sm ${meta.swatchColor}`}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                {counts[status]}
              </div>
            </button>
          );
        })}
      </section>

      {/* Filter Bar: Area & Status Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#EDE6DA] dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-x-auto"
          role="group"
          aria-label="Lọc theo khu vực"
        >
          {(['all', 'Tầng trệt', 'Ban công', 'Sân vườn'] as const).map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setAreaFilter(area)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                areaFilter === area
                  ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                  : 'text-[#68554D] dark:text-[#B9ACA1]'
              }`}
            >
              {area === 'all' ? `Tất cả khu vực (${tables.length})` : area}
            </button>
          ))}
        </div>

        {statusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline cursor-pointer"
          >
            Hiển thị tất cả trạng thái
          </button>
        )}
      </div>

      {/* Visual Table Grid */}
      {filteredTables.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-12 text-center text-sm text-[#68554D] dark:text-[#B9ACA1]">
          Không có bàn nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {filteredTables.map((table) => {
            const meta = TABLE_STATUS_META[table.status];
            const openOrder = getOpenOrderForTable(table);
            const itemCount =
              openOrder?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

            return (
              <button
                key={table.id}
                type="button"
                onClick={() => setSelectedTableId(table.id)}
                className={`rounded-2xl border p-4 text-left flex flex-col justify-between gap-3 min-h-[148px] transition-all cursor-pointer hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] ${meta.accentBg} ${meta.cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-[#3B2924] dark:text-[#F5F0E8] truncate">
                      {table.name}
                    </div>
                    <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5 flex items-center gap-1">
                      <span>{table.area}</span>
                      <span aria-hidden="true">·</span>
                      <Users className="w-3 h-3" />
                      <span className="tabular-nums">{table.capacity}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className={`text-xs font-semibold ${meta.textColor}`}>
                    {meta.label}
                  </div>

                  {openOrder ? (
                    <div className="text-[12px] font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                      <div className="font-semibold">
                        {formatVND(openOrder.totalAmount)}
                      </div>
                      <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                        {itemCount} món ·{' '}
                        {table.occupiedSince
                          ? formatRelativeTime(table.occupiedSince)
                          : openOrder.code}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                      {table.status === 'reserved'
                        ? 'Khách đã đặt trước'
                        : 'Sẵn sàng phục vụ'}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Add Table Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-table-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between">
              <h2
                id="add-table-title"
                className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
              >
                Thêm bàn mới
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTable} className="p-5 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Tên bàn
                </span>
                <input
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                    Khu vực
                  </span>
                  <select
                    value={newArea}
                    onChange={(e) =>
                      setNewArea(
                        e.target.value as 'Tầng trệt' | 'Ban công' | 'Sân vườn'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs"
                  >
                    <option value="Tầng trệt">Tầng trệt</option>
                    <option value="Ban công">Ban công</option>
                    <option value="Sân vườn">Sân vườn</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                    Số ghế
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value) || 2)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold cursor-pointer"
                >
                  Thêm bàn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table Detail Drawer */}
      <TableDetailDrawer
        table={selectedTable}
        allTables={tables}
        activeOrder={selectedOrder}
        onClose={() => setSelectedTableId(null)}
        onRenameTable={(id, patch) => {
          onUpdateTableInfo(id, patch);
          flashNotice(`Đã cập nhật thông tin ${patch.name}.`);
        }}
        onDeleteTable={(id) => {
          onDeleteTable(id);
          flashNotice('Đã xóa bàn.');
        }}
        onSetStatus={(id, status) => {
          onSetTableStatus(id, status);
          flashNotice(`Đã chuyển sang "${TABLE_STATUS_META[status].label}".`);
        }}
        onOpenAddItem={() => setAddItemOpen(true)}
        onRemoveItem={(idx) => {
          if (!selectedTable) return;
          onRemoveItemFromTableOrder(selectedTable.id, idx);
          flashNotice('Đã xóa món khỏi đơn.');
        }}
        onOpenInPos={(tableId) => {
          setSelectedTableId(null);
          onOpenTableInPos(tableId);
        }}
        onTransferTable={(src, dst) => {
          onTransferTable(src, dst);
          setSelectedTableId(dst);
          flashNotice('Đã chuyển bàn thành công.');
        }}
        onMergeTables={(primary, secondary) => {
          onMergeTables(primary, secondary);
          flashNotice('Đã gộp bàn thành công.');
        }}
        onPayTable={() => {
          if (!selectedTable || !selectedOrder) return;
          setCheckoutSnapshot({
            invoiceCode: selectedOrder.code,
            cart: checkoutCartItems,
            table: selectedTable,
            customerName: selectedOrder.customerName ?? 'Khách lẻ',
            subtotal: selectedOrder.subtotalAmount ?? selectedOrder.totalAmount,
            discountAmount: selectedOrder.discountAmount ?? 0,
            totalAmount: selectedOrder.totalAmount,
          });
          setCheckoutOpen(true);
        }}
        onCloseTable={(id) => {
          onCloseTable(id);
          flashNotice('Đã đóng bàn và chuyển về trạng thái Trống.');
        }}
        onPrintOrder={onPrintOrder}
      />

      {/* Add Item to Table Modal */}
      <TableOrderAddModal
        open={addItemOpen && Boolean(selectedTable)}
        tableName={selectedTable?.name ?? ''}
        categories={categories}
        products={products}
        toppings={toppings}
        onClose={() => setAddItemOpen(false)}
        onAddItem={(item) => {
          if (!selectedTable) return;
          const existingCodes = new Set(orders.map((o) => o.code));
          onAddItemToTableOrder(
            selectedTable.id,
            item,
            generateInvoiceCode(existingCodes)
          );
          flashNotice(`Đã thêm ${item.quantity}x ${item.productName}.`);
        }}
      />

      {/* Table Checkout Modal (reuses PosCheckoutModal!) */}
      <PosCheckoutModal
        open={checkoutOpen && Boolean(checkoutSnapshot)}
        invoiceCode={checkoutSnapshot?.invoiceCode ?? ''}
        cart={checkoutSnapshot?.cart ?? []}
        orderType="dine-in"
        selectedTable={checkoutSnapshot?.table ?? null}
        customerName={checkoutSnapshot?.customerName ?? 'Khách lẻ'}
        subtotal={checkoutSnapshot?.subtotal ?? 0}
        discountAmount={checkoutSnapshot?.discountAmount ?? 0}
        totalAmount={checkoutSnapshot?.totalAmount ?? 0}
        inventory={inventory}
        productRecipes={productRecipes}
        onClose={() => {
          setCheckoutOpen(false);
          setCheckoutSnapshot(null);
        }}
        onFinalizeOrder={(order) => {
          onCompleteOrder(order);
          flashNotice(
            `Đã thanh toán ${order.tableLabel} · Bàn đã trở về trạng thái Trống.`
          );
        }}
        onPrintOrder={onPrintOrder}
        onGoToDashboard={() => {
          setCheckoutOpen(false);
          setCheckoutSnapshot(null);
          setSelectedTableId(null);
          onNavigate('dashboard');
        }}
      />
    </div>
  );
}
