import { useEffect, useState } from 'react';
import { Award, Check } from 'lucide-react';
import { MembershipTierConfig } from '../../types';
import { formatVND } from '../../utils/format';

interface TiersConfigTabProps {
  tiers: MembershipTierConfig[];
  onSaveTiers: (tiers: MembershipTierConfig[]) => void;
}

export function TiersConfigTab({ tiers, onSaveTiers }: TiersConfigTabProps) {
  const [draft, setDraft] = useState<MembershipTierConfig[]>(tiers);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraft(tiers);
  }, [tiers]);

  const updateField = (
    idx: number,
    patch: Partial<MembershipTierConfig>
  ) => {
    setDraft((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
    setSavedFlag(false);
  };

  const handleSave = () => {
    const cleaned = draft.map((t) => ({
      ...t,
      name: t.name.trim() || t.id,
      minSpend: Math.max(0, Number(t.minSpend) || 0),
      pointsPer10k: Math.max(0.5, Number(t.pointsPer10k) || 1),
      defaultDiscountPercent: Math.min(
        50,
        Math.max(0, Number(t.defaultDiscountPercent) || 0)
      ),
    }));
    onSaveTiers(cleaned);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#7D6B62] dark:text-[#B9AAA1]">
          Hệ thống tự động xếp hạng khách hàng dựa trên tổng chi tiêu từ các đơn hàng hoàn tất.
        </p>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#3B2924] text-white hover:bg-[#4D3630] dark:bg-[#A87952] dark:text-[#1E1512]"
        >
          {savedFlag ? <Check className="w-4 h-4" /> : <Award className="w-4 h-4" />}
          {savedFlag ? 'Đã lưu cấu hình' : 'Lưu cấu hình hạng'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {draft.map((tier, idx) => (
          <div
            key={tier.id}
            className="rounded-2xl bg-white dark:bg-[#261B18] border border-[#E6DDD0] dark:border-[#42322C] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4.5 h-4.5 text-[#A87952]" />
                <input
                  type="text"
                  value={tier.name}
                  onChange={(e) => updateField(idx, { name: e.target.value })}
                  className="text-base font-bold text-[#2E201C] dark:text-[#F5F0E8] bg-transparent border-b border-transparent focus:border-[#A87952] focus:outline-none"
                />
              </div>
              <span className="text-xs font-medium text-[#7D6B62] dark:text-[#B9AAA1] tabular-nums">
                Từ {formatVND(tier.minSpend)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Chi tiêu tối thiểu
                </span>
                <input
                  type="number"
                  min="0"
                  step="100000"
                  disabled={tier.id === 'member'}
                  value={tier.minSpend}
                  onChange={(e) =>
                    updateField(idx, { minSpend: Number(e.target.value) || 0 })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] disabled:opacity-60 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Điểm / 10k ₫
                </span>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={tier.pointsPer10k}
                  onChange={(e) =>
                    updateField(idx, {
                      pointsPer10k: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                  Giảm mặc định %
                </span>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={tier.defaultDiscountPercent}
                  onChange={(e) =>
                    updateField(idx, {
                      defaultDiscountPercent: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512] tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[#5A4942] dark:text-[#D9CCC3]">
                Mô tả quyền lợi
              </span>
              <input
                type="text"
                value={tier.description}
                onChange={(e) =>
                  updateField(idx, { description: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD2C4] dark:border-[#4B3932] bg-white dark:bg-[#1E1512]"
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
