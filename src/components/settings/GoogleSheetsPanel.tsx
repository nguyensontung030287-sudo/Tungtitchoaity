import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  buildSheetsPayloadFromState,
  GoogleSheetsConfig,
  summarizeSheetsPayload,
  SyncStatusSnapshot,
} from '../../services/databaseService';
import { isValidAppsScriptUrl } from '../../services/google-sheets-api.js';
import { AppDataState } from '../../types';
import { exportAppBackupJSON } from '../../services/storage';
import { GoogleSheetsMigrationResult } from '../../services/google-sheets-api.js';

interface GoogleSheetsPanelProps {
  state: AppDataState;
  config: GoogleSheetsConfig;
  syncStatus: SyncStatusSnapshot;
  onUpdateConfig: (patch: Partial<GoogleSheetsConfig>) => void;
  onTestConnection: () => Promise<{ ok: boolean; message: string }>;
  onInitDatabase: () => Promise<{ ok: boolean; message: string }>;
  onSyncNow: () => Promise<{ ok: boolean; message: string }>;
  onMigrateLocalToSheets: () => Promise<{
    ok: boolean;
    message: string;
    result?: GoogleSheetsMigrationResult | null;
  }>;
}

const GAS_FILES = [
  'Config.gs',
  'Database.gs',
  'Security.gs',
  'Products.gs',
  'Orders.gs',
  'Payments.gs',
  'Inventory.gs',
  'Customers.gs',
  'Reports.gs',
  'Code.gs',
];

const DEPLOY_STEPS = [
  'Tạo Google Spreadsheet mới trên Google Drive và giữ chế độ Riêng tư (KHÔNG công khai).',
  'Sao chép SPREADSHEET_ID từ thanh địa chỉ URL giữa /d/ và /edit.',
  'Vào Tiện ích mở rộng → Apps Script trong file Google Sheets đó.',
  'Tạo đủ 10 file .gs theo đúng tên: ' + GAS_FILES.join(', ') + '.',
  'Dán nội dung từng file từ thư mục /google-apps-script/ trong dự án.',
  'Trong trình soạn thảo Apps Script, lưu SPREADSHEET_ID vào Script Properties với key DRIP_SPREADSHEET_ID (hoặc dán vào Config.gs).',
  'Chạy hàm initializeDatabase() một lần và cấp quyền truy cập cho script.',
  'Kiểm tra Google Sheets đã xuất hiện đủ 21 tab chuẩn hóa với dòng tiêu đề.',
  'Nhấn Triển khai (Deploy) → Triển khai mới (New deployment) → Ứng dụng web (Web app).',
  'Chọn Thực thi với tư cách: Tôi (Me); Ai có quyền truy cập: chọn phù hợp nội bộ/tài khoản vận hành quán.',
  'Sao chép URL Web App dạng https://script.google.com/macros/s/.../exec.',
  'Dán URL vào ô bên trên, bật kết nối Google Sheets, nhấn Kiểm tra kết nối và Chuyển dữ liệu LocalStorage → Google Sheets.',
];

