import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BackupRestoreResult,
  exportAppBackupJSON,
  getStorageSizeKB,
  parseAndValidateBackupJSON,
} from '../../services/storage';
import { AppDataState, StoreSettings, ThemeMode } from '../../types';
import { formatNumber } from '../../utils/format';
import {
  GoogleSheetsConfig,
  SyncStatusSnapshot,
} from '../../services/databaseService';
import { GoogleSheetsMigrationResult } from '../../services/google-sheets-api.js';
import { GoogleSheetsPanel } from './GoogleSheetsPanel';

interface SettingsPageProps {
  state: AppDataState;
  gsConfig: GoogleSheetsConfig;
  syncStatus: SyncStatusSnapshot;
  onUpdateGsConfig: (patch: Partial<GoogleSheetsConfig>) => void;
  onTestGsConnection: () => Promise<{ ok: boolean; message: string }>;
  onInitGsDatabase: () => Promise<{ ok: boolean; message: string }>;
  onSyncFromSheets: () => Promise<{ ok: boolean; message: string }>;
  onMigrateLocalToSheets: () => Promise<{
    ok: boolean;
    message: string;
    result?: GoogleSheetsMigrationResult | null;
  }>;
  onUpdateSettings: (patch: Partial<StoreSettings>) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onClearSampleData: () => void;
  onRestoreSampleData: () => void;
  onRestoreBackup: (nextState: AppDataState) => void;
}

