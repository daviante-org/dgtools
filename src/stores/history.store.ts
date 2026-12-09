import { defineStore } from 'pinia';
import {
  type HistoryEntry,
  type HistoryStats,
  type SessionSummary,
  clearHistory,
  deleteHistoryEntry,
  getHistory,
  getHistoryStats,
  getSessions,
  isSensitiveToolPath,
  postHistory,
  revokeSession,
} from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';

export interface PendingRestore {
  toolPath: string
  payload: Record<string, unknown>
}

const MAX_PAYLOAD_BYTES = 65536;

export function formatPayloadPreview(payload?: Record<string, unknown> | null): string {
  if (!payload || typeof payload !== 'object') {
    return '';
  }
  const values: string[] = [];
  for (const [key, val] of Object.entries(payload)) {
    if (val === undefined || val === null || val === '') {
      continue;
    }
    const text = typeof val === 'string' ? val : JSON.stringify(val);
    const compact = text.replace(/\s+/g, ' ').trim();
    if (compact) {
      values.push(key === 'input' ? compact : `${key}: ${compact}`);
    }
    if (values.length >= 2) {
      break;
    }
  }
  const joined = values.join(' · ');
  return joined.length > 110 ? `${joined.slice(0, 107)}...` : joined;
}

export const useHistoryStore = defineStore('history', () => {
  const authStore = useAuthStore();

  const entries = ref<HistoryEntry[]>([]);
  const toolEntries = ref<HistoryEntry[]>([]);
  const activeToolPath = ref<string | null>(null);
  const scope = ref<'session' | 'all'>('session');
  const toolFilter = ref<string | null>(null);
  const isDrawerOpen = ref(false);
  const isLoading = ref(false);
  const isToolLoading = ref(false);
  const stats = ref<HistoryStats | null>(null);
  const isStatsLoading = ref(false);
  const sessions = ref<SessionSummary[]>([]);
  const pendingRestore = ref<PendingRestore | null>(null);
  const recentRecordMap = new Map<string, { sig: string; at: number }>();

  function wasRecentlyRecorded(toolPath: string, windowMs = 3500): boolean {
    const prev = recentRecordMap.get(toolPath);
    if (!prev) {
      return false;
    }
    return Date.now() - prev.at < windowMs;
  }

  async function fetchHistory(nextScope?: 'session' | 'all', nextToolFilter?: string | null): Promise<void> {
    if (nextScope) {
      scope.value = nextScope;
    }
    if (nextToolFilter !== undefined) {
      toolFilter.value = nextToolFilter;
    }

    if (!authStore.historyEnabled || !authStore.isAuthenticated) {
      entries.value = [];
      return;
    }

    isLoading.value = true;
    try {
      entries.value = await getHistory({
        scope: scope.value,
        limit: 150,
        toolPath: toolFilter.value ?? undefined,
      });
    }
    catch (_) {
      // Fail silently to avoid disrupting tool workflows
    }
    finally {
      isLoading.value = false;
    }
  }

  async function fetchToolHistory(toolPath: string, limit = 15): Promise<void> {
    activeToolPath.value = toolPath;
    if (!authStore.historyEnabled || !authStore.isAuthenticated || !toolPath || toolPath === '/') {
      toolEntries.value = [];
      return;
    }

    isToolLoading.value = true;
    try {
      toolEntries.value = await getHistory({
        scope: 'all',
        toolPath,
        limit,
      });
    }
    catch (_) {
      toolEntries.value = [];
    }
    finally {
      isToolLoading.value = false;
    }
  }

  async function fetchStats(days = 14): Promise<void> {
    if (!authStore.historyEnabled || !authStore.isAuthenticated) {
      stats.value = null;
      return;
    }

    isStatsLoading.value = true;
    try {
      stats.value = await getHistoryStats(days);
    }
    catch (_) {
      // Fail silently
    }
    finally {
      isStatsLoading.value = false;
    }
  }

  async function fetchSessions(): Promise<void> {
    if (!authStore.historyEnabled || !authStore.isAuthenticated) {
      sessions.value = [];
      return;
    }
    try {
      sessions.value = await getSessions();
    }
    catch (_) {
      sessions.value = [];
    }
  }

  async function revokeUserSession(id: string): Promise<void> {
    await revokeSession(id);
    sessions.value = sessions.value.filter(s => s.id !== id);
    if (stats.value) {
      stats.value = {
        ...stats.value,
        activeSessions: Math.max(0, stats.value.activeSessions - 1),
      };
    }
  }

  function openDrawer(forToolPath: string | null = null): void {
    toolFilter.value = forToolPath;
    if (forToolPath) {
      scope.value = 'all';
    }
    isDrawerOpen.value = true;
  }

  async function recordUsage(toolPath: string): Promise<void> {
    if (!authStore.historyEnabled || !authStore.isAuthenticated || !toolPath || toolPath === '/') {
      return;
    }

    const now = Date.now();
    const prev = recentRecordMap.get(toolPath);
    if (prev && prev.sig === '__usage__' && now - prev.at < 2000) {
      return;
    }
    recentRecordMap.set(toolPath, { sig: '__usage__', at: now });

    try {
      await postHistory({ toolPath });
      if (activeToolPath.value === toolPath) {
        await fetchToolHistory(toolPath);
      }
    }
    catch (_) {
      // Silent best-effort telemetry
    }
  }

  async function recordSnapshot(toolPath: string, payload: Record<string, unknown>): Promise<void> {
    if (!authStore.historyEnabled || !authStore.isAuthenticated || !toolPath || toolPath === '/') {
      return;
    }

    if (isSensitiveToolPath(toolPath)) {
      await recordUsage(toolPath);
      return;
    }

    try {
      const serialized = JSON.stringify(payload);
      const byteSize = new TextEncoder().encode(serialized).length;
      if (byteSize > MAX_PAYLOAD_BYTES) {
        return;
      }

      const now = Date.now();
      const prev = recentRecordMap.get(toolPath);
      if (prev && prev.sig === serialized && now - prev.at < 5000) {
        return;
      }
      recentRecordMap.set(toolPath, { sig: serialized, at: now });

      await postHistory({ toolPath, payload });
      if (activeToolPath.value === toolPath) {
        await fetchToolHistory(toolPath);
      }
    }
    catch (_) {
      // Silent best-effort snapshot persistence
    }
  }

  async function deleteEntry(id: number): Promise<void> {
    try {
      await deleteHistoryEntry(id);
      entries.value = entries.value.filter(entry => entry.id !== id);
      toolEntries.value = toolEntries.value.filter(entry => entry.id !== id);
      if (stats.value) {
        void fetchStats();
      }
    }
    catch (_) {
      // Ignore deletion errors
    }
  }

  async function clearSession(): Promise<void> {
    try {
      await clearHistory({ scope: 'session' });
      if (scope.value === 'session') {
        entries.value = [];
      }
      else if (authStore.sessionId) {
        entries.value = entries.value.filter(entry => entry.sessionId !== authStore.sessionId);
      }
      else {
        await fetchHistory();
      }
      if (activeToolPath.value) {
        await fetchToolHistory(activeToolPath.value);
      }
      if (stats.value) {
        await fetchStats();
      }
    }
    catch (_) {
      // Ignore clear errors
    }
  }

  async function clearAll(): Promise<void> {
    try {
      await clearHistory({ scope: 'all' });
      entries.value = [];
      toolEntries.value = [];
      if (stats.value) {
        await fetchStats();
      }
    }
    catch (_) {
      // Ignore clear errors
    }
  }

  async function clearToolHistory(toolPath: string): Promise<void> {
    try {
      await clearHistory({ scope: 'all', toolPath });
      entries.value = entries.value.filter(entry => entry.toolPath !== toolPath);
      if (activeToolPath.value === toolPath) {
        toolEntries.value = [];
      }
      if (stats.value) {
        await fetchStats();
      }
    }
    catch (_) {
      // Ignore clear errors
    }
  }

  async function requestRestore(entry: HistoryEntry): Promise<void> {
    if (entry.sensitivity !== 'full' || !entry.payload) {
      return;
    }

    pendingRestore.value = {
      toolPath: entry.toolPath,
      payload: entry.payload,
    };
    isDrawerOpen.value = false;

    const { default: router } = await import('@/router');
    if (router.currentRoute.value.path !== entry.toolPath) {
      await router.push(entry.toolPath);
    }
  }

  function consumeRestore(toolPath: string): Record<string, unknown> | null {
    if (!pendingRestore.value || pendingRestore.value.toolPath !== toolPath) {
      return null;
    }
    const payload = pendingRestore.value.payload;
    pendingRestore.value = null;
    return payload;
  }

  return {
    entries,
    toolEntries,
    activeToolPath,
    scope,
    toolFilter,
    isDrawerOpen,
    isLoading,
    isToolLoading,
    stats,
    isStatsLoading,
    sessions,
    pendingRestore,
    fetchHistory,
    fetchToolHistory,
    fetchStats,
    fetchSessions,
    revokeUserSession,
    openDrawer,
    wasRecentlyRecorded,
    recordUsage,
    recordSnapshot,
    deleteEntry,
    clearSession,
    clearAll,
    clearToolHistory,
    requestRestore,
    consumeRestore,
  };
});
