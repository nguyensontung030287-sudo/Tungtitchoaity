import { FormEvent, useEffect, useMemo, useState } from 'react';
import { PackagePlus, Plus, Trash2, X } from 'lucide-react';
import {
  InventoryItem,
  PurchaseOrderItem,
  PurchaseOrderRecord,
  SupplierRecord,
} from '../../types';
import { formatVND } from '../../utils/format';

interface PurchaseOrderModalProps {
  open: boolean;
  purchaseOrder: PurchaseOrderRecord | null;
  preselectedSupplierId?: string | null;
  suppliers: SupplierRecord[];
  inventory: InventoryItem[];
  existingOrders: PurchaseOrderRecord[];
  defaultImporterName: string;
  onClose: () => void;
  onSave: (po: PurchaseOrderRecord) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function generatePurchaseOrderCode(existing: PurchaseOrderRecord[]): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `PN-${dd}${mm}-`;
  const maxSeq = existing.reduce((max, po) => {
    if (!po.code.startsWith(prefix)) return max;
    const seq = Number(po.code.slice(prefix.length));
    return Number.isFinite(seq) && seq > max ? seq : max;
  }, 0);
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function createEmptyLineItem(inventory: InventoryItem[]): PurchaseOrderItem {
  const first = inventory[0];
  if (!first) {
    return {
      ingredientId: '',
      sku: '',
      ingredientName: '',
      unit: '',
      quantity: 1,
      unitCost: 0,
      lineTotal: 0,
    };
  }
  return {
    ingredientId: first.id,
    sku: first.sku,
    ingredientName: first.name,
    unit: first.unit,
    quantity: 1,
    unitCost: first.unitCost,
    lineTotal: first.unitCost,
  };
}

export function PurchaseOrderModal({
  open,
  purchaseOrder,
  preselectedSupplierId,
  suppliers,
  inventory,
  existingOrders,
  defaultImporterName,
  onClose,
  onSave,
}: PurchaseOrderModalProps) {
  const [code, setCode] = useState('');
  const [importDateLocal, setImportDateLocal] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [importerName, setImporterName] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  const [error, setError] = useState('');

  const sortedInventory = useMemo(
    () => [...inventory].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [inventory]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    if (purchaseOrder) {
      setCode(purchaseOrder.code);
      setImportDateLocal(toDatetimeLocalValue(purchaseOrder.importDate));
      setSupplierId(purchaseOrder.supplierId);
      setImporterName(purchaseOrder.importerName);
      setNote(purchaseOrder.note ?? '');
      setItems(purchaseOrder.items.map((it) => ({ ...it })));
    } else {
      setCode(generatePurchaseOrderCode(existingOrders));
      setImportDateLocal(toDatetimeLocalValue(new Date().toISOString()));
      const initialSupplier =
        (preselectedSupplierId &&
          suppliers.find((s) => s.id === preselectedSupplierId)?.id) ||
        suppliers[0]?.id ||
        '';
      setSupplierId(initialSupplier);
      setImporterName(defaultImporterName);
      setNote('');
      setItems(
        sortedInventory.length > 0
          ? [createEmptyLineItem(sortedInventory)]
          : []
      );
    }
  }, [
    open,
    purchaseOrder,
    preselectedSupplierId,
    suppliers,
    sortedInventory,
    existingOrders,
    defaultImporterName,
  ]);

  if (!open) return null;

  const isEditing = Boolean(purchaseOrder);
  const totalAmount = items.reduce(
    (sum, it) => sum + Math.round(it.quantity * it.unitCost),
    0
  );

