import { ArrowRight } from 'lucide-react';
import { InventoryItem, MenuPageId } from '../../types';
import { formatDecimal, formatVND } from '../../utils/format';

interface LowStockPanelProps {
  items: InventoryItem[];
  onNavigate: (page: MenuPageId) => void;
}

export function LowStockPanel({ items, onNavigate }: LowStockPanelProps) {
  const sorted = [...items].sort((a, b) => a.stockQty - b.stockQty);

  return (
    <section
      aria-label="Cảnh báo nguyên liệu sắp hết"
      className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden flex flex-col"
    >
      <div className="p-5 border-b border-[#E4DBD0] dark:border-[#362B26] flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Cảnh báo nguyên liệu sắp hết
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
            {sorted.length > 0
              ? `${sorted.length} mặt hàng dưới định mức an toàn`
              : 'Tất cả nguyên liệu đang đủ định mức'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A87952] dark:text-[#C49368] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Mở kho</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
          Không có nguyên liệu nào dưới mức tối thiểu.
        </div>
      ) : (
        <div className="divide-y divide-[#E4DBD0]/70 dark:divide-[#362B26]/80 flex-1">
          {sorted.map((item) => {
            const isOut = item.stockQty <= 0;
            return (
              <div
                key={item.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F0E8]/50 dark:hover:bg-[#2D2420]/50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#3B2924] dark:text-[#F5F0E8] truncate">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5 tabular-nums">
                    <span className="font-mono">{item.sku}</span> · Định mức:{' '}
                    {formatDecimal(item.minThreshold)} {item.unit} ·{' '}
                    {formatVND(item.unitCost)}/{item.unit}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-[13px] font-semibold tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                    {formatDecimal(item.stockQty)} {item.unit}
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      isOut
                        ? 'text-[#B5473C] dark:text-[#E58A80]'
                        : 'text-[#A87952] dark:text-[#C49368]'
                    }`}
                  >
                    {isOut ? 'Hết hàng' : 'Sắp hết'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
