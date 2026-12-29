import { ComprehensiveReport, ReportGranularity } from './reports';
import { formatFullDateTime } from './format';

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csvBody = rows
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csvBody}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFullReportCsv(
  report: ComprehensiveReport,
  granularity: ReportGranularity
) {
  const dateTag = new Date().toISOString().slice(0, 10);
  const periodRows =
    granularity === 'day'
      ? report.periodsByDay
      : granularity === 'week'
      ? report.periodsByWeek
      : granularity === 'month'
      ? report.periodsByMonth
      : report.periodsByYear;

  const rows: (string | number)[][] = [
    ['BÁO CÁO & THỐNG KÊ DRIP COFFEE'],
    ['Khoảng thời gian', report.range.label],
    ['Xuất lúc', formatFullDateTime(new Date().toISOString())],
    [],
    ['1. TỔNG QUAN CHỈ SỐ'],
    ['Chỉ tiêu', 'Giá trị'],
    ['Doanh thu hôm nay (VNĐ)', report.todayRevenue],
    ['Doanh thu kỳ báo cáo (VNĐ)', report.totalRevenue],
    ['Tổng giảm giá (VNĐ)', report.totalDiscount],
    ['Số đơn hàng hợp lệ', report.orderCount],
    ['Đơn hủy / hoàn tiền (loại trừ)', report.filteredExcludedOrders.length],
    ['Số lượng món bán ra', report.itemsSold],
    ['Giá trị đơn trung bình (VNĐ)', report.avgOrderValue],
    ['Chi phí vận hành (VNĐ)', report.profit.operatingExpenses],
    ['Giá vốn nguyên liệu xuất kho (VNĐ)', report.profit.inventoryCogs],
    ['Tổng chi phí ghi nhận (VNĐ)', report.profit.totalRecognizedCost],
    ['Lợi nhuận tạm tính (VNĐ)', report.profit.estimatedProfit],
    ['Biên lợi nhuận (%)', report.profit.marginPercent.toFixed(1)],
    ['Giá trị tồn kho hiện tại (VNĐ)', report.inventorySummary.totalValue],
    ['Giá trị nhập hàng đã xác nhận (VNĐ)', report.purchaseSummary.confirmedAmount],
    [],
    [`2. DOANH THU & CHI PHÍ THEO ${granularity.toUpperCase()}`],
    ['Kỳ', 'Số đơn', 'Số món', 'Doanh thu (VNĐ)', 'Chi phí VH (VNĐ)', 'Giá vốn kho (VNĐ)', 'Lợi nhuận (VNĐ)'],
    ...periodRows.map((p) => [
      p.label,
      p.orders,
      p.itemsSold,
      p.revenue,
      p.expenses,
      p.inventoryCogs,
      p.profit,
    ]),
    [],
    ['3. DOANH THU THEO DANH MỤC'],
    ['Danh mục', 'Số món bán', 'Doanh thu thuần (VNĐ)', 'Tỷ trọng (%)'],
    ...report.categories.map((c) => [
      c.category,
      c.quantity,
      c.netRevenue,
      c.sharePercent.toFixed(1),
    ]),
    [],
    ['4. TOP 10 MÓN BÁN CHẠY'],
    ['STT', 'Tên món', 'Danh mục', 'Số lượng', 'Doanh thu thuần (VNĐ)'],
    ...report.top10Products.map((p, idx) => [
      idx + 1,
      p.productName,
      p.category,
      p.quantity,
      p.netRevenue,
    ]),
    [],
    ['5. CHI PHÍ THEO DANH MỤC'],
    ['Danh mục', 'Số phiếu', 'Chi phí vận hành (VNĐ)', 'Loại trừ (đã tính COGS)', 'Tổng ghi nhận'],
    ...report.expenseCategories.map((e) => [
      e.category,
      e.count,
      e.operatingAmount,
      e.excludedCogsAmount,
      e.totalAmount,
    ]),
    [],
    ['6. HIỆU SUẤT NHÂN VIÊN'],
    ['Nhân viên', 'Chức vụ', 'Số đơn', 'Số món', 'Doanh thu (VNĐ)', 'Đơn TB (VNĐ)', 'Tỷ trọng (%)'],
    ...report.staffReport.map((s) => [
      s.staffName,
      s.role,
      s.ordersCount,
      s.itemsSold,
      s.revenue,
      s.avgOrderValue,
      s.sharePercent.toFixed(1),
    ]),
    [],
    ['7. BÁO CÁO NHẬP HÀNG'],
    ['Mã phiếu', 'Ngày nhập', 'Nhà cung cấp', 'Người nhập', 'Trạng thái', 'Tổng tiền (VNĐ)'],
    ...report.purchaseSummary.filteredOrders.map((po) => [
      po.code,
      formatFullDateTime(po.importDate),
      po.supplierName,
      po.importerName,
      po.status === 'confirmed'
        ? 'Đã xác nhận'
        : po.status === 'draft'
        ? 'Nháp'
        : 'Đã hủy',
      po.totalAmount,
    ]),
  ];

  downloadCsv(`bao-cao-drip-coffee-${dateTag}.csv`, rows);
}

export function exportDetailedOrdersCsv(report: ComprehensiveReport) {
  const dateTag = new Date().toISOString().slice(0, 10);
  const rows: (string | number)[][] = [
    ['Mã đơn', 'Thời gian', 'Nhân viên', 'Khách hàng', 'Bàn / Loại', 'Số món', 'Giảm giá (VNĐ)', 'Tổng thanh toán (VNĐ)', 'Phương thức', 'Trạng thái'],
    ...report.filteredValidOrders.map((o) => [
      o.code,
      formatFullDateTime(o.createdAt),
      o.staffName ?? 'Chưa gán',
      o.customerName,
      o.tableLabel,
      o.items.reduce((s, it) => s + it.quantity, 0),
      o.discountAmount ?? 0,
      o.totalAmount,
      o.paymentMethod,
      o.status === 'completed' ? 'Hoàn tất' : 'Đang phục vụ',
    ]),
  ];
  downloadCsv(`chi-tiet-don-hang-drip-coffee-${dateTag}.csv`, rows);
}
