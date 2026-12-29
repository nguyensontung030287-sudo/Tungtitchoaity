import { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Search,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  InventoryItem,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
  StoreSettings,
  SupplierRecord,
} from '../../types';
import { formatFullDateTime, formatVND } from '../../utils/format';
import { exportPurchaseOrdersToCsv } from '../../utils/importsCsv';
import { PurchaseOrderDetailDrawer } from './PurchaseOrderDetailDrawer';
import { PurchaseOrderModal } from './PurchaseOrderModal';
import { PurchaseOrderPrintModal } from './PurchaseOrderPrintModal';
import { SupplierModal } from './SupplierModal';
import { SuppliersTab } from './SuppliersTab';

interface ImportsPageProps {
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  inventory: InventoryItem[];
  settings: StoreSettings;
  showSampleData: boolean;
  defaultImporterName: string;
  onUpsertSupplier: (supplier: SupplierRecord) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onUpsertPurchaseOrder: (po: PurchaseOrderRecord) => void;
  onConfirmPurchaseOrder: (poId: string) => void;
  onCancelPurchaseOrder: (poId: string, reason: string) => void;
}

type ActiveTab = 'orders' | 'suppliers';

const STATUS_BADGE: Record<
  PurchaseOrderStatus,
  { label: string; className: string }
> = {
  draft: {
    label: 'Chờ xác nhận',
    className:
      'text-amber-800 bg-amber-50 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/50 dark:border-amber-800/60',
  },
  confirmed: {
    label: 'Đã nhập kho',
    className:
      'text-[#3D4F2E] bg-[#EEF2E8] border border-[#CAD5BC] dark:text-[#C9D8B8] dark:bg-[#2B3422] dark:border-[#49573A]',
  },
  cancelled: {
    label: 'Đã hủy',
    className:
      'text-red-800 bg-red-50 border border-red-200 dark:text-red-200 dark:bg-red-950/50 dark:border-red-900/60',
  },
};

