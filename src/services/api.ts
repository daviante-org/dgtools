export interface AuthUser {
  id: string
  email: string
  displayName: string
  avatarUrl?: string
}

export interface AuthMeResponse {
  user: AuthUser
  sessionId: string
  csrfToken: string
}

export interface LogoutResponse {
  ok?: boolean
  endSessionUrl?: string
}

export interface HistoryEntry {
  id: number
  sessionId: string
  toolPath: string
  sensitivity: 'usage_only' | 'full'
  payload?: Record<string, unknown> | null
  payloadBytes?: number
  createdAt: string
}

export interface ToolUsageStat {
  toolPath: string
  count: number
  lastUsedAt: string
}

export interface DailyUsageStat {
  date: string
  count: number
}

export interface HistoryStats {
  totalUses: number
  sessionUses: number
  uniqueToolsUsed: number
  savedSnapshots: number
  activeSessions: number
  topTools: ToolUsageStat[]
  dailyActivity: DailyUsageStat[]
}

export interface SessionSummary {
  id: string
  userAgent: string
  createdAt: string
  lastSeenAt: string
  expiresAt: string
  isCurrent: boolean
}

export interface UserPreferences {
  favorites: string[]
  recentPaths: string[]
  theme?: 'dark' | 'light'
  locale?: string
}

export interface GetHistoryParams {
  scope?: 'session' | 'all'
  limit?: number
  toolPath?: string
}

export interface PostHistoryBody {
  toolPath: string
  payload?: Record<string, unknown>
}

export const SENSITIVE_TOOL_PATHS = new Set<string>([
  '/encryption',
  '/bcrypt',
  '/token-generator',
  '/otp-code-generator',
  '/bip39-generator',
  '/hmac-generator',
  '/rsa-key-pair-generator',
  '/jwt-parser',
  '/password-strength-analyser',
  '/basic-auth-generator',
  '/pdf-signature-checker',
  '/string-obfuscator',
  '/uuid-generator',
  '/ulid-generator',
  '/safelink-decoder',
  '/wifi-qr-code-generator',
  '/hash-text',
]);

export function isSensitiveToolPath(path: string): boolean {
  if (!path) {
    return false;
  }
  const normalized = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return SENSITIVE_TOOL_PATHS.has(normalized);
}

export function getSafeRelativePath(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }
  return trimmed;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token && token.trim().length > 0 ? token : null;
}