export function SettingsPage({
  state,
  gsConfig,
  syncStatus,
  onUpdateGsConfig,
  onTestGsConnection,
  onInitGsDatabase,
  onSyncFromSheets,
  onMigrateLocalToSheets,
  onUpdateSettings,
  onSetTheme,
  onClearSampleData,
  onRestoreSampleData,
  onRestoreBackup,
}: SettingsPageProps) {
  const [form, setForm] = useState({
    storeName: state.settings.storeName,
    slogan: state.settings.slogan,
    phone: state.settings.phone,
    address: state.settings.address,
  });
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<BackupRestoreResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm({
      storeName: state.settings.storeName,
      slogan: state.settings.slogan,
      phone: state.settings.phone,
      address: state.settings.address,
    });
  }, [state.settings]);

  const sampleOrderCount = state.orders.filter((o) => o.source === 'sample').length;
  const liveOrderCount = state.orders.filter((o) => o.source === 'live').length;
  const sampleExpenseCount = state.expenses.filter(
    (e) => e.source === 'sample'
  ).length;
  const liveExpenseCount = state.expenses.filter((e) => e.source === 'live').length;
  const sampleInventoryCount = state.inventory.filter(
    (i) => i.source === 'sample'
  ).length;
  const sampleTableCount = state.tables.filter((t) => t.source === 'sample').length;
  const sampleStaffCount = state.staff.filter((s) => s.source === 'sample').length;
  const hasAnySample =
    sampleOrderCount > 0 ||
    sampleExpenseCount > 0 ||
    sampleInventoryCount > 0 ||
    sampleTableCount > 0 ||
    sampleStaffCount > 0;
  const storageKB = getStorageSizeKB();

  const flashNotice = (msg: string) => {
    setSavedMessage(msg);
    window.setTimeout(() => {
      setSavedMessage((current) => (current === msg ? null : current));
    }, 3000);
  };

  const handleSaveStoreInfo = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      storeName: form.storeName.trim() || 'DRIP COFFEE',
      slogan: form.slogan.trim() || 'THE CUP THAT CONNECTS US',
      phone: form.phone.trim(),
      address: form.address.trim(),
    });
    flashNotice('Đã lưu thông tin quán vào LocalStorage.');
  };

  const handleExportJSON = () => {
    const content = exportAppBackupJSON(state);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `drip-coffee-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    flashNotice('Đã tải xuống bản sao lưu JSON.');
  };

  const handleSelectBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMessage(null);
    setPendingRestore(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackupJSON(text, state);
      if (!result.ok || !result.state) {
        setErrorMessage(result.error ?? 'Không thể đọc tệp sao lưu.');
        return;
      }
      setPendingRestore(result);
    };
    reader.onerror = () => {
      setErrorMessage('Lỗi đọc tệp trên trình duyệt. Vui lòng thử lại.');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
          Cài đặt hệ thống
        </h2>
        <p className="text-[13.5px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
          Quản lý thông tin thương hiệu, chế độ sáng/tối, sao lưu JSON và tách biệt dữ liệu mẫu với giao dịch thật.
        </p>
      </div>

      {savedMessage && (
        <div
          role="status"
          className="rounded-xl bg-[#7B8B68]/12 dark:bg-[#93A47E]/15 border border-[#7B8B68]/30 px-4 py-3 text-[13px] text-[#3B2924] dark:text-[#F5F0E8] flex items-center gap-2.5"
        >
          <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          <span>{savedMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-[#FCEBE9] dark:bg-[#3A1E1C] border border-[#F0C7C2] dark:border-[#5D2E2A] px-4 py-3 text-[13px] text-[#9E2A22] dark:text-[#F5B4AE] flex items-center gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Google Sheets Database Integration */}
      <GoogleSheetsPanel
        state={state}
        config={gsConfig}
        syncStatus={syncStatus}
        onUpdateConfig={onUpdateGsConfig}
        onTestConnection={onTestGsConnection}
        onInitDatabase={onInitGsDatabase}
        onSyncNow={onSyncFromSheets}
        onMigrateLocalToSheets={onMigrateLocalToSheets}
      />

      {/* Store Information */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Thông tin quán
          </h3>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
            Dùng chung cho hóa đơn, báo cáo và các phân hệ ở giai đoạn tiếp theo.
          </p>
        </div>

        <form onSubmit={handleSaveStoreInfo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Tên thương hiệu
              </span>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, storeName: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Khẩu hiệu (Slogan)
              </span>
              <input
                type="text"
                value={form.slogan}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slogan: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Số điện thoại liên hệ
              </span>
              <input
                type="text"
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm font-mono text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
                Địa chỉ cửa hàng
              </span>
              <input
                type="text"
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, address: e.target.value }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-sm text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
              />
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </section>

      {/* Appearance */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Giao diện hiển thị
            </h3>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
              Chọn chế độ phù hợp với ánh sáng quầy thu ngân.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#F5F0E8] dark:bg-[#2D2420] self-start">
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                state.settings.theme === 'light'
                  ? 'bg-white text-[#3B2924] shadow-xs'
                  : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Chế độ sáng</span>
            </button>
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                state.settings.theme === 'dark'
                  ? 'bg-[#3B2924] text-[#F5F0E8] shadow-xs'
                  : 'text-[#68554D] dark:text-[#B9ACA1] hover:text-[#3B2924] dark:hover:text-[#F5F0E8]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Chế độ tối</span>
            </button>
          </div>
        </div>
      </section>

      {/* Sample vs Live Data Management */}
      <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Dữ liệu mẫu &amp; Lưu trữ cục bộ
            </h3>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-1">
              Mọi bản ghi đều gắn nhãn riêng <span className="font-mono">sample</span> hoặc{' '}
              <span className="font-mono">live</span> để tránh nhầm lẫn khi vận hành thực tế.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất sao lưu JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Phục hồi JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleSelectBackupFile}
              className="hidden"
            />
          </div>
        </div>

        {pendingRestore?.ok && pendingRestore.summary && pendingRestore.state && (
          <div className="rounded-xl bg-[#FAF5EE] dark:bg-[#2A201B] border border-[#E4D3BE] dark:border-[#49372C] p-4 space-y-3">
            <div className="text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              Xác nhận phục hồi dữ liệu từ tệp sao lưu?
            </div>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] leading-relaxed">
              Dữ liệu hiện tại trên trình duyệt sẽ được thay thế bằng bản sao lưu
              {pendingRestore.summary.exportedAt
                ? ` xuất lúc ${new Date(pendingRestore.summary.exportedAt).toLocaleString('vi-VN')}`
                : ''}
              :{' '}
              <strong>{pendingRestore.summary.ordersCount}</strong> đơn hàng,{' '}
              <strong>{pendingRestore.summary.productsCount}</strong> món,{' '}
              <strong>{pendingRestore.summary.expensesCount}</strong> khoản chi,{' '}
              <strong>{pendingRestore.summary.inventoryCount}</strong> nguyên liệu,{' '}
              <strong>{pendingRestore.summary.customersCount}</strong> khách hàng,{' '}
              <strong>{pendingRestore.summary.purchaseOrdersCount}</strong> phiếu nhập.
              Mật khẩu tài khoản hiện có trên máy sẽ được giữ nguyên nếu trùng tên đăng nhập.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onRestoreBackup(pendingRestore.state!);
                  setPendingRestore(null);
                  setErrorMessage(null);
                  flashNotice('Đã phục hồi toàn bộ dữ liệu từ bản sao lưu JSON.');
                }}
                className="px-4 py-2 rounded-lg bg-[#7B8B68] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Xác nhận phục hồi
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-4 py-2 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {/* Clean Summary Row (hairline dividers, no nested cards) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E4DBD0] dark:border-[#362B26]">
          <div>
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">Đơn mẫu</div>
            <div className="text-lg font-mono font-semibold tabular-nums mt-0.5">
              {formatNumber(sampleOrderCount)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">Đơn thật</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-[#5A6B49] dark:text-[#9CB086] mt-0.5">
              {formatNumber(liveOrderCount)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">Khoản chi (mẫu / thật)</div>
            <div className="text-lg font-mono font-semibold tabular-nums mt-0.5">
              {sampleExpenseCount} / {liveExpenseCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#68554D] dark:text-[#B9ACA1]">Dung lượng LocalStorage</div>
            <div className="text-lg font-mono font-semibold tabular-nums mt-0.5">
              {storageKB} KB
            </div>
          </div>
        </div>

        {/* Toggle Sample Visibility */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[#3B2924] dark:text-[#F5F0E8]">
              Cho phép hiển thị dữ liệu mẫu trên Dashboard
            </div>
            <p className="text-xs text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
              Tắt tùy chọn này khi bạn chỉ muốn xem thống kê từ giao dịch thật.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.settings.showSampleData}
            onClick={() => {
              const next = !state.settings.showSampleData;
              onUpdateSettings({ showSampleData: next });
              flashNotice(
                next
                  ? 'Đã bật hiển thị dữ liệu mẫu.'
                  : 'Đã ẩn dữ liệu mẫu — chỉ hiển thị giao dịch thật.'
              );
            }}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87952] ${
              state.settings.showSampleData
                ? 'bg-[#7B8B68]'
                : 'bg-[#D6C6B8] dark:bg-[#3A302B]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                state.settings.showSampleData ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Clear / Restore Sample Actions */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          {!confirmClearOpen ? (
            <button
              type="button"
              disabled={!hasAnySample}
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#B5473C]/35 text-xs font-medium text-[#B5473C] dark:text-[#E58A80] hover:bg-[#B5473C]/8 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa toàn bộ dữ liệu mẫu</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
                Xác nhận xóa dữ liệu mẫu (giữ nguyên giao dịch thật)?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearSampleData();
                  setConfirmClearOpen(false);
                  flashNotice('Đã xóa toàn bộ dữ liệu mẫu.');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#B5473C] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onRestoreSampleData();
              setConfirmClearOpen(false);
              flashNotice('Đã khôi phục bộ dữ liệu mẫu 30 ngày.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục dữ liệu mẫu</span>
          </button>
        </div>
      </section>

      {/* LocalStorage Security & Limits Notice */}
      <section className="rounded-2xl bg-[#FAF5EE] dark:bg-[#261D19] border border-[#E4D3BE] dark:border-[#49372C] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
          <AlertTriangle className="w-4 h-4 text-[#A87952] shrink-0" />
          <span>Giới hạn bảo mật &amp; lưu trữ cục bộ (LocalStorage)</span>
        </div>
        <ul className="text-xs text-[#68554D] dark:text-[#B9ACA1] space-y-1.5 list-disc pl-5 leading-relaxed">
          <li>
            Dữ liệu chỉ lưu trên trình duyệt/thiết bị hiện tại và không tự đồng bộ giữa nhiều máy hoặc nhiều nhân viên cùng lúc.
          </li>
          <li>
            Nếu xóa bộ nhớ đệm (Cache / Site Data) của trình duyệt, dữ liệu sẽ mất — hãy định kỳ nhấn <strong>Xuất sao lưu JSON</strong> để lưu dự phòng.
          </li>
          <li>
            Hệ thống xác thực và phân quyền trong bản LocalStorage chỉ mang tính thử nghiệm, không thể bảo đảm an toàn trước người có quyền truy cập trực tiếp trình duyệt. Bản sao lưu JSON tự động loại bỏ mã băm mật khẩu để tránh lộ thông tin.
          </li>
        </ul>
      </section>
    </div>
  );
}
