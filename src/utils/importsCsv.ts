import { PurchaseOrderRecord, PurchaseOrderStatus } from '../types';
import { formatFullDateTime } from './format';

const PO_STATUS_LABEL: Record<PurchaseOrderStatus, string> = {
  draft: 'Chờ xác nhận',
  confirmed: 'Đã nhập kho',
  cancelled: 'Đã hủy',
};

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPurchaseOrdersToCsv(
  records: PurchaseOrderRecord[],
  filenamePrefix = 'drip-coffee-phieu-nhap'
): void {
  const headers = [
    'Mã phiếu nhập',
    'Ngày nhập',
    'Nhà cung cấp',
    'Số mặt hàng',
    'Chi tiết nguyên liệu',
    'Tổng tiền (VNĐ)',
    'Người nhập',
    'Trạng thái',
    'Ngày xác nhận',
    'Ghi chú / Lý do hủy',
  ];

  const rows = records.map((po) => {
    const details = po.items
      .map(
        (it) =>
          `${it.sku} ${it.ingredientName}: ${it.quantity} ${it.unit} x ${it.unitCost}`
      )
      .join('; ');
    const noteText = po.cancelReason
      ? `Lý do hủy: ${po.cancelReason}`
      : po.note ?? '';

    return [
      po.code,
      formatFullDateTime(po.importDate),
      po.supplierName,
      po.items.length,
      details,
      po.totalAmount,
      po.importerName,
      PO_STATUS_LABEL[po.status],
      po.confirmedAt ? formatFullDateTime(po.confirmedAt) : '',
      noteText,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