export function getCsrfToken(): string | null {
  return csrfToken;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (MUTATING_METHODS.has(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch(path, {
    ...init,
    method,
    headers,
    credentials: 'same-origin',
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code: string | undefined;
    try {
      const data = await response.json();
      if (data && typeof data === 'object') {
        if (typeof data.error === 'string' && data.error) {
          message = data.error;
        }
        else if (typeof data.message === 'string' && data.message) {
          message = data.message;
        }
        if (typeof data.code === 'string') {
          code = data.code;
        }
      }
    }
    catch (_) {
      // Ignore non-JSON error bodies
    }
    throw new ApiError(message, response.status, code);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export interface RuntimeConfig {
  ssoEnabled: boolean
  historyEnabled: boolean
  setupCompleted: boolean
  mode: 'open' | 'sso_mysql'
}

export interface SetupStatusResponse {
  setupCompleted: boolean
  mode: 'open' | 'sso_mysql'
  dataDir?: string
}

export interface SetupTestResponse {
  ok: boolean
  message?: string
  error?: string
  authUrl?: string
  tokenUrl?: string
}

export interface SetupSavePayload {
  setupToken: string
  mode: 'open' | 'sso_mysql'
  appBaseUrl?: string
  mysqlHost?: string
  mysqlPort?: number
  mysqlUser?: string
  mysqlPassword?: string
  mysqlDatabase?: string
  mysqlTls?: string
  autoMigrate?: boolean
  oidcIssuerUrl?: string
  oidcClientId?: string
  oidcClientSecret?: string
  oidcRedirectUrl?: string
  oidcScopes?: string[]
  cookieSecure?: boolean
  sessionTtlHours?: number
  historyMaxPerUser?: number
  historyRetentionDays?: number
}

export interface SetupSaveResponse {
  ok: boolean
  mode: 'open' | 'sso_mysql'
  setupCompleted: boolean
  error?: string
}

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch('/api/config', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      return { ssoEnabled: false, historyEnabled: false, setupCompleted: false, mode: 'open' };
    }
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { ssoEnabled: false, historyEnabled: false, setupCompleted: false, mode: 'open' };
    }
    const data = await response.json();
    const enabled = Boolean(data?.ssoEnabled && data?.historyEnabled);
    return {
      ssoEnabled: enabled,
      historyEnabled: enabled,
      setupCompleted: Boolean(data?.setupCompleted),
      mode: data?.mode === 'sso_mysql' ? 'sso_mysql' : 'open',
    };
  }
  catch (_) {
    return { ssoEnabled: false, historyEnabled: false, setupCompleted: false, mode: 'open' };
  }
  finally {
    clearTimeout(timeout);
  }
}

export async function getSetupStatus(): Promise<SetupStatusResponse> {
  return apiRequest<SetupStatusResponse>('/api/setup/status', { method: 'GET' });
}

export async function testSetupMySQL(payload: {
  setupToken: string
  mysqlHost: string
  mysqlPort: number
  mysqlUser: string
  mysqlPassword: string
  mysqlDatabase: string
  mysqlTls: string
}): Promise<SetupTestResponse> {
  return apiRequest<SetupTestResponse>('/api/setup/test-mysql', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function testSetupOIDC(payload: {
  setupToken: string
  oidcIssuerUrl: string
}): Promise<SetupTestResponse> {
  return apiRequest<SetupTestResponse>('/api/setup/test-oidc', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function saveSetup(payload: SetupSavePayload): Promise<SetupSaveResponse> {
  return apiRequest<SetupSaveResponse>('/api/setup/save', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getMe(): Promise<AuthMeResponse> {
  return apiRequest<AuthMeResponse>('/api/auth/me', { method: 'GET' });
}

export async function logout(): Promise<LogoutResponse> {
  return apiRequest<LogoutResponse>('/api/auth/logout', { method: 'POST' });
}

export async function getHistory(params: GetHistoryParams = {}): Promise<HistoryEntry[]> {
  const query = new URLSearchParams();
  if (params.scope) {
    query.set('scope', params.scope);
  }
  if (typeof params.limit === 'number') {
    query.set('limit', String(params.limit));
  }
  if (params.toolPath) {
    query.set('tool_path', params.toolPath);
  }
  const qs = query.toString();
  const url = qs ? `/api/history?${qs}` : '/api/history';
  const result = await apiRequest<HistoryEntry[] | { entries?: HistoryEntry[] }>(url, { method: 'GET' });
  if (Array.isArray(result)) {
    return result;
  }
  return Array.isArray(result?.entries) ? result.entries : [];
}

export async function getHistoryStats(days = 14): Promise<HistoryStats> {
  return apiRequest<HistoryStats>(`/api/history/stats?days=${encodeURIComponent(String(days))}`, {
    method: 'GET',
  });
}

export async function postHistory(body: PostHistoryBody): Promise<HistoryEntry | null> {
  const result = await apiRequest<HistoryEntry | { entry?: HistoryEntry } | undefined>('/api/history', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!result) {
    return null;
  }
  if ('entry' in result && result.entry) {
    return result.entry;
  }
  return result as HistoryEntry;
}

export async function deleteHistoryEntry(id: number): Promise<void> {
  await apiRequest<void>(`/api/history/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  });
}

export async function clearHistory(params: { scope?: 'session' | 'all'; toolPath?: string } = {}): Promise<{ deleted: number }> {
  const query = new URLSearchParams();
  if (params.scope) {
    query.set('scope', params.scope);
  }
  if (params.toolPath) {
    query.set('tool_path', params.toolPath);
  }
  const qs = query.toString();
  const url = qs ? `/api/history?${qs}` : '/api/history?scope=session';
  const res = await apiRequest<{ deleted?: number } | undefined>(url, { method: 'DELETE' });
  return { deleted: typeof res?.deleted === 'number' ? res.deleted : 0 };
}

export async function clearSessionHistory(): Promise<void> {
  await clearHistory({ scope: 'session' });
}

export async function getSessions(): Promise<SessionSummary[]> {
  const result = await apiRequest<{ sessions?: SessionSummary[] }>('/api/sessions', { method: 'GET' });
  return Array.isArray(result?.sessions) ? result.sessions : [];
}

export async function revokeSession(id: string): Promise<void> {
  await apiRequest<void>(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function getPreferences(): Promise<UserPreferences> {
  return apiRequest<UserPreferences>('/api/preferences', { method: 'GET' });
}

export async function putPreferences(prefs: UserPreferences): Promise<UserPreferences> {
  return apiRequest<UserPreferences>('/api/preferences', {
    method: 'PUT',
    body: JSON.stringify(prefs),
  });
}
