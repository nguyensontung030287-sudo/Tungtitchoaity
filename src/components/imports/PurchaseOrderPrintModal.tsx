import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer, X } from 'lucide-react';
import {
  PurchaseOrderRecord,
  StoreSettings,
  SupplierRecord,
} from '../../types';
import {
  formatDecimal,
  formatFullDateTime,
  formatVND,
} from '../../utils/format';

interface PurchaseOrderPrintModalProps {
  open: boolean;
  purchaseOrder: PurchaseOrderRecord | null;
  supplier: SupplierRecord | null;
  settings: StoreSettings;
  onClose: () => void;
}

type PaperFormat = 'a5' | 'a4';

const STATUS_PRINT_LABEL = {
  draft: 'Chờ xác nhận (Phiếu tạm)',
  confirmed: 'Đã xác nhận nhập kho',
  cancelled: 'ĐÃ HỦY',
} as const;

function PrintLogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo DRIP COFFEE"
    >
      <circle cx="12" cy="12" r="11" stroke="#000000" strokeWidth="1.2" />
      <path
        d="M5.5 6.8H18.5L13.9 13.7H10.1L5.5 6.8Z"
        stroke="#000000"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 13.9H15.2"
        stroke="#000000"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M12 16.4C12 16.4 13.7 18.2 13.7 19.3C13.7 20.25 12.95 20.9 12 20.9C11.05 20.9 10.3 20.25 10.3 19.3C10.3 18.2 12 16.4 12 16.4Z"
        fill="#000000"
      />
    </svg>
  );
}

