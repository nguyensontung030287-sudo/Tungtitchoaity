export interface GoogleSheetsApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
  latencyMs: number;
}

export interface GoogleSheetsClientConfig {
  getBaseUrl: () => string;
  getSessionToken?: () => string | null;
  timeoutMs?: number;
}

export interface GoogleSheetsPingData {
  appName: string;
  apiVersion: string;
  spreadsheetName: string;
  sheetCount: number;
  dbVersion: number;
  serverTime: string;
}

export interface GoogleSheetsVersionData {
  dbVersion: number;
  serverTime: string;
}

export interface GoogleSheetsSnapshotData {
  spreadsheetName: string;
  dbVersion: number;
  syncedAt: string;
  tables: Record<string, Record<string, any>[]>;
}

export interface GoogleSheetsMigrationResult {
  totalInserted: number;
  totalSkipped: number;
  report: Record<string, { inserted: number; skipped: number; totalIncoming: number }>;
  dbVersion: number;
}

export interface GoogleSheetsClient {
  get<T = any>(action: string, params?: Record<string, unknown>): Promise<GoogleSheetsApiResponse<T>>;
  post<T = any>(action: string, payload?: Record<string, unknown>): Promise<GoogleSheetsApiResponse<T>>;
  testConnection(): Promise<GoogleSheetsApiResponse<GoogleSheetsPingData>>;
  initDatabase(): Promise<GoogleSheetsApiResponse<any>>;
  checkVersion(): Promise<GoogleSheetsApiResponse<GoogleSheetsVersionData>>;
  fetchSnapshot(): Promise<GoogleSheetsApiResponse<GoogleSheetsSnapshotData>>;
  migrateFromJson(sheetsPayload: Record<string, any[]>): Promise<GoogleSheetsApiResponse<GoogleSheetsMigrationResult>>;
}

export function isValidAppsScriptUrl(url: string): boolean;
export function createGoogleSheetsClient(config: GoogleSheetsClientConfig): GoogleSheetsClient;
