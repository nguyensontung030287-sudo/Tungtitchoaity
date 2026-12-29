import { MenuCategory, MenuProduct, MenuTopping } from '../types';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export menu products as UTF-8 BOM CSV so Excel opens Vietnamese accents properly.
 */
export function exportMenuProductsCSV(
  products: MenuProduct[],
  categories: MenuCategory[],
  toppings: MenuTopping[]
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const topMap = new Map(toppings.map((t) => [t.id, t.name]));

  const headers = [
    'Mã món',
    'Tên sản phẩm',
    'Danh mục',
    'Phân loại size',
    'Giá tiêu chuẩn (VND)',
    'Giá Size M (VND)',
    'Giá Size L (VND)',
    'Trạng thái',
    'Topping áp dụng',
    'Mô tả',
  ];

  const rows = products.map((p) => [
    p.code,
    p.name,
    catMap.get(p.categoryId) ?? 'Chưa phân loại',
    p.hasSizes ? 'Size M/L' : 'Tiêu chuẩn',
    p.hasSizes ? '' : p.price ?? '',
    p.hasSizes ? p.priceM ?? '' : '',
    p.hasSizes ? p.priceL ?? '' : '',
    p.isHidden ? 'Đang ẩn' : 'Đang bán',
    p.toppingIds
      .map((id) => topMap.get(id))
      .filter(Boolean)
      .join('; '),
    p.description ?? '',
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `drip-coffee-thuc-don-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