export function PurchaseOrderPrintModal({
  open,
  purchaseOrder,
  supplier,
  settings,
  onClose,
}: PurchaseOrderPrintModalProps) {
  const [paperFormat, setPaperFormat] = useState<PaperFormat>('a4');

  useEffect(() => {
    if (!open || !purchaseOrder) return;

    document.body.classList.add('printing-invoice');
    const styleEl = document.createElement('style');
    styleEl.id = 'drip-po-page-rule';
    styleEl.textContent =
      paperFormat === 'a5'
        ? '@page { size: A5 portrait; margin: 8mm; }'
        : '@page { size: A4 portrait; margin: 12mm; }';
    document.head.appendChild(styleEl);

    return () => {
      document.body.classList.remove('printing-invoice');
      styleEl.remove();
    };
  }, [open, purchaseOrder, paperFormat]);

  if (!open || !purchaseOrder) return null;

  const handlePrint = () => {
    window.print();
  };

  const portalContent = (
    <div
      className="invoice-print-portal fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1B1310]/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="po-print-modal-title"
    >
      <div className="invoice-print-dialog w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#F5F0E8] dark:bg-[#1E1512] border border-[#DFD4C4] dark:border-[#42322C] shadow-2xl overflow-hidden">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 bg-white dark:bg-[#261B18] border-b border-[#E6DDD0] dark:border-[#3A2B25] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4.5 h-4.5 text-[#3B2924] dark:text-[#E8DACB]" />
            <h2
              id="po-print-modal-title"
              className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]"
            >
              In phiếu nhập kho · {purchaseOrder.code}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] p-0.5 bg-[#FAF7F2] dark:bg-[#1E1512]">
              <button
                type="button"
                onClick={() => setPaperFormat('a5')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  paperFormat === 'a5'
                    ? 'bg-[#3B2924] text-white dark:bg-[#A87952] dark:text-[#1E1512]'
                    : 'text-[#6F5D54] dark:text-[#B9AAA1]'
                }`}
              >
                Khổ A5
              </button>
              <button
                type="button"
                onClick={() => setPaperFormat('a4')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  paperFormat === 'a4'
                    ? 'bg-[#3B2924] text-white dark:bg-[#A87952] dark:text-[#1E1512]'
                    : 'text-[#6F5D54] dark:text-[#B9AAA1]'
                }`}
              >
                Khổ A4
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] dark:hover:bg-[#B88961] transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              In ngay
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#7D6B62] hover:text-[#2E201C] hover:bg-[#F5F0E8] dark:text-[#B9AAA1] dark:hover:text-[#F5F0E8] dark:hover:bg-[#332520] transition-colors"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div className="invoice-print-scroll flex-1 overflow-y-auto p-6 flex justify-center">
          <div
            className={`invoice-paper ${
              paperFormat === 'a5' ? 'invoice-paper-a5' : 'invoice-paper-a4'
            } bg-white text-black shadow-md mx-auto w-full ${
              paperFormat === 'a5' ? 'max-w-[148mm] p-6 text-[11px]' : 'max-w-[210mm] p-8 text-[12px]'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-black pb-4 mb-5">
              <div className="flex items-center gap-3">
                <PrintLogoMark size={paperFormat === 'a5' ? 32 : 40} />
                <div>
                  <h1 className="font-bold tracking-wide text-base">
                    {settings.storeName}
                  </h1>
                  <p className="text-[10px] tracking-widest uppercase">
                    {settings.slogan}
                  </p>
                  <p className="text-[10px] mt-1">
                    Địa chỉ: {settings.address}
                  </p>
                  <p className="text-[10px]">Điện thoại: {settings.phone}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-base tracking-wide">
                  PHIẾU NHẬP KHO
                </p>
                <p className="font-mono font-semibold mt-0.5">
                  Số phiếu: {purchaseOrder.code}
                </p>
                <p className="text-[10px] mt-0.5">
                  Ngày nhập: {formatFullDateTime(purchaseOrder.importDate)}
                </p>
                <p className="text-[10px] font-semibold mt-0.5">
                  {STATUS_PRINT_LABEL[purchaseOrder.status]}
                </p>
              </div>
            </div>

            {/* Supplier & Importer Info */}
            <div className="grid grid-cols-2 gap-4 mb-5 text-[11px]">
              <div className="space-y-1">
                <p>
                  <span className="font-semibold">Nhà cung cấp:</span>{' '}
                  {purchaseOrder.supplierName}
                </p>
                {supplier?.contactPerson && (
                  <p>
                    <span className="font-semibold">Người liên hệ:</span>{' '}
                    {supplier.contactPerson}
                  </p>
                )}
                {supplier?.phone && (
                  <p>
                    <span className="font-semibold">SĐT NCC:</span>{' '}
                    {supplier.phone}
                  </p>
                )}
                {supplier?.address && (
                  <p>
                    <span className="font-semibold">Địa chỉ NCC:</span>{' '}
                    {supplier.address}
                  </p>
                )}
              </div>
              <div className="space-y-1 text-right">
                <p>
                  <span className="font-semibold">Người nhập hàng:</span>{' '}
                  {purchaseOrder.importerName}
                </p>
                {purchaseOrder.confirmedBy && (
                  <p>
                    <span className="font-semibold">Người xác nhận:</span>{' '}
                    {purchaseOrder.confirmedBy}
                  </p>
                )}
                {purchaseOrder.confirmedAt && (
                  <p>
                    <span className="font-semibold">Ngày xác nhận:</span>{' '}
                    {formatFullDateTime(purchaseOrder.confirmedAt)}
                  </p>
                )}
                {purchaseOrder.note && (
                  <p>
                    <span className="font-semibold">Ghi chú:</span>{' '}
                    {purchaseOrder.note}
                  </p>
                )}
              </div>
            </div>

            {/* Items table */}
            <table className="w-full border-collapse border border-black mb-5">
              <thead>
                <tr className="bg-neutral-100">
                  <th className="border border-black py-1.5 px-2 text-center w-9">
                    STT
                  </th>
                  <th className="border border-black py-1.5 px-2 text-left w-24">
                    Mã NL
                  </th>
                  <th className="border border-black py-1.5 px-2 text-left">
                    Tên nguyên liệu
                  </th>
                  <th className="border border-black py-1.5 px-2 text-center w-14">
                    ĐVT
                  </th>
                  <th className="border border-black py-1.5 px-2 text-right w-18">
                    SL
                  </th>
                  <th className="border border-black py-1.5 px-2 text-right w-24">
                    Đơn giá
                  </th>
                  <th className="border border-black py-1.5 px-2 text-right w-28">
                    Thành tiền
                  </th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrder.items.map((item, idx) => (
                  <tr key={`${item.ingredientId}-${idx}`}>
                    <td className="border border-black py-1.5 px-2 text-center tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="border border-black py-1.5 px-2 font-mono text-[10px]">
                      {item.sku}
                    </td>
                    <td className="border border-black py-1.5 px-2">
                      {item.ingredientName}
                    </td>
                    <td className="border border-black py-1.5 px-2 text-center">
                      {item.unit}
                    </td>
                    <td className="border border-black py-1.5 px-2 text-right tabular-nums">
                      {formatDecimal(item.quantity, 2)}
                    </td>
                    <td className="border border-black py-1.5 px-2 text-right tabular-nums">
                      {formatVND(item.unitCost)}
                    </td>
                    <td className="border border-black py-1.5 px-2 text-right font-semibold tabular-nums">
                      {formatVND(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-bold">
                  <td
                    colSpan={6}
                    className="border border-black py-2 px-2 text-right"
                  >
                    TỔNG CỘNG TIỀN HÀNG
                  </td>
                  <td className="border border-black py-2 px-2 text-right tabular-nums">
                    {formatVND(purchaseOrder.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>

            {purchaseOrder.cancelReason && (
              <p className="mb-5 text-[11px] font-semibold">
                Lý do hủy phiếu: {purchaseOrder.cancelReason}
              </p>
            )}

            {/* Signature Blocks */}
            <div className="grid grid-cols-3 gap-4 text-center pt-4">
              <div>
                <p className="font-semibold">Người giao hàng</p>
                <p className="text-[10px] italic">(Ký, ghi rõ họ tên)</p>
                <div className="h-16" />
              </div>
              <div>
                <p className="font-semibold">Người nhập kho</p>
                <p className="text-[10px] italic">(Ký, ghi rõ họ tên)</p>
                <div className="h-16" />
                <p className="text-[10px] font-semibold">
                  {purchaseOrder.importerName}
                </p>
              </div>
              <div>
                <p className="font-semibold">Quản lý duyệt</p>
                <p className="text-[10px] italic">(Ký, ghi rõ họ tên)</p>
                <div className="h-16" />
                {purchaseOrder.confirmedBy && (
                  <p className="text-[10px] font-semibold">
                    {purchaseOrder.confirmedBy}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
}
