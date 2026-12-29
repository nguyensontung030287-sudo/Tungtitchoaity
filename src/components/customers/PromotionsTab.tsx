import { FormEvent, useState } from 'react';
import { Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import {
  CustomerPromotion,
  MembershipTierConfig,
  MembershipTierId,
} from '../../types';
import { formatVND } from '../../utils/format';

interface PromotionsTabProps {
  promotions: CustomerPromotion[];
  tiers: MembershipTierConfig[];
  onUpsertPromotion: (promo: CustomerPromotion) => void;
  onToggleActive: (promoId: string) => void;
  onDeletePromotion: (promoId: string) => void;
}

export function PromotionsTab({
  promotions,
  tiers,
  onUpsertPromotion,
  onToggleActive,
  onDeletePromotion,
}: PromotionsTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerPromotion | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>(
    'percent'
  );
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('50000');
  const [minTier, setMinTier] = useState<MembershipTierId>('member');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setName('');
    setDiscountType('percent');
    setDiscountValue('10');
    setMinOrderAmount('50000');
    setMinTier('member');
    setDescription('');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (promo: CustomerPromotion) => {
    setEditing(promo);
    setCode(promo.code);
    setName(promo.name);
    setDiscountType(promo.discountType);
    setDiscountValue(String(promo.discountValue));
    setMinOrderAmount(String(promo.minOrderAmount));
    setMinTier(promo.minTier);
    setDescription(promo.description ?? '');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const val = Math.max(0, Number(discountValue) || 0);
    const minOrd = Math.max(0, Number(minOrderAmount) || 0);

    if (!cleanCode || !cleanName) {
      setError('Vui lòng nhập mã và tên ưu đãi.');
      return;
    }
    if (val <= 0) {
      setError('Giá trị giảm phải lớn hơn 0.');
      return;
    }
    if (discountType === 'percent' && val > 100) {
      setError('Mức giảm phần trăm không được vượt quá 100%.');
      return;
    }

    onUpsertPromotion({
      id: editing?.id ?? `promo-${Date.now()}`,
      code: cleanCode,
      name: cleanName,
      discountType,
      discountValue: val,
      minOrderAmount: minOrd,
      minTier,
      isActive: editing?.isActive ?? true,
      description: description.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setFormOpen(false);
  };

  const tierNameMap = new Map(tiers.map((t) => [t.id, t.name]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
          Các ưu đãi đang bật sẽ tự động gợi ý khi chọn khách hàng thành viên tại màn hình POS.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512] shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm ưu đãi
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
              {editing ? `Sửa ưu đãi ${editing.code}` : 'Tạo chương trình ưu đãi mới'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded hover:bg-[#F5F0E8] dark:hover:bg-[#332520]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Mã ưu đãi *
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="DRIP10"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] font-mono uppercase text-sm"
              />
            </label>
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Tên chương trình *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Giảm 10% đơn cuối tuần"
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Loại giảm
              </span>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as 'percent' | 'amount')
                }
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm"
              >
                <option value="percent">Phần trăm (%)</option>
                <option value="amount">Tiền mặt (₫)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Giá trị giảm
              </span>
              <input
                type="number"
                min="1"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Đơn tối thiểu (₫)
              </span>
              <input
                type="number"
                min="0"
                step="1000"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Hạng áp dụng
              </span>
              <select
                value={minTier}
                onChange={(e) => setMinTier(e.target.value as MembershipTierId)}
                className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm"
              >
                {tiers.map((t) => (
                  <option key={t.id} value={t.id}>
                    Từ {t.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
              Mô tả ngắn
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Điều kiện áp dụng..."
              className="w-full px-3 py-2 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium hover:bg-[#F5F0E8] dark:hover:bg-[#332520]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#3B2924] text-white dark:bg-[#A87952] dark:text-[#1E1512]"
            >
              Lưu ưu đãi
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map((promo) => {
          const isConfirming = confirmDeleteId === promo.id;
          return (
            <div
              key={promo.id}
              className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#A87952]" />
                    <span className="font-mono text-xs font-bold text-[#3B2924] dark:text-[#F5F0E8]">
                      {promo.code}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        promo.isActive
                          ? 'text-[#4E613B] dark:text-[#B6C8A3]'
                          : 'text-[#8B786E] dark:text-[#9D8E85]'
                      }`}
                    >
                      {promo.isActive ? 'Đang bật' : 'Tạm tắt'}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#2E201C] dark:text-[#F5F0E8]">
                    {promo.name}
                  </h3>
                  {promo.description && (
                    <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
                      {promo.description}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-lg font-bold tabular-nums text-[#A87952]">
                    {promo.discountType === 'percent'
                      ? `-${promo.discountValue}%`
                      : `-${formatVND(promo.discountValue)}`}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFE8DC] dark:border-[#3A2B25] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#6F5D54] dark:text-[#C9B9AF] tabular-nums">
                  Từ hạng {tierNameMap.get(promo.minTier) ?? promo.minTier} · Đơn tối thiểu{' '}
                  {formatVND(promo.minOrderAmount)}
                </span>
                <div className="flex items-center gap-1.5">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded text-xs hover:bg-[#EFE8DC]"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePromotion(promo.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                      >
                        Xóa
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleActive(promo.id)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F5F0E8] text-[#3B2924] dark:bg-[#332520] dark:text-[#F5F0E8]"
                      >
                        {promo.isActive ? 'Tạm tắt' : 'Bật lại'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(promo)}
                        className="p-1.5 rounded-lg text-[#6F5D54] hover:bg-[#F5F0E8] dark:text-[#C9B9AF] dark:hover:bg-[#332520]"
                        aria-label="Sửa ưu đãi"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(promo.id)}
                        className="p-1.5 rounded-lg text-[#8B786E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        aria-label="Xóa ưu đãi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