export function GoogleSheetsPanel({
  state,
  config,
  syncStatus,
  onUpdateConfig,
  onTestConnection,
  onInitDatabase,
  onSyncNow,
  onMigrateLocalToSheets,
}: GoogleSheetsPanelProps) {
  const [urlDraft, setUrlDraft] = useState(config.webAppUrl);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showMigrationPreview, setShowMigrationPreview] = useState(false);
  const [migrationResult, setMigrationResult] = useState<GoogleSheetsMigrationResult | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const urlIsValid = isValidAppsScriptUrl(urlDraft);
  const summaryRows = useMemo(
    () => summarizeSheetsPayload(buildSheetsPayloadFromState(state)),
    [state]
  );
  const totalRecords = useMemo(
    () => summaryRows.reduce((s, r) => s + r.count, 0),
    [summaryRows]
  );

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleSaveUrl = () => {
    const trimmed = urlDraft.trim();
    if (trimmed && !isValidAppsScriptUrl(trimmed)) {
      showToast(
        'err',
        'URL Web App không hợp lệ. Vui lòng dùng đường dẫn https://script.google.com/macros/s/.../exec'
      );
      return;
    }
    onUpdateConfig({ webAppUrl: trimmed });
    showToast('ok', 'Đã lưu cấu hình URL Google Apps Script Web App.');
  };

  const handleToggleEnabled = () => {
    if (!config.enabled && !isValidAppsScriptUrl(urlDraft.trim())) {
      showToast('err', 'Hãy nhập và lưu URL Web App hợp lệ trước khi bật chế độ Google Sheets.');
      return;
    }
    const nextEnabled = !config.enabled;
    onUpdateConfig({ enabled: nextEnabled, webAppUrl: urlDraft.trim() });
    showToast(
      'ok',
      nextEnabled
        ? 'Đã bật chế độ Google Sheets Database (LocalStorage làm bộ đệm offline).'
        : 'Đã chuyển về chế độ LocalStorage cục bộ.'
    );
  };

  const handleTest = async () => {
    const trimmed = urlDraft.trim();
    if (!isValidAppsScriptUrl(trimmed)) {
      showToast('err', 'URL Web App chưa hợp lệ để kiểm tra kết nối.');
      return;
    }
    if (trimmed !== config.webAppUrl) {
      onUpdateConfig({ webAppUrl: trimmed });
    }
    setBusyAction('test');
    try {
      const res = await onTestConnection();
      showToast(res.ok ? 'ok' : 'err', res.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleInitSheets = async () => {
    setBusyAction('init');
    try {
      const res = await onInitDatabase();
      showToast(res.ok ? 'ok' : 'err', res.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSync = async () => {
    setBusyAction('sync');
    try {
      const res = await onSyncNow();
      showToast(res.ok ? 'ok' : 'err', res.message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmMigrate = async () => {
    setBusyAction('migrate');
    try {
      const res = await onMigrateLocalToSheets();
      showToast(res.ok ? 'ok' : 'err', res.message);
      if (res.result) {
        setMigrationResult(res.result);
      }
      if (res.ok) {
        setShowMigrationPreview(false);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportJsonBackup = () => {
    const content = exportAppBackupJSON(state);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `drip-coffee-before-sheets-migration-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('ok', 'Đã tải xuống bản sao lưu JSON trước khi di chuyển dữ liệu.');
  };

  const statusMeta = (() => {
    if (!config.enabled) {
      return {
        label: 'LocalStorage (Offline / Demo)',
        dot: 'bg-[#A87952]',
        text: 'text-[#68554D] dark:text-[#B9ACA1]',
      };
    }
    switch (syncStatus.state) {
      case 'connected':
        return {
          label: 'Đã kết nối Google Sheets',
          dot: 'bg-[#5A6B49]',
          text: 'text-[#4F6140] dark:text-[#9CB086]',
        };
      case 'syncing':
      case 'checking':
        return {
          label: 'Đang đồng bộ...',
          dot: 'bg-[#C4823A] animate-pulse',
          text: 'text-[#9A6326] dark:text-[#E5B076]',
        };
      case 'error':
        return {
          label: 'Lỗi kết nối API',
          dot: 'bg-[#B5473C]',
          text: 'text-[#9E2A22] dark:text-[#F5B4AE]',
        };
      default:
        return {
          label: 'Chưa kiểm tra kết nối',
          dot: 'bg-[#9E9389]',
          text: 'text-[#68554D] dark:text-[#B9ACA1]',
        };
    }
  })();

  return (
    <section className="rounded-2xl bg-white dark:bg-[#221B18] border border-[#E4DBD0] dark:border-[#362B26] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#A87952]" />
            <h3 className="text-[15px] font-semibold tracking-tight text-[#3B2924] dark:text-[#F5F0E8]">
              GOOGLE SHEETS DATABASE
            </h3>
          </div>
          <p className="text-xs text-[#68554D] dark:text-[#B9ACA1]">
            Kết nối Google Sheets qua Google Apps Script Web App API (21 bảng chuẩn hóa). LocalStorage giữ vai trò bộ đệm offline khi chưa bật hoặc mất mạng.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={config.enabled}
          onClick={handleToggleEnabled}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            config.enabled
              ? 'bg-[#7B8B68] text-white'
              : 'bg-[#F5F0E8] dark:bg-[#2D2420] text-[#3B2924] dark:text-[#F5F0E8] border border-[#E4DBD0] dark:border-[#362B26]'
          }`}
        >
          {config.enabled ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span>{config.enabled ? 'Đang bật Sheets' : 'Bật Google Sheets'}</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-xs flex items-center gap-2.5 border ${
            feedback.type === 'ok'
              ? 'bg-[#7B8B68]/12 border-[#7B8B68]/30 text-[#3B2924] dark:text-[#F5F0E8]'
              : 'bg-[#FCEBE9] dark:bg-[#3A1E1C] border-[#F0C7C2] dark:border-[#5D2E2A] text-[#9E2A22] dark:text-[#F5B4AE]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <Check className="w-4 h-4 text-[#5A6B49] dark:text-[#9CB086] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Status Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E4DBD0] dark:border-[#362B26]">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#68554D] dark:text-[#B9ACA1]">
            Trạng thái kết nối
          </div>
          <div className={`text-xs font-semibold mt-1 flex items-center gap-1.5 ${statusMeta.text}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`} />
            <span>{statusMeta.label}</span>
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#68554D] dark:text-[#B9ACA1]">
            Tên Spreadsheet
          </div>
          <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] mt-1 truncate">
            {config.spreadsheetName || 'Chưa kết nối'}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#68554D] dark:text-[#B9ACA1]">
            Đồng bộ lần cuối
          </div>
          <div className="text-xs font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] mt-1">
            {config.lastSyncedAt
              ? new Date(config.lastSyncedAt).toLocaleString('vi-VN')
              : 'Chưa có'}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#68554D] dark:text-[#B9ACA1]">
            Phiên bản / API
          </div>
          <div className="text-xs font-mono tabular-nums text-[#3B2924] dark:text-[#F5F0E8] mt-1">
            v{config.lastRemoteVersion}
            {syncStatus.latencyMs ? ` · ${syncStatus.latencyMs}ms` : ''}
            {syncStatus.sheetCount ? ` · ${syncStatus.sheetCount} sheets` : ''}
          </div>
        </div>
      </div>

      {/* Web App URL Input */}
      <div className="space-y-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#68554D] dark:text-[#B9ACA1]">
            Google Apps Script Web App URL (kết thúc bằng /exec)
          </span>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="flex-1 h-10 px-3.5 rounded-xl bg-[#F5F0E8]/60 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs font-mono text-[#3B2924] dark:text-[#F5F0E8] focus:outline-none focus:ring-2 focus:ring-[#A87952]"
            />
            <button
              type="button"
              onClick={handleSaveUrl}
              className="h-10 px-4 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              Lưu URL
            </button>
          </div>
        </label>
        {urlDraft.trim() && !urlIsValid && (
          <p className="text-[11px] text-[#9E2A22] dark:text-[#F5B4AE]">
            URL phải bắt đầu bằng https://script.google.com/ và kết thúc bằng /exec.
          </p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleTest}
          disabled={busyAction !== null || !urlDraft.trim()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] disabled:opacity-45 cursor-pointer"
        >
          <Wifi className="w-3.5 h-3.5" />
          <span>{busyAction === 'test' ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}</span>
        </button>

        <button
          type="button"
          onClick={handleInitSheets}
          disabled={busyAction !== null || !isValidAppsScriptUrl(urlDraft.trim())}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] disabled:opacity-45 cursor-pointer"
        >
          <Database className="w-3.5 h-3.5" />
          <span>{busyAction === 'init' ? 'Đang khởi tạo...' : 'Khởi tạo 21 Sheets'}</span>
        </button>

        <button
          type="button"
          onClick={handleSync}
          disabled={busyAction !== null || !isValidAppsScriptUrl(config.webAppUrl)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B2924] dark:bg-[#A87952] text-white text-xs font-medium hover:opacity-90 disabled:opacity-45 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
          <span>{busyAction === 'sync' ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu'}</span>
        </button>

        <button
          type="button"
          onClick={handleExportJsonBackup}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium text-[#3B2924] dark:text-[#F5F0E8] hover:bg-[#F5F0E8] dark:hover:bg-[#2D2420] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Sao lưu JSON trước khi chuyển</span>
        </button>
      </div>

      {/* Auto-sync Polling */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E4DBD0] dark:border-[#362B26]">
        <div>
          <div className="text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
            Tự động kiểm tra phiên bản mới (DB_VERSION Polling)
          </div>
          <p className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-0.5">
            Chỉ gọi API kiểm tra phiên bản nhẹ; chỉ tải dữ liệu khi có thay đổi từ máy khác.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <select
            value={config.pollIntervalSeconds}
            onChange={(e) =>
              onUpdateConfig({ pollIntervalSeconds: Number(e.target.value) || 20 })
            }
            className="h-9 px-3 rounded-lg bg-[#F5F0E8]/70 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-xs text-[#3B2924] dark:text-[#F5F0E8]"
          >
            <option value={10}>10 giây / lần</option>
            <option value={20}>20 giây / lần</option>
            <option value={30}>30 giây / lần</option>
            <option value={60}>60 giây / lần</option>
          </select>

          <button
            type="button"
            role="switch"
            aria-checked={config.autoSyncEnabled}
            onClick={() => onUpdateConfig({ autoSyncEnabled: !config.autoSyncEnabled })}
            className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
              config.autoSyncEnabled ? 'bg-[#7B8B68]' : 'bg-[#D6C6B8] dark:bg-[#3A302B]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                config.autoSyncEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Data Migration Section */}
      <div className="rounded-xl bg-[#FAF5EE] dark:bg-[#261D19] border border-[#E4D3BE] dark:border-[#49372C] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8]">
              <ArrowRightLeft className="w-3.5 h-3.5 text-[#A87952]" />
              <span>Chuyển dữ liệu từ LocalStorage → Google Sheets</span>
            </div>
            <p className="text-[11px] text-[#68554D] dark:text-[#B9ACA1] mt-1">
              Hiện có <strong className="font-mono tabular-nums">{totalRecords}</strong> bản ghi trên trình duyệt. Quá trình tự kiểm tra trùng ID/mã đơn và <strong>KHÔNG xóa</strong> dữ liệu LocalStorage cũ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMigrationPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A87952] text-white text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{showMigrationPreview ? 'Ẩn xem trước' : 'Xem trước & Di chuyển'}</span>
          </button>
        </div>

        {showMigrationPreview && (
          <div className="space-y-3 pt-2 border-t border-[#E4D3BE] dark:border-[#49372C]">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {summaryRows.map((row) => (
                <div
                  key={row.sheetName}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#2D2420] border border-[#E4DBD0] dark:border-[#362B26] text-[11px]"
                >
                  <span className="truncate text-[#68554D] dark:text-[#B9ACA1]" title={row.sheetName}>
                    {row.label}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#3B2924] dark:text-[#F5F0E8]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction !== null || !isValidAppsScriptUrl(config.webAppUrl)}
                onClick={handleConfirmMigrate}
                className="px-4 py-2 rounded-lg bg-[#7B8B68] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer"
              >
                {busyAction === 'migrate'
                  ? 'Đang di chuyển...'
                  : 'Xác nhận nhập lên Google Sheets'}
              </button>
              <button
                type="button"
                onClick={() => setShowMigrationPreview(false)}
                className="px-3.5 py-2 rounded-lg border border-[#E4DBD0] dark:border-[#362B26] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              {!isValidAppsScriptUrl(config.webAppUrl) && (
                <span className="text-[11px] text-[#9E2A22] dark:text-[#F5B4AE]">
                  Lưu URL Web App hợp lệ trước khi nhập.
                </span>
              )}
            </div>
          </div>
        )}

        {migrationResult && (
          <div className="rounded-lg bg-white dark:bg-[#221B18] border border-[#7B8B68]/35 p-3 text-xs space-y-1">
            <div className="font-semibold text-[#4F6140] dark:text-[#9CB086]">
              Báo cáo di chuyển hoàn tất (DB v{migrationResult.dbVersion})
            </div>
            <p className="text-[#68554D] dark:text-[#B9ACA1]">
              Đã thêm mới <strong className="font-mono">{migrationResult.totalInserted}</strong> bản ghi · Bỏ qua <strong className="font-mono">{migrationResult.totalSkipped}</strong> bản ghi trùng lặp. Dữ liệu LocalStorage vẫn được giữ nguyên an toàn.
            </p>
          </div>
        )}
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-2.5 text-[11px] text-[#68554D] dark:text-[#B9ACA1] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#7B8B68] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#3B2924] dark:text-[#F5F0E8]">Bảo mật:</strong> Không công khai file Google Spreadsheet. Backend Apps Script áp dụng LockService, chống formula injection, idempotencyKey cho thanh toán và loại bỏ passwordHash/passwordSalt khỏi mọi API trả về. Phiên bản chạy offline LocalStorage chỉ là chế độ demo/cache.
        </p>
      </div>

      {/* Collapsible 12-Step Deployment Guide */}
      <div className="border-t border-[#E4DBD0] dark:border-[#362B26] pt-3">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-semibold text-[#3B2924] dark:text-[#F5F0E8] cursor-pointer"
        >
          <span>Hướng dẫn triển khai Google Apps Script (12 bước)</span>
          {showGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showGuide && (
          <ol className="mt-3 space-y-1.5 text-xs text-[#68554D] dark:text-[#B9ACA1] list-decimal pl-5 leading-relaxed">
            {DEPLOY_STEPS.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