export function ImportsPage({
  suppliers,
  purchaseOrders,
  inventory,
  settings,
  showSampleData,
  defaultImporterName,
  onUpsertSupplier,
  onDeleteSupplier,
  onUpsertPurchaseOrder,
  onConfirmPurchaseOrder,
  onCancelPurchaseOrder,
}: ImportsPageProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PurchaseOrderStatus>(
    'all'
  );
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal & Drawer states
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [editingPo, setEditingPo] = useState<PurchaseOrderRecord | null>(null);
  const [preselectedSupplierId, setPreselectedSupplierId] = useState<
    string | null
  >(null);
  const [selectedPoId, setSelectedPoId] = useState<string | null>(null);
  const [printingPo, setPrintingPo] = useState<PurchaseOrderRecord | null>(
    null
  );

  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierRecord | null>(
    null
  );

  const visibleOrders = useMemo(() => {
    const base = showSampleData
      ? purchaseOrders
      : purchaseOrders.filter((po) => po.source === 'live');
    return [...base].sort(
      (a, b) =>
        new Date(b.importDate).getTime() - new Date(a.importDate).getTime()
    );
  }, [purchaseOrders, showSampleData]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return visibleOrders.filter((po) => {
      if (statusFilter !== 'all' && po.status !== statusFilter) return false;
      if (supplierFilter !== 'all' && po.supplierId !== supplierFilter) {
        return false;
      }
      const poTime = new Date(po.importDate).getTime();
      if (fromTime !== null && poTime < fromTime) return false;
      if (toTime !== null && poTime > toTime) return false;
      if (q) {
        const hitCode = po.code.toLowerCase().includes(q);
        const hitSup = po.supplierName.toLowerCase().includes(q);
        const hitImp = po.importerName.toLowerCase().includes(q);
        const hitItem = po.items.some(
          (it) =>
            it.ingredientName.toLowerCase().includes(q) ||
            it.sku.toLowerCase().includes(q)
        );
        if (!hitCode && !hitSup && !hitImp && !hitItem) return false;
      }
      return true;
    });
  }, [visibleOrders, search, statusFilter, supplierFilter, dateFrom, dateTo]);

  const kpis = useMemo(() => {
    const totalCount = visibleOrders.length;
    const draftCount = visibleOrders.filter((p) => p.status === 'draft').length;
    const confirmedCount = visibleOrders.filter(
      (p) => p.status === 'confirmed'
    ).length;
    const confirmedValue = visibleOrders
      .filter((p) => p.status === 'confirmed')
      .reduce((sum, p) => sum + p.totalAmount, 0);
    return { totalCount, draftCount, confirmedCount, confirmedValue };
  }, [visibleOrders]);

  const selectedPo = useMemo(
    () => purchaseOrders.find((p) => p.id === selectedPoId) ?? null,
    [purchaseOrders, selectedPoId]
  );

  const printingSupplier = useMemo(
    () =>
      printingPo
        ? suppliers.find((s) => s.id === printingPo.supplierId) ?? null
        : null,
    [suppliers, printingPo]
  );

  const openCreatePo = (supplierId: string | null = null) => {
    setEditingPo(null);
    setPreselectedSupplierId(supplierId);
    setPoModalOpen(true);
  };

  const openEditPo = (po: PurchaseOrderRecord) => {
    if (po.status !== 'draft') return;
    setSelectedPoId(null);
    setEditingPo(po);
    setPreselectedSupplierId(null);
    setPoModalOpen(true);
  };

  const handleExportCsv = () => {
    exportPurchaseOrdersToCsv(filteredOrders);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setSupplierFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    supplierFilter !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2E201C] dark:text-[#F5F0E8]">
            Nhập hàng & Nhà cung cấp
          </h1>
          <p className="text-sm text-[#7D6B62] dark:text-[#B9AAA1] mt-1">
            Quản lý phiếu nhập kho, đối chiếu lịch sử và tự động đồng bộ tồn kho nguyên liệu
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === 'orders' && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredOrders.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#261B18] text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#332520] disabled:opacity-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              Xuất CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => openCreatePo(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tạo phiếu nhập
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Tổng phiếu nhập
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
              {kpis.totalCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
            <FileSpreadsheet className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Chờ xác nhận
            </p>
            <p className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300 mt-1">
              {kpis.draftCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Clock className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Đã nhập kho
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#4E613B] dark:text-[#B6C8A3] mt-1">
              {kpis.confirmedCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#EEF2E8] dark:bg-[#2B3422] text-[#4E613B] dark:text-[#B6C8A3] flex items-center justify-center">
            <CheckCircle2 className="w-4.5 h-4.5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1]">
              Tổng giá trị nhập
            </p>
            <p className="text-2xl font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] mt-1">
              {formatVND(kpis.confirmedValue)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#A87952] flex items-center justify-center">
            <Wallet className="w-4.5 h-4.5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE8DC] dark:bg-[#1E1512] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'orders'
              ? 'bg-white dark:bg-[#2E211D] text-[#2E201C] dark:text-[#F5F0E8] shadow-xs'
              : 'text-[#6F5D54] dark:text-[#B9AAA1] hover:text-[#2E201C] dark:hover:text-[#F5F0E8]'
          }`}
        >
          <Truck className="w-4 h-4" />
          Phiếu nhập hàng ({visibleOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('suppliers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'suppliers'
              ? 'bg-white dark:bg-[#2E211D] text-[#2E201C] dark:text-[#F5F0E8] shadow-xs'
              : 'text-[#6F5D54] dark:text-[#B9AAA1] hover:text-[#2E201C] dark:hover:text-[#F5F0E8]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Nhà cung cấp ({suppliers.length})
        </button>
      </div>

      {activeTab === 'suppliers' ? (
        <SuppliersTab
          suppliers={suppliers}
          purchaseOrders={visibleOrders}
          onAddSupplier={() => {
            setEditingSupplier(null);
            setSupplierModalOpen(true);
          }}
          onEditSupplier={(sup) => {
            setEditingSupplier(sup);
            setSupplierModalOpen(true);
          }}
          onDeleteSupplier={onDeleteSupplier}
          onCreatePurchaseOrderForSupplier={(supId) => {
            setActiveTab('orders');
            openCreatePo(supId);
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Filters */}
          <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Tìm kiếm
              </span>
              <div className="relative">
                <Search className="w-4 h-4 text-[#8B786E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Mã phiếu, NCC, nguyên liệu, người nhập..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                />
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Trạng thái
              </span>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | PurchaseOrderStatus)
                }
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="draft">Chờ xác nhận</option>
                <option value="confirmed">Đã nhập kho</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Nhà cung cấp
              </span>
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              >
                <option value="all">Tất cả NCC</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Từ ngày
              </span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-[#7D6B62] dark:text-[#B9AAA1]">
                Đến ngày
              </span>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                />
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-2.5 py-2 rounded-lg text-xs font-semibold text-[#7D6B62] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:bg-[#332520] shrink-0"
                    title="Xóa bộ lọc"
                  >
                    Đặt lại
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Purchase Orders Table */}
          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-12 text-center space-y-2.5">
              <Truck className="w-8 h-8 mx-auto text-[#B9A79B] dark:text-[#6E5B52]" />
              <p className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                Chưa có phiếu nhập phù hợp
              </p>
              <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                {hasFilters
                  ? 'Hãy thử thay đổi bộ lọc hoặc bấm Đặt lại.'
                  : 'Bấm "Tạo phiếu nhập" để lập phiếu nhập nguyên liệu mới từ nhà cung cấp.'}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[920px]">
                  <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
                    <tr>
                      <th className="py-3 px-4 text-left">Mã phiếu</th>
                      <th className="py-3 px-4 text-left">Ngày nhập</th>
                      <th className="py-3 px-4 text-left">Nhà cung cấp</th>
                      <th className="py-3 px-4 text-left">Nguyên liệu</th>
                      <th className="py-3 px-4 text-left">Người nhập</th>
                      <th className="py-3 px-4 text-right">Tổng tiền</th>
                      <th className="py-3 px-4 text-center">Trạng thái</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
                    {filteredOrders.map((po) => {
                      const badge = STATUS_BADGE[po.status];
                      const previewNames = po.items
                        .slice(0, 2)
                        .map((i) => i.ingredientName)
                        .join(', ');
                      const extraCount = Math.max(0, po.items.length - 2);

                      return (
                        <tr
                          key={po.id}
                          className="hover:bg-[#FAF7F2]/70 dark:hover:bg-[#2E211D]/50 transition-colors cursor-pointer"
                          onClick={() => setSelectedPoId(po.id)}
                        >
                          <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#3B2924] dark:text-[#F5F0E8]">
                            {po.code}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3] tabular-nums whitespace-nowrap">
                            {formatFullDateTime(po.importDate)}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#2E201C] dark:text-[#F5F0E8]">
                            {po.supplierName}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3] max-w-[230px]">
                            <p className="truncate">
                              {previewNames}
                              {extraCount > 0 ? ` +${extraCount} món khác` : ''}
                            </p>
                            <p className="text-[11px] text-[#8B786E] dark:text-[#A99A90] tabular-nums">
                              {po.items.length} mặt hàng
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3]">
                            {po.importerName}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold tabular-nums text-[#2E201C] dark:text-[#F5F0E8] whitespace-nowrap">
                            {formatVND(po.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td
                            className="py-3.5 px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedPoId(po.id)}
                                className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
                                title="Xem chi tiết"
                                aria-label={`Xem ${po.code}`}
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {po.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => openEditPo(po)}
                                  className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
                                  title="Sửa phiếu"
                                  aria-label={`Sửa ${po.code}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setPrintingPo(po)}
                                className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
                                title="In phiếu nhập"
                                aria-label={`In ${po.code}`}
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals & Drawers */}
      <PurchaseOrderModal
        open={poModalOpen}
        purchaseOrder={editingPo}
        preselectedSupplierId={preselectedSupplierId}
        suppliers={suppliers}
        inventory={inventory}
        existingOrders={purchaseOrders}
        defaultImporterName={defaultImporterName}
        onClose={() => {
          setPoModalOpen(false);
          setEditingPo(null);
          setPreselectedSupplierId(null);
        }}
        onSave={onUpsertPurchaseOrder}
      />

      <PurchaseOrderDetailDrawer
        purchaseOrder={selectedPo}
        onClose={() => setSelectedPoId(null)}
        onEdit={openEditPo}
        onConfirm={onConfirmPurchaseOrder}
        onCancel={onCancelPurchaseOrder}
        onPrint={(po) => setPrintingPo(po)}
      />

      <PurchaseOrderPrintModal
        open={Boolean(printingPo)}
        purchaseOrder={printingPo}
        supplier={printingSupplier}
        settings={settings}
        onClose={() => setPrintingPo(null)}
      />

      <SupplierModal
        open={supplierModalOpen}
        supplier={editingSupplier}
        existingSuppliers={suppliers}
        onClose={() => {
          setSupplierModalOpen(false);
          setEditingSupplier(null);
        }}
        onSave={onUpsertSupplier}
      />
    </div>
  );
}
