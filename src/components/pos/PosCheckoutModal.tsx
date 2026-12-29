import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Landmark,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import {
  CartItem,
  InventoryItem,
  OrderRecord,
  OrderType,
  PaymentMethod,
  ProductRecipe,
  TableRecord,
} from '../../types';
import { formatShortTime, formatVND } from '../../utils/format';
import { computeInventoryDeductions } from '../../utils/posRecipes';

interface PosCheckoutModalProps {
  open: boolean;
  invoiceCode: string;
  cart: CartItem[];
  orderType: OrderType;
  selectedTable: TableRecord | null;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  promotionId?: string;
  promotionCode?: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  inventory: InventoryItem[];
  productRecipes: ProductRecipe[];
  onClose: () => void;
  onFinalizeOrder: (order: OrderRecord) => void;
  onGoToDashboard: () => void;
  onPrintOrder?: (order: OrderRecord) => void;
}

type CheckoutStep = 'payment' | 'confirm' | 'success';

/**
 * Clean deterministic SVG QR matrix visual styled for DRIP COFFEE invoice code.
 */
function StylizedQrCode({ seed }: { seed: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }

    const isFinder = (r: number, c: number) => {
      const inTL = r < 7 && c < 7;
      const inTR = r < 7 && c >= size - 7;
      const inBL = r >= size - 7 && c < 7;
      return inTL || inTR || inBL;
    };

    const finderPixel = (r: number, c: number) => {
      const lr = r >= size - 7 ? r - (size - 7) : r;
      const lc = c >= size - 7 ? c - (size - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    const out: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let on = false;
        if (isFinder(r, c)) {
          on = finderPixel(r, c);
        } else {
          hash = (hash * 1664525 + 1013904223 + r * 7 + c * 13) >>> 0;
          on = (hash & 1) === 1;
        }
        if (on) out.push({ r, c });
      }
    }
    return out;
  }, [seed]);

  return (
    <svg
      viewBox={`0 0 ${size + 2} ${size + 2}`}
      className="w-40 h-40 rounded-xl bg-white p-2 border border-[#E4DBD0]"
      role="img"
      aria-label={`Mã QR thanh toán ${seed}`}
    >
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c + 1}
          y={r + 1}
          width="0.95"
          height="0.95"
          rx="0.15"
          fill="#3B2924"
        />
      ))}
    </svg>
  );
}

