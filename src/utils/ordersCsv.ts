import { OrderRecord, OrderStatus } from '../types';
import { formatFullDateTime } from './format';

const STATUS_LABEL_MAP: Record<OrderStatus, string> = {
  completed: 'Hoàn tất',
  preparing: 'Đang phục vụ',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
};

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportOrdersToCsv(orders: OrderRecord[], filenamePrefix = 'drip-coffee-don-hang'): void {
  const headers = [
    'Mã đơn',
    'Ngày giờ',
    'Nhân viên',
    'Khách hàng',
    'Bàn / Hình thức',
    'Số lượng món',
    'Chi tiết món',
    'Tạm tính (VNĐ)',
    'Giảm giá (VNĐ)',
    'Tổng tiền (VNĐ)',
    'Phương thức thanh toán',
    'Khách đưa (VNĐ)',
    'Tiền thừa (VNĐ)',
    'Trạng thái',
    'Nguồn dữ liệu',
    'Lý do hủy / hoàn tiền',
  ];

  const rows = orders.map((order) => {
    const qty = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const itemsText = order.items
      .map((item) => {
        const sz = item.sizeLabel ? ` (${item.sizeLabel})` : '';
        return `${item.quantity}x ${item.productName}${sz}`;
      })
      .join('; ');
    const subtotal =
      order.subtotalAmount ??
      order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const discount = order.discountAmount ?? 0;
    const cash = order.cashReceived ?? order.totalAmount;
    const change = order.changeAmount ?? 0;
    const reason = order.refundReason ?? order.cancelReason ?? '';

    return [
      order.code,
      formatFullDateTime(order.createdAt),
      order.staffName ?? 'Không rõ',
      order.customerName,
      order.tableLabel,
      qty,
      itemsText,
      subtotal,
      discount,
      order.totalAmount,
      order.paymentMethod,
      cash,
      change,
      STATUS_LABEL_MAP[order.status],
      order.source === 'live' ? 'Giao dịch thật' : 'Dữ liệu mẫu',
      reason,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // Prepend UTF-8 BOM for proper Vietnamese diacritics in Excel
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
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
