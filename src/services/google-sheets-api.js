/**
 * DRIP COFFEE — Google Sheets Web App API Client
 * File: src/services/google-sheets-api.js
 *
 * Kết nối trực tiếp tới Google Apps Script Web App API (doGet / doPost).
 * - Gửi POST bằng Content-Type: text/plain;charset=utf-8 để tránh lỗi CORS preflight trên Apps Script.
 * - Hỗ trợ timeout qua AbortController.
 * - Chuẩn hóa phản hồi JSON: { success: boolean, message: string, data: any }.
 */

const DEFAULT_TIMEOUT_MS = 18000;

/**
 * Kiểm tra định dạng URL Web App Google Apps Script hợp lệ.
 * @param {string} url
 * @returns {boolean}
 */
export function isValidAppsScriptUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.hostname === 'script.google.com' ||
      parsed.hostname === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

/**
 * Thực thi fetch có timeout và chuẩn hóa lỗi mạng / JSON.
 * @param {string} url
 * @param {RequestInit} options
 * @param {number} timeoutMs
 */
async function fetchWithTimeout(url, options, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const response = await fetch(url, {
      ...options,
      redirect: 'follow',
      signal: controller.signal,
    });
    const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(endedAt - startedAt));

    if (!response.ok) {
      return {
        success: false,
        message: `Máy chủ trả về mã lỗi HTTP ${response.status}. Hãy kiểm tra quyền truy cập triển khai Web App.`,
        data: null,
        latencyMs,
      };
    }

    const rawText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        success: false,
        message:
          'Phản hồi từ Google Apps Script không phải JSON hợp lệ. Hãy kiểm tra lại URL /exec và chế độ triển khai.',
        data: null,
        latencyMs,
      };
    }

    if (!parsed || typeof parsed !== 'object') {
      return {
        success: false,
        message: 'Cấu trúc phản hồi API không đúng định dạng.',
        data: null,
        latencyMs,
      };
    }

    return {
      success: Boolean(parsed.success),
      message: String(parsed.message || ''),
      data: parsed.data !== undefined ? parsed.data : null,
      latencyMs,
    };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return {
        success: false,
        message: `Hết thời gian chờ phản hồi (${Math.round(timeoutMs / 1000)} giây). Vui lòng thử lại.`,
        data: null,
        latencyMs: timeoutMs,
      };
    }
    return {
      success: false,
      message:
        err && err.message
          ? `Lỗi kết nối mạng / CORS: ${err.message}`
          : 'Không thể kết nối tới Google Apps Script API.',
      data: null,
      latencyMs: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tạo client Google Sheets API với cấu hình động.
 * @param {{
 *   getBaseUrl: () => string,
 *   getSessionToken?: () => string | null,
 *   timeoutMs?: number
 * }} config
 */
export function createGoogleSheetsClient(config) {
  const timeoutMs = config.timeoutMs || DEFAULT_TIMEOUT_MS;

  const ensureUrl = () => {
    const baseUrl = String(config.getBaseUrl() || '').trim();
    if (!isValidAppsScriptUrl(baseUrl)) {
      return {
        ok: false,
        error:
          'URL Web App không hợp lệ. URL phải bắt đầu bằng https://script.google.com/macros/s/.../exec',
      };
    }
    return { ok: true, baseUrl };
  };

  async function get(action, params = {}) {
    const check = ensureUrl();
    if (!check.ok) {
      return { success: false, message: check.error, data: null, latencyMs: 0 };
    }
    const url = new URL(check.baseUrl);
    url.searchParams.set('action', action);
    const token = config.getSessionToken ? config.getSessionToken() : null;
    if (token) {
      url.searchParams.set('sessionToken', token);
    }
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
    return fetchWithTimeout(url.toString(), { method: 'GET' }, timeoutMs);
  }

  async function post(action, payload = {}) {
    const check = ensureUrl();
    if (!check.ok) {
      return { success: false, message: check.error, data: null, latencyMs: 0 };
    }
    const token = config.getSessionToken ? config.getSessionToken() : null;
    const bodyObj = {
      action,
      ...payload,
      ...(token ? { sessionToken: token } : {}),
    };
    return fetchWithTimeout(
      check.baseUrl,
      {
        method: 'POST',
        // Dùng text/plain để là simple CORS request, tránh preflight OPTIONS trên Apps Script
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(bodyObj),
      },
      timeoutMs
    );
  }

  return {
    get,
    post,
    testConnection: () => get('ping'),
    initDatabase: () => post('initDatabase'),
    checkVersion: () => get('checkVersion'),
    fetchSnapshot: () => get('snapshot'),
    migrateFromJson: (sheetsPayload) => post('migrateFromJson', { sheets: sheetsPayload }),
  };
}
