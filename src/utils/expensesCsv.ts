import { ExpenseRecord } from '../types';
import { formatFullDateTime } from './format';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportExpensesToCsv(
  expenses: ExpenseRecord[],
  filenamePrefix = 'drip-coffee-chi-phi'
): void {
  const headers = [
    'Mã phiếu chi',
    'Ngày chi',
    'Danh mục',
    'Nội dung',
    'Số tiền (VNĐ)',
    'Người ghi nhận',
    'Ghi nhận giá vốn (không tính trùng)',
    'Ghi chú',
  ];

  const rows = expenses.map((exp) =>
    [
      exp.code ?? exp.id,
      formatFullDateTime(exp.createdAt),
      exp.category,
      exp.title,
      exp.amount,
      exp.recordedBy ?? '',
      exp.isCogsRecorded ? 'Có' : 'Không',
      exp.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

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
