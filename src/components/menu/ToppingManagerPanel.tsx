import React, { useState } from 'react';
import { Check, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { MenuTopping } from '../../types';
import { formatVND } from '../../utils/format';

interface ToppingManagerPanelProps {
  toppings: MenuTopping[];
  onUpsertTopping: (topping: MenuTopping) => void;
  onToggleAvailable: (toppingId: string) => void;
  onDeleteTopping: (toppingId: string) => void;
}

export function ToppingManagerPanel({
  toppings,
  onUpsertTopping,
  onToggleAvailable,
  onDeleteTopping,
}: ToppingManagerPanelProps) {
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const price = Number(newPrice);
    if (!trimmed) {
      setError('Vui lòng nhập tên topping.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError('Vui lòng nhập giá topping hợp lệ.');
      return;
    }
    onUpsertTopping({
      id: `top-${Date.now()}`,
      name: trimmed,
      price: Math.round(price),
      isAvailable: true,
      updatedAt: new Date().toISOString(),
    });
    setNewName('');
    setNewPrice('');
    setError(null);
  };

  const startEdit = (top: MenuTopping) => {
    setEditingId(top.id);
    setEditName(top.name);
    setEditPrice(String(top.price));
  };

  const saveEdit = (top: MenuTopping) => {
    const trimmed = editName.trim();
    const price = Number(editPrice);
    if (!trimmed || !Number.isFinite(price) || price < 0) return;
    onUpsertTopping({
      ...top,
      name: trimmed,
      price: Math.round(price),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Add Topping Form */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] mb-3">
          Thêm topping mới
        </h3>
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên topping (ví dụ: Thạch cà phê, Pudding trứng...)"
            className="md:col-span-6 h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
          <input
            type="number"
            min={0}
            step={1000}
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="Giá (VNĐ)"
            className="md:col-span-4 h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
          <button
            type="submit"
            className="md:col-span-2 h-10 px-4 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm topping</span>
          </button>
        </form>
        {error && (
          <p className="mt-2 text-xs text-[#B5473C] dark:text-[#E58A80]">{error}</p>
        )}
      </section>

      {/* Toppings Table */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Danh sách topping ({toppings.length})
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
            Giá topping được lưu độc lập trong LocalStorage và dùng chung cho POS.
          </p>
        </div>

        <div className="divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
          {toppings.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#68554D] dark:text-[#B9ACA1]">
              Chưa có topping nào. Hãy thêm topping ở khung phía trên.
            </div>
          ) : (
            toppings.map((top) => {
              const isEditing = editingId === top.id;
              return (
                <div
                  key={top.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F0E8]/45 dark:hover:bg-[#2D2420]/45 transition-colors"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-9 px-3 rounded-lg bg-[#F5F0E8]/80 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                      />
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="h-9 px-3 rounded-lg bg-[#F5F0E8]/80 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            top.isAvailable
                              ? 'text-[#3B2924] dark:text-[#F5F0E8]'
                              : 'text-[#68554D] dark:text-[#B9ACA1] line-through'
                          }`}
                        >
                          {top.name}
                        </div>
                        <div className="text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                          <span className="font-mono font-semibold text-[#A87952] dark:text-[#C49368]">
                            +{formatVND(top.price)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {top.isAvailable ? 'Đang phục vụ' : 'Tạm ẩn'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveEdit(top)}
                          className="w-8 h-8 rounded-lg bg-[#7B8B68] text-white flex items-center justify-center cursor-pointer"
                          aria-label="Lưu topping"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="w-8 h-8 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] flex items-center justify-center cursor-pointer"
                          aria-label="Hủy"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleAvailable(top.id)}
                          title={top.isAvailable ? 'Tạm ẩn topping' : 'Hiển thị topping'}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                        >
                          {top.isAvailable ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(top)}
                          title="Chỉnh sửa topping"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTopping(top.id)}
                          title="Xóa topping"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