export function PosCheckoutModal({
  open,
  invoiceCode,
  cart,
  orderType,
  selectedTable,
  customerId,
  customerName,
  customerPhone,
  promotionId,
  promotionCode,
  subtotal,
  discountAmount,
  totalAmount,
  inventory,
  productRecipes,
  onClose,
  onFinalizeOrder,
  onGoToDashboard,
  onPrintOrder,
}: PosCheckoutModalProps) {
  const [step, setStep] = useState<CheckoutStep>('payment');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Tiền mặt');
  const [cashInput, setCashInput] = useState('');
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setStep('payment');
    setPaymentMethod('Tiền mặt');
    setCashInput(String(Math.max(0, Number.isFinite(totalAmount) ? totalAmount : 0)));
    setCompletedOrder(null);
    setError(null);
    setSubmitting(false);
    submittedRef.current = false;
    // Reset only when modal opens so clearing the cart after payment preserves the receipt screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const plannedItems = useMemo(
    () =>
      cart.map((item) => {
        const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0);
        return {
          productId: item.productId,
          productName: item.productName,
          category: item.categoryName,
          sizeLabel: item.sizeLabel,
          toppings: item.toppings.map((t) => ({ name: t.name, price: t.price })),
          note: item.note || undefined,
          quantity: item.quantity,
          unitPrice: item.basePrice + toppingSum,
        };
      }),
    [cart]
  );

  const plannedDeductions = useMemo(
    () => computeInventoryDeductions(plannedItems, inventory, productRecipes),
    [plannedItems, inventory, productRecipes]
  );

  if (!open) return null;

  const parsedCash = Number(cashInput || 0);
  const cashReceived = Number.isFinite(parsedCash) ? Math.max(0, parsedCash) : 0;
  const safeTotalAmount = Number.isFinite(totalAmount) ? Math.max(0, totalAmount) : 0;
  const changeAmount =
    paymentMethod === 'Tiền mặt' ? cashReceived - safeTotalAmount : 0;

  const quickCashSuggestions = Array.from(
    new Set([safeTotalAmount, 50000, 100000, 200000, 500000])
  ).filter((v) => v >= safeTotalAmount);

  const handleProceedToConfirm = () => {
    if (cart.length === 0 || plannedItems.every((i) => i.quantity <= 0)) {
      setError('Giỏ hàng đang trống. Vui lòng thêm món trước khi thanh toán.');
      return;
    }
    if (paymentMethod === 'Tiền mặt') {
      if (!Number.isFinite(parsedCash) || parsedCash < 0 || cashReceived < safeTotalAmount) {
        setError('Số tiền khách đưa chưa đủ để thanh toán.');
        return;
      }
    }
    setError(null);
    setStep('confirm');
  };

  const handleConfirmPayment = () => {
    if (submittedRef.current || submitting) return;
    if (cart.length === 0 || plannedItems.every((i) => i.quantity <= 0)) {
      setError('Không thể thanh toán đơn hàng trống.');
      setStep('payment');
      return;
    }
    submittedRef.current = true;
    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const order: OrderRecord = {
      id: `live-ord-${Date.now()}`,
      code: invoiceCode,
      createdAt: nowIso,
      orderType,
      customerId,
      customerName: customerName.trim() || 'Khách lẻ',
      customerPhone,
      tableId: orderType === 'dine-in' ? selectedTable?.id : undefined,
      tableLabel:
        orderType === 'dine-in' ? selectedTable?.name ?? 'Tại quán' : 'Mang đi',
      items: plannedItems,
      subtotalAmount: Math.max(0, Number.isFinite(subtotal) ? subtotal : 0),
      discountAmount: Math.max(0, Number.isFinite(discountAmount) ? discountAmount : 0),
      promotionId,
      promotionCode,
      totalAmount: safeTotalAmount,
      paymentMethod,
      cashReceived: paymentMethod === 'Tiền mặt' ? cashReceived : safeTotalAmount,
      changeAmount: paymentMethod === 'Tiền mặt' ? Math.max(0, changeAmount) : 0,
      status: 'completed',
      source: 'live',
    };

    onFinalizeOrder(order);
    setCompletedOrder(order);
    setStep('success');
  };

  const totalItemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1310]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="checkout-modal-title"
              className="text-[16px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]"
            >
              {step === 'payment'
                ? 'Thanh toán đơn hàng'
                : step === 'confirm'
                ? 'Xác nhận hoàn tất giao dịch'
                : 'Thanh toán thành công'}
            </h2>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] font-mono mt-0.5">
              Mã hóa đơn: {completedOrder?.code ?? invoiceCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-xl bg-[#B5473C]/10 border border-[#B5473C]/30 px-4 py-2.5 text-xs text-[#B5473C] dark:text-[#E58A80]">
              {error}
            </div>
          )}

          {step === 'payment' && (
            <>
              {/* Summary Strip */}
              <div className="rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] space-y-0.5">
                  <div>
                    <strong className="text-[#3B2924] dark:text-[#F5F0E8]">
                      {orderType === 'dine-in'
                        ? selectedTable?.name ?? 'Tại quán'
                        : 'Mang đi'}
                    </strong>{' '}
                    · {customerName || 'Khách lẻ'} · {totalItemCount} món
                  </div>
                  <div className="tabular-nums">
                    Tạm tính {formatVND(subtotal)}
                    {discountAmount > 0
                      ? ` · Giảm giá -${formatVND(discountAmount)}`
                      : ''}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                    Tổng tiền cần thu
                  </div>
                  <div className="text-2xl font-mono font-bold text-[#3B2924] dark:text-[#F5F0E8] tabular-nums">
                    {formatVND(totalAmount)}
                  </div>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                  Phương thức thanh toán
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'Tiền mặt', label: 'Tiền mặt', Icon: Banknote },
                      {
                        id: 'Chuyển khoản',
                        label: 'Chuyển khoản',
                        Icon: Landmark,
                      },
                      { id: 'QR', label: 'Thanh toán QR', Icon: QrCode },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(id);
                          setError(null);
                        }}
                        className={`min-h-[64px] px-3 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#A87952] bg-[#A87952]/12 text-[#3B2924] dark:text-[#F5F0E8]'
                            : 'border-[#E4DBD0] dark:border-[#362B26] text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8]/60 dark:hover:bg-[#2D2420]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="whitespace-nowrap">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cash Input & Change Calculator */}
              {paymentMethod === 'Tiền mặt' && (
                <div className="space-y-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                      Tiền khách đưa (VNĐ)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={cashInput}
                      onChange={(e) => {
                        setCashInput(e.target.value);
                        setError(null);
                      }}
                      className="w-full h-11 px-4 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-base font-mono font-semibold tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                    />
                  </label>

                  <div className="flex flex-wrap gap-2">
                    {quickCashSuggestions.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setCashInput(String(amt));
                          setError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono font-medium tabular-nums text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                      >
                        {amt === totalAmount ? 'Đúng tiền' : formatVND(amt)}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between">
                    <span className="text-sm font-medium text-[#68554D] dark:text-[#B9ACA1]">
                      Tiền thừa trả khách
                    </span>
                    <span
                      className={`text-lg font-mono font-semibold tabular-nums ${
                        changeAmount >= 0
                          ? 'text-[#5A6B49] dark:text-[#9CB086]'
                          : 'text-[#B5473C] dark:text-[#E58A80]'
                      }`}
                    >
                      {changeAmount >= 0
                        ? formatVND(changeAmount)
                        : `Thiếu ${formatVND(Math.abs(changeAmount))}`}
                    </span>
                  </div>
                </div>
              )}

              {/* Bank Transfer Panel */}
              {paymentMethod === 'Chuyển khoản' && (
                <div className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#68554D] dark:text-[#B9ACA1]">Ngân hàng</span>
                    <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                      Vietcombank (VCB)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#68554D] dark:text-[#B9ACA1]">Chủ tài khoản</span>
                    <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                      DRIP COFFEE
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#68554D] dark:text-[#B9ACA1]">Số tài khoản</span>
                    <span className="font-mono font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                      0011 0042 8899 68
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#68554D] dark:text-[#B9ACA1]">Nội dung CK</span>
                    <span className="font-mono font-semibold text-[#A87952] dark:text-[#C49368]">
                      {invoiceCode}
                    </span>
                  </div>
                </div>
              )}

              {/* QR Payment Panel */}
              {paymentMethod === 'QR' && (
                <div className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] p-5 flex flex-col items-center text-center gap-3">
                  <StylizedQrCode seed={`${invoiceCode}-${totalAmount}`} />
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                      Quét mã QR để thanh toán {formatVND(totalAmount)}
                    </div>
                    <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                      Nội dung chuyển khoản:{' '}
                      <span className="font-mono font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                        {invoiceCode}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F5F0E8]/70 dark:bg-[#2D2420] p-4 space-y-2.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">Mã hóa đơn</span>
                  <span className="font-mono font-semibold">{invoiceCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">Hình thức</span>
                  <span className="font-medium">
                    {orderType === 'dine-in'
                      ? `Tại quán · ${selectedTable?.name ?? 'Chưa chọn bàn'}`
                      : 'Mang đi'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">Khách hàng</span>
                  <span className="font-medium">{customerName || 'Khách lẻ'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">Số lượng món</span>
                  <span className="font-mono tabular-nums">{totalItemCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68554D] dark:text-[#B9ACA1]">Phương thức</span>
                  <span className="font-medium">{paymentMethod}</span>
                </div>
                <div className="pt-2 border-t border-[#E4DBD0] dark:border-[#362B26] flex justify-between text-base">
                  <span className="font-semibold">Tổng thanh toán</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatVND(totalAmount)}
                  </span>
                </div>
                {paymentMethod === 'Tiền mặt' && (
                  <>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#68554D] dark:text-[#B9ACA1]">Tiền khách đưa</span>
                      <span className="font-mono tabular-nums">
                        {formatVND(cashReceived)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#68554D] dark:text-[#B9ACA1]">Tiền thừa trả khách</span>
                      <span className="font-mono font-semibold text-[#5A6B49] dark:text-[#9CB086] tabular-nums">
                        {formatVND(changeAmount)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Post-checkout side effects preview */}
              <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] space-y-1">
                <div>Sau khi xác nhận, hệ thống sẽ tự động:</div>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li>Lưu giao dịch thật vào LocalStorage và cập nhật Dashboard.</li>
                  {orderType === 'dine-in' && selectedTable && (
                    <li>Hoàn tất hóa đơn và chuyển {selectedTable.name} về trạng thái Trống.</li>
                  )}
                  {plannedDeductions.length > 0 ? (
                    <li>
                      Trừ kho theo định mức đã cấu hình ({plannedDeductions.length} nguyên liệu:{' '}
                      {plannedDeductions
                        .map((d) => `${d.itemName} -${d.deductQty} ${d.unit}`)
                        .join(', ')}
                      ). Chỉ trừ một lần cho giao dịch này.
                    </li>
                  ) : (
                    <li>
                      Chưa cấu hình định mức nguyên liệu cho các món trong đơn — không tự động trừ kho.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}

          {step === 'success' && completedOrder && (
            <div className="space-y-4 text-center">
              <div className="inline-flex w-12 h-12 rounded-full bg-[#7B8B68]/15 items-center justify-center text-[#5A6B49] dark:text-[#9CB086]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <div className="text-base font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                  Đã lưu hóa đơn {completedOrder.code}
                </div>
                <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
                  {formatShortTime(completedOrder.createdAt)} ·{' '}
                  {completedOrder.tableLabel} · {completedOrder.customerName}
                </div>
              </div>

              <div className="rounded-xl border border-[#E4DBD0] dark:border-[#362B26] p-4 text-left space-y-2 text-[13px]">
                {completedOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productName}-${idx}`}
                    className="flex justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[#3B2924] dark:text-[#F5F0E8]">
                        {item.quantity}x {item.productName}
                        {item.sizeLabel ? ` (${item.sizeLabel})` : ''}
                      </span>
                      {item.toppings && item.toppings.length > 0 && (
                        <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1]">
                          + {item.toppings.map((t) => t.name).join(', ')}
                        </div>
                      )}
                    </div>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatVND(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}

                <div className="pt-2 border-t border-[#E4DBD0] dark:border-[#362B26] flex justify-between font-semibold">
                  <span>Tổng thanh toán ({completedOrder.paymentMethod})</span>
                  <span className="font-mono tabular-nums">
                    {formatVND(completedOrder.totalAmount)}
                  </span>
                </div>
                {completedOrder.paymentMethod === 'Tiền mặt' &&
                  (completedOrder.changeAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-xs text-[#5A6B49] dark:text-[#9CB086]">
                      <span>Tiền thừa đã trả</span>
                      <span className="font-mono tabular-nums">
                        {formatVND(completedOrder.changeAmount ?? 0)}
                      </span>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-between gap-3 shrink-0">
          {step === 'payment' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={handleProceedToConfirm}
                className="px-6 py-2.5 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Tiếp tục xác nhận
              </button>
            </>
          )}

          {step === 'confirm' && (
            <>
              <button
                type="button"
                onClick={() => setStep('payment')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Chỉnh sửa</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPayment}
                className="px-6 py-2.5 rounded-xl bg-[#7B8B68] text-white text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
              </button>
            </>
          )}

          {step === 'success' && (
            <>
              <button
                type="button"
                onClick={() =>
                  onPrintOrder && completedOrder
                    ? onPrintOrder(completedOrder)
                    : window.print()
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In hóa đơn</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onGoToDashboard}
                  className="px-4 py-2.5 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
                >
                  Xem Dashboard
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold cursor-pointer"
                >
                  Tạo đơn mới
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