  const handleIngredientChange = (index: number, ingredientId: string) => {
    const ing = sortedInventory.find((i) => i.id === ingredientId);
    if (!ing) return;
    setItems((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              ingredientId: ing.id,
              sku: ing.sku,
              ingredientName: ing.name,
              unit: ing.unit,
              unitCost: ing.unitCost,
              lineTotal: Math.round(row.quantity * ing.unitCost),
            }
          : row
      )
    );
  };

  const handleLineNumberChange = (
    index: number,
    field: 'quantity' | 'unitCost',
    rawValue: string
  ) => {
    const num = Math.max(0, Number(rawValue) || 0);
    setItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const nextQty = field === 'quantity' ? num : row.quantity;
        const nextCost = field === 'unitCost' ? num : row.unitCost;
        return {
          ...row,
          quantity: nextQty,
          unitCost: nextCost,
          lineTotal: Math.round(nextQty * nextCost),
        };
      })
    );
  };

  const handleAddRow = () => {
    if (sortedInventory.length === 0) return;
    const usedIds = new Set(items.map((it) => it.ingredientId));
    const unused =
      sortedInventory.find((inv) => !usedIds.has(inv.id)) ?? sortedInventory[0];
    setItems((prev) => [
      ...prev,
      {
        ingredientId: unused.id,
        sku: unused.sku,
        ingredientName: unused.name,
        unit: unused.unit,
        quantity: 1,
        unitCost: unused.unitCost,
        lineTotal: unused.unitCost,
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setError('Vui lòng nhập mã phiếu nhập.');
      return;
    }
    const supplier = suppliers.find((s) => s.id === supplierId);
    if (!supplier) {
      setError('Vui lòng chọn nhà cung cấp.');
      return;
    }
    if (items.length === 0) {
      setError('Vui lòng thêm ít nhất một nguyên liệu vào phiếu nhập.');
      return;
    }
    const invalidRow = items.find(
      (it) => !it.ingredientId || it.quantity <= 0 || it.unitCost < 0
    );
    if (invalidRow) {
      setError('Mỗi dòng nguyên liệu phải chọn mặt hàng và có số lượng > 0.');
      return;
    }

    const importDateIso = importDateLocal
      ? new Date(importDateLocal).toISOString()
      : new Date().toISOString();

    const finalItems: PurchaseOrderItem[] = items.map((it) => ({
      ...it,
      lineTotal: Math.round(it.quantity * it.unitCost),
    }));
    const finalTotal = finalItems.reduce((sum, it) => sum + it.lineTotal, 0);

    onSave({
      id:
        purchaseOrder?.id ??
        `po-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      importDate: importDateIso,
      supplierId: supplier.id,
      supplierName: supplier.name,
      items: finalItems,
      totalAmount: finalTotal,
      importerName: importerName.trim() || defaultImporterName,
      note: note.trim() || undefined,
      status: 'draft',
      stockApplied: false,
      history: purchaseOrder?.history ?? [],
      source: purchaseOrder?.source ?? 'live',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="po-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFE8DC] dark:border-[#3A2B25] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F0E8] dark:bg-[#332520] text-[#3B2924] dark:text-[#E8DACB] flex items-center justify-center">
              <PackagePlus className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="po-modal-title"
                className="text-base font-semibold text-[#2E201C] dark:text-[#F5F0E8]"
              >
                {isEditing ? `Sửa phiếu nhập ${purchaseOrder?.code}` : 'Tạo phiếu nhập hàng'}
              </h2>
              <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                Phiếu được lưu ở trạng thái chờ xác nhận · Tồn kho chỉ cộng khi xác nhận nhập kho
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="p-5 space-y-5 overflow-y-auto flex-1">
            {error && (
              <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Mã phiếu nhập <span className="text-red-600">*</span>
                </span>
                <input
                  type="text"
                  value={code}
                  disabled={isEditing}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] disabled:bg-[#F5F0E8] dark:disabled:bg-[#2F221D] text-sm font-mono text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Ngày nhập <span className="text-red-600">*</span>
                </span>
                <input
                  type="datetime-local"
                  value={importDateLocal}
                  onChange={(e) => setImportDateLocal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Nhà cung cấp <span className="text-red-600">*</span>
                </span>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                >
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.code} · {sup.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Người nhập
                </span>
                <input
                  type="text"
                  value={importerName}
                  onChange={(e) => setImporterName(e.target.value)}
                  placeholder="Tên nhân viên"
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                />
              </label>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                  Danh sách nguyên liệu ({items.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddRow}
                  disabled={sortedInventory.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F5F0E8] text-[#3B2924] hover:bg-[#EAE1D3] dark:bg-[#332520] dark:text-[#F5F0E8] dark:hover:bg-[#3F2E28] transition-colors disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm nguyên liệu
                </button>
              </div>

              {sortedInventory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D6C9B8] dark:border-[#4B3932] p-6 text-center text-sm text-[#7D6B62] dark:text-[#B9AAA1]">
                  Chưa có nguyên liệu nào trong kho. Vui lòng thêm nguyên liệu ở mục Kho nguyên liệu trước.
                </div>
              ) : (
                <div className="rounded-xl border border-[#E6DDD0] dark:border-[#42322C] overflow-x-auto">
                  <table className="w-full text-sm min-w-[680px]">
                    <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
                      <tr>
                        <th className="py-2.5 px-3 text-left">Nguyên liệu</th>
                        <th className="py-2.5 px-3 text-center w-20">ĐVT</th>
                        <th className="py-2.5 px-3 text-right w-32">Số lượng</th>
                        <th className="py-2.5 px-3 text-right w-36">Đơn giá (₫)</th>
                        <th className="py-2.5 px-3 text-right w-36">Thành tiền</th>
                        <th className="py-2.5 px-2 w-10" aria-label="Xóa" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
                      {items.map((row, idx) => {
                        const rowTotal = Math.round(row.quantity * row.unitCost);
                        return (
                          <tr key={`${row.ingredientId}-${idx}`} className="bg-white dark:bg-[#261B18]">
                            <td className="py-2 px-3">
                              <select
                                value={row.ingredientId}
                                onChange={(e) =>
                                  handleIngredientChange(idx, e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                              >
                                {sortedInventory.map((inv) => (
                                  <option key={inv.id} value={inv.id}>
                                    {inv.sku} — {inv.name} (tồn: {inv.stockQty} {inv.unit})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-3 text-center text-xs font-medium text-[#6F5D54] dark:text-[#C9B9AF]">
                              {row.unit}
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min="0.1"
                                step="any"
                                value={row.quantity}
                                onChange={(e) =>
                                  handleLineNumberChange(idx, 'quantity', e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-right tabular-nums text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min="0"
                                step="100"
                                value={row.unitCost}
                                onChange={(e) =>
                                  handleLineNumberChange(idx, 'unitCost', e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-right tabular-nums text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
                              />
                            </td>
                            <td className="py-2 px-3 text-right font-semibold tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                              {formatVND(rowTotal)}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(idx)}
                                disabled={items.length <= 1}
                                className="p-1.5 rounded-lg text-[#9B8A80] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 transition-colors"
                                title="Xóa dòng"
                                aria-label="Xóa dòng"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Ghi chú phiếu nhập
                </span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Số hóa đơn nhà cung cấp, hạn sử dụng, ghi chú giao nhận..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm text-[#2E201C] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952] resize-none"
                />
              </label>

              <div className="rounded-xl bg-[#FAF7F2] dark:bg-[#2E211D] border border-[#E6DDD0] dark:border-[#42322C] px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-medium text-[#6F5D54] dark:text-[#C9B9AF]">
                  Tổng tiền phiếu
                </span>
                <span className="text-lg font-bold tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                  {formatVND(totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#EFE8DC] dark:border-[#3A2B25] bg-[#FAF7F2]/60 dark:bg-[#221815] shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#EAE1D3] dark:hover:bg-[#332520] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors"
            >
              {isEditing ? 'Lưu phiếu nháp' : 'Tạo phiếu chờ xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
