import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { MenuCategory, MenuProduct } from '../../types';

interface CategoryManagerPanelProps {
  categories: MenuCategory[];
  products: MenuProduct[];
  onAddCategory: (cat: MenuCategory) => void;
  onUpdateCategory: (
    categoryId: string,
    patch: { name: string; description?: string }
  ) => void;
  onDeleteCategory: (categoryId: string) => void;
  onOpenAddProduct: (categoryId: string) => void;
}

export function CategoryManagerPanel({
  categories,
  products,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onOpenAddProduct,
}: CategoryManagerPanelProps) {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Vui lòng nhập tên danh mục.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Tên danh mục này đã tồn tại.');
      return;
    }
    onAddCategory({
      id: `cat-${Date.now()}`,
      name: trimmed.toUpperCase(),
      description: newDesc.trim() || undefined,
      sortOrder: categories.length + 1,
      createdAt: new Date().toISOString(),
    });
    setNewName('');
    setNewDesc('');
    setError(null);
  };

  const startEdit = (cat: MenuCategory) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditDesc(cat.description ?? '');
  };

  const saveEdit = (catId: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    onUpdateCategory(catId, {
      name: trimmed.toUpperCase(),
      description: editDesc.trim() || undefined,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Add Category Form */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5">
        <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8] mb-3">
          Thêm danh mục mới
        </h3>
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên danh mục (ví dụ: ĐÁ XAY, BÁNH NGỌT...)"
            className="md:col-span-4 h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Mô tả ngắn (không bắt buộc)"
            className="md:col-span-6 h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
          />
          <button
            type="submit"
            className="md:col-span-2 h-10 px-4 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm mới</span>
          </button>
        </form>
        {error && (
          <p className="mt-2 text-xs text-[#B5473C] dark:text-[#E58A80]">{error}</p>
        )}
      </section>

      {/* Categories List */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4DBD0] dark:border-[#362B26]">
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Danh sách danh mục ({categories.length})
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
            Chỉ có thể xóa danh mục khi không còn sản phẩm nào thuộc danh mục đó.
          </p>
        </div>

        <div className="divide-y divide-[#E4DBD0]/80 dark:divide-[#362B26]">
          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            const isEditing = editingId === cat.id;

            return (
              <div
                key={cat.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F0E8]/45 dark:hover:bg-[#2D2420]/45 transition-colors"
              >
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#F5F0E8]/80 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                    />
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Mô tả"
                      className="h-9 px-3 rounded-lg bg-[#F5F0E8]/80 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
                    />
                  </div>
                ) : (
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
                        {cat.name}
                      </span>
                      <span className="text-xs text-[#68554D] dark:text-[#B9ACA1] tabular-nums">
                        · {count} sản phẩm
                      </span>
                    </div>
                    {cat.description && (
                      <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
                        {cat.description}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => saveEdit(cat.id)}
                        className="w-8 h-8 rounded-lg bg-[#7B8B68] text-white flex items-center justify-center cursor-pointer"
                        aria-label="Lưu danh mục"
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
                        onClick={() => onOpenAddProduct(cat.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer whitespace-nowrap"
                      >
                        + Thêm món
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#68554D] dark:text-[#B9ACA1] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
                        title="Đổi tên danh mục"
                        aria-label={`Sửa ${cat.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={count > 0}
                        onClick={() => onDeleteCategory(cat.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/10 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        title={
                          count > 0
                            ? 'Không thể xóa danh mục đang có sản phẩm'
                            : 'Xóa danh mục'
                        }
                        aria-label={`Xóa ${cat.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
