import { useMemo, useState } from 'react';
import {
  Building2,
  MapPin,
  PackagePlus,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react';
import { PurchaseOrderRecord, SupplierRecord } from '../../types';
import { formatVND } from '../../utils/format';

interface SuppliersTabProps {
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  onAddSupplier: () => void;
  onEditSupplier: (supplier: SupplierRecord) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onCreatePurchaseOrderForSupplier: (supplierId: string) => void;
}

export function SuppliersTab({
  suppliers,
  purchaseOrders,
  onAddSupplier,
  onEditSupplier,
  onDeleteSupplier,
  onCreatePurchaseOrderForSupplier,
}: SuppliersTabProps) {
  const [search, setSearch] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const statsBySupplier = useMemo(() => {
    const map = new Map<string, { count: number; totalSpent: number }>();
    purchaseOrders.forEach((po) => {
      if (po.status === 'cancelled') return;
      const cur = map.get(po.supplierId) ?? { count: 0, totalSpent: 0 };
      cur.count += 1;
      if (po.status === 'confirmed') {
        cur.totalSpent += po.totalAmount;
      }
      map.set(po.supplierId, cur);
    });
    return map;
  }, [purchaseOrders]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8B786E] dark:text-[#A99A90] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã, tên NCC, số điện thoại, người liên hệ..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD4C4] dark:border-[#42322C] bg-white dark:bg-[#261B18] text-sm text-[#2E201C] dark:text-[#F5F0E8] placeholder:text-[#9B8A80] focus:outline-none focus:ring-2 focus:ring-[#A87952]/30 focus:border-[#A87952]"
          />
        </div>

        <button
          type="button"
          onClick={onAddSupplier}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm nhà cung cấp
        </button>
      </div>

      {filteredSuppliers.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-10 text-center space-y-2">
          <Building2 className="w-8 h-8 mx-auto text-[#B9A79B] dark:text-[#6E5B52]" />
          <p className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Không tìm thấy nhà cung cấp phù hợp
          </p>
          <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
            Thử đổi từ khóa tìm kiếm hoặc thêm nhà cung cấp mới.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead className="bg-[#FAF7F2] dark:bg-[#2E211D] text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF] border-b border-[#E6DDD0] dark:border-[#42322C]">
                <tr>
                  <th className="py-3 px-4 text-left w-24">Mã NCC</th>
                  <th className="py-3 px-4 text-left">Nhà cung cấp</th>
                  <th className="py-3 px-4 text-left">Liên hệ</th>
                  <th className="py-3 px-4 text-left">Địa chỉ</th>
                  <th className="py-3 px-4 text-right w-36">Tổng đã nhập</th>
                  <th className="py-3 px-4 text-right w-52">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC] dark:divide-[#3A2B25]">
                {filteredSuppliers.map((sup) => {
                  const stats = statsBySupplier.get(sup.id) ?? {
                    count: 0,
                    totalSpent: 0,
                  };
                  const isConfirmingDelete = pendingDeleteId === sup.id;

                  return (
                    <tr
                      key={sup.id}
                      className="hover:bg-[#FAF7F2]/70 dark:hover:bg-[#2E211D]/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#6F5D54] dark:text-[#C9B9AF]">
                        {sup.code}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                          {sup.name}
                        </p>
                        {sup.note && (
                          <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1] mt-0.5 line-clamp-1">
                            {sup.note}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 space-y-1 text-xs">
                        {sup.contactPerson && (
                          <div className="flex items-center gap-1.5 text-[#3B2924] dark:text-[#E8DACB]">
                            <UserRound className="w-3.5 h-3.5 text-[#8B786E] shrink-0" />
                            <span>{sup.contactPerson}</span>
                          </div>
                        )}
                        {sup.phone && (
                          <div className="flex items-center gap-1.5 text-[#6F5D54] dark:text-[#C9B9AF] tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-[#8B786E] shrink-0" />
                            <span>{sup.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5A4942] dark:text-[#D9CCC3] max-w-[240px]">
                        {sup.address ? (
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#8B786E] shrink-0 mt-0.5" />
                            <span>{sup.address}</span>
                          </div>
                        ) : (
                          <span className="text-[#A39186]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <p className="font-semibold tabular-nums text-[#2E201C] dark:text-[#F5F0E8]">
                          {formatVND(stats.totalSpent)}
                        </p>
                        <p className="text-[11px] text-[#7D6B62] dark:text-[#B9AAA1] tabular-nums">
                          {stats.count} phiếu
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5A4942] dark:text-[#D9CCC3] hover:bg-[#EFE8DC] dark:hover:bg-[#3A2B25]"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteSupplier(sup.id);
                                  setPendingDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                              >
                                Xóa
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onCreatePurchaseOrderForSupplier(sup.id)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F5F0E8] text-[#3B2924] hover:bg-[#EAE1D3] dark:bg-[#332520] dark:text-[#F5F0E8] dark:hover:bg-[#3F2E28] transition-colors"
                                title="Tạo phiếu nhập từ nhà cung cấp này"
                              >
                                <PackagePlus className="w-3.5 h-3.5" />
                                Nhập hàng
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditSupplier(sup)}
                                className="p-1.5 rounded-lg text-[#6F5D54] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
                                title="Chỉnh sửa"
                                aria-label={`Chỉnh sửa ${sup.name}`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(sup.id)}
                                className="p-1.5 rounded-lg text-[#8B786E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                                title="Xóa"
                                aria-label={`Xóa ${sup.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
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
  );
}
