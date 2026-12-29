import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, FileText, Printer, ReceiptText, X } from 'lucide-react';
import { OrderRecord, StoreSettings } from '../../types';
import { formatFullDateTime, formatVND } from '../../utils/format';

export type InvoicePaperSize = '80mm' | 'a5';

interface InvoicePrintModalProps {
  open: boolean;
  order: OrderRecord | null;
  settings: StoreSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
}

function InvoiceLogoMark({ size = 34 }: { size?: number }) {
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

export function InvoicePrintModal({
  open,
  order,
  settings,
  onClose,
  onUpdateSettings,
}: InvoicePrintModalProps) {
  const [paperSize, setPaperSize] = useState<InvoicePaperSize>('80mm');
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (open) {
      setAddress(settings.address);
      setPhone(settings.phone);
      setSavedFlag(false);
    }
  }, [open, settings.address, settings.phone]);

  // Isolate printable invoice while modal is open and sync @page dimensions
  useEffect(() => {
    if (!open || !order) return;

    document.body.classList.add('printing-invoice');
    const styleEl = document.createElement('style');
    styleEl.id = 'drip-invoice-page-rule';
    styleEl.textContent =
      paperSize === '80mm'
        ? '@page { size: 80mm auto; margin: 2mm; }'
        : '@page { size: A5 portrait; margin: 8mm; }';
    document.head.appendChild(styleEl);

    return () => {
      document.body.classList.remove('printing-invoice');
      styleEl.remove();
    };
  }, [open, order, paperSize]);

  if (!open || !order) return null;

  const subtotal =
    order.subtotalAmount ??
    order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discount = order.discountAmount ?? 0;
  const cashReceived = order.cashReceived ?? order.totalAmount;
  const changeAmount =
    order.changeAmount ??
    (order.paymentMethod === 'Tiền mặt'
      ? Math.max(0, cashReceived - order.totalAmount)
      : 0);

  const isThermal = paperSize === '80mm';

  const handleSaveStoreContact = () => {
    onUpdateSettings({
      address: address.trim() || settings.address,
      phone: phone.trim() || settings.phone,
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const portalContent = (
    <div
      className="invoice-print-portal fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1B1310]/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
    >
      <div className="no-print absolute inset-0" onClick={onClose} />

      <div className="invoice-print-dialog relative z-10 w-full max-w-3xl max-h-[94vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        {/* Non-printable Toolbar */}
        <div className="no-print px-5 py-3.5 border-b border-[#E4DBD0] dark:border-[#362B26] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2
              id="invoice-modal-title"
              className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8] truncate"
            >
              Xem trước &amp; In hóa đơn ·{' '}
              <span className="font-mono">{order.code}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Paper size toggle */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-[#EDE6DA] dark:bg-[#2D2420]"
              role="group"
              aria-label="Chọn khổ giấy in"
            >
              <button
                type="button"
                onClick={() => setPaperSize('80mm')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  isThermal
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>Nhiệt 80mm</span>
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('a5')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  !isThermal
                    ? 'bg-white dark:bg-[#3B2924] text-[#3B2924] dark:text-[#F5F0E8] shadow-xs'
                    : 'text-[#68554D] dark:text-[#B9ACA1]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Khổ A5</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In hóa đơn</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Non-printable Editable Address & Phone Strip */}
        <div className="no-print px-5 py-3 bg-[#F5F0E8]/60 dark:bg-[#1E1714]/70 border-b border-[#E4DBD0] dark:border-[#362B26] grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-2.5 items-end shrink-0">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
              Địa chỉ in trên hóa đơn (có thể chỉnh sửa)
            </span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#68554D] dark:text-[#B9ACA1]">
              Điện thoại
            </span>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
          </label>
          <button
            type="button"
            onClick={handleSaveStoreContact}
            className="h-8 px-3 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] bg-white dark:bg-[#2D2420] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#EDE6DA] dark:hover:bg-[#3A302B] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {savedFlag ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5A6B49] dark:text-[#9CB086]" />
                <span>Đã lưu</span>
              </>
            ) : (
              <span>Lưu mặc định</span>
            )}
          </button>
        </div>

        {/* Printable Invoice Preview Area */}
        <div className="invoice-print-scroll flex-1 overflow-y-auto p-6 bg-[#EDE6DA]/70 dark:bg-[#140F0D] flex justify-center">
          <div
            id="printable-invoice"
            className={`invoice-paper bg-white text-black shadow-md border border-[#D8D0C6] font-sans ${
              isThermal
                ? 'invoice-paper-80mm w-[302px] px-4 py-5 text-[11px] leading-[1.4]'
                : 'invoice-paper-a5 w-[560px] px-8 py-8 text-[12.5px] leading-[1.5]'
            }`}
          >
            {/* Brand Header */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-black/70">
              <div className="flex justify-center mb-1.5">
                <InvoiceLogoMark size={isThermal ? 32 : 42} />
              </div>
              <div
                className={`font-bold tracking-[0.08em] uppercase ${
                  isThermal ? 'text-[16px]' : 'text-[20px]'
                }`}
              >
                {settings.storeName || 'DRIP COFFEE'}
              </div>
              <div
                className={`font-serif italic tracking-[0.04em] uppercase ${
                  isThermal ? 'text-[8.5px]' : 'text-[10.5px]'
                }`}
              >
                {settings.slogan || 'THE CUP THAT CONNECTS US'}
              </div>
              <div className={isThermal ? 'text-[9.5px] pt-1' : 'text-[11px] pt-1'}>
                <div>Địa chỉ: {address || 'Chưa cập nhật địa chỉ'}</div>
                <div>Điện thoại: {phone || 'Chưa cập nhật'}</div>
              </div>
            </div>

            {/* Invoice Title & Status Banner if void/refunded */}
            <div className="text-center py-2.5 border-b border-dashed border-black/70">
              <div
                className={`font-bold uppercase tracking-[0.05em] ${
                  isThermal ? 'text-[13px]' : 'text-[16px]'
                }`}
              >
                HÓA ĐƠN THANH TOÁN
              </div>
              {order.status === 'cancelled' && (
                <div className="mt-1 text-[10.5px] font-bold uppercase border border-black inline-block px-2 py-0.5">
                  ĐÃ HỦY ĐƠN
                </div>
              )}
              {order.status === 'refunded' && (
                <div className="mt-1 text-[10.5px] font-bold uppercase border border-black inline-block px-2 py-0.5">
                  ĐÃ HOÀN TIỀN
                </div>
              )}
              {order.status === 'preparing' && (
                <div className="mt-1 text-[10px] font-medium uppercase">
                  (Phiếu tạm tính — chưa thanh toán)
                </div>
              )}
            </div>

            {/* Metadata */}
            <div
              className={`py-2.5 border-b border-dashed border-black/70 ${
                isThermal ? 'space-y-0.5 text-[10.5px]' : 'grid grid-cols-2 gap-x-6 gap-y-1 text-[12px]'
              }`}
            >
              <div className="flex justify-between gap-2">
                <span>Mã hóa đơn:</span>
                <span className="font-mono font-bold">{order.code}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Ngày giờ:</span>
                <span className="font-mono tabular-nums">
                  {formatFullDateTime(order.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Nhân viên:</span>
                <span className="font-medium truncate">
                  {order.staffName ?? 'Không rõ'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Bàn:</span>
                <span className="font-medium">{order.tableLabel}</span>
              </div>
              {order.customerName && order.customerName !== 'Khách lẻ' && (
                <div className="flex justify-between gap-2">
                  <span>Khách hàng:</span>
                  <span>{order.customerName}</span>
                </div>
              )}
            </div>

            {/* Items Table: STT | Tên món | Size | SL | Đơn giá | Thành tiền */}
            <div className="py-2.5 border-b border-dashed border-black/70">
              <table
                className={`w-full border-collapse ${
                  isThermal ? 'text-[9.5px] table-fixed' : 'text-[11.5px]'
                }`}
              >
                <thead>
                  <tr className="border-b border-black/70">
                    <th className={`py-1 text-left font-bold ${isThermal ? 'w-[18px]' : 'w-8'}`}>
                      STT
                    </th>
                    <th className="py-1 text-left font-bold pr-1">Tên món</th>
                    <th className={`py-1 text-center font-bold ${isThermal ? 'w-[24px]' : 'w-12'}`}>
                      Size
                    </th>
                    <th className={`py-1 text-center font-bold ${isThermal ? 'w-[18px]' : 'w-10'}`}>
                      SL
                    </th>
                    <th className={`py-1 text-right font-bold ${isThermal ? 'w-[48px]' : 'w-20'}`}>
                      Đơn giá
                    </th>
                    <th className={`py-1 text-right font-bold ${isThermal ? 'w-[52px]' : 'w-24'}`}>
                      Thành tiền
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dotted divide-black/35">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productName}-${idx}`} className="align-top">
                      <td className="py-1.5 font-mono tabular-nums">{idx + 1}</td>
                      <td className="py-1.5 pr-1 break-words">
                        <div className="font-semibold">{item.productName}</div>
                        {item.toppings && item.toppings.length > 0 && (
                          <div className={isThermal ? 'text-[8.5px]' : 'text-[10.5px]'}>
                            + {item.toppings.map((t) => t.name).join(', ')}
                          </div>
                        )}
                        {item.note && (
                          <div className={`italic ${isThermal ? 'text-[8.5px]' : 'text-[10.5px]'}`}>
                            ({item.note})
                          </div>
                        )}
                      </td>
                      <td className="py-1.5 text-center font-mono">
                        {item.sizeLabel ?? '-'}
                      </td>
                      <td className="py-1.5 text-center font-mono tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                        {item.unitPrice.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-1.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        {(item.unitPrice * item.quantity).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Breakdown */}
            <div
              className={`py-2.5 border-b border-dashed border-black/70 space-y-1 ${
                isThermal ? 'text-[10.5px]' : 'text-[12px]'
              }`}
            >
              <div className="flex justify-between gap-2">
                <span>Tổng tiền hàng</span>
                <span className="font-mono tabular-nums">
                  {formatVND(subtotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Giảm giá</span>
                <span className="font-mono tabular-nums">
                  {discount > 0 ? `-${formatVND(discount)}` : formatVND(0)}
                </span>
              </div>
              <div
                className={`flex justify-between gap-2 pt-1.5 mt-1 border-t border-black/60 font-bold ${
                  isThermal ? 'text-[13px]' : 'text-[15px]'
                }`}
              >
                <span>Tổng thanh toán</span>
                <span className="font-mono tabular-nums">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1">
                <span>Khách đưa</span>
                <span className="font-mono tabular-nums">
                  {formatVND(cashReceived)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Tiền thừa</span>
                <span className="font-mono tabular-nums">
                  {formatVND(changeAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Phương thức thanh toán</span>
                <span className="font-semibold">{order.paymentMethod}</span>
              </div>
            </div>

            {/* Refund / Cancel reason if applicable */}
            {(order.refundReason || order.cancelReason) && (
              <div className="py-2 border-b border-dashed border-black/70 text-[10px]">
                <span className="font-bold">
                  {order.refundReason ? 'Lý do hoàn tiền: ' : 'Lý do hủy đơn: '}
                </span>
                <span>{order.refundReason ?? order.cancelReason}</span>
              </div>
            )}

            {/* Footer Thank You */}
            <div className="pt-3 text-center space-y-1">
              <div
                className={`font-semibold ${
                  isThermal ? 'text-[11px]' : 'text-[13px]'
                }`}
              >
                Xin cảm ơn quý khách và hẹn gặp lại!
              </div>
              <div className={`font-serif italic ${isThermal ? 'text-[9px]' : 'text-[10.5px]'}`}>
                {settings.storeName || 'DRIP COFFEE'} · {settings.slogan || 'THE CUP THAT CONNECTS US'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
}
