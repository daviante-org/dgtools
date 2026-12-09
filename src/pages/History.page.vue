<script setup lang="ts">
import { useHead } from '@vueuse/head';
import {
  IconActivity,
  IconApps,
  IconClock,
  IconDatabase,
  IconDevices,
  IconExternalLink,
  IconHistory,
  IconLock,
  IconRefresh,
  IconRotateClockwise,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-vue';
import { formatPayloadPreview, useHistoryStore } from '@/stores/history.store';
import { useToolStore } from '@/tools/tools.store';
import type { HistoryEntry } from '@/services/api';

useHead({ title: 'Usage & History - DGTools' });

const historyStore = useHistoryStore();
const toolStore = useToolStore();

const scope = ref<'session' | 'all'>('all');
const selectedTool = ref<string>('__all__');
const searchQuery = ref('');
const pendingClearAction = ref<'session' | 'tool' | 'all' | null>(null);

const toolsByPath = computed(() => {
  const map = new Map<string, (typeof toolStore.tools)[number]>();
  for (const tool of toolStore.tools) {
    map.set(tool.path, tool);
  }
  return map;
});

function resolveTool(toolPath: string) {
  return toolsByPath.value.get(toolPath);
}

const toolFilterOptions = computed(() => {
  const usedPaths = new Set<string>();
  for (const t of historyStore.stats?.topTools ?? []) {
    usedPaths.add(t.toolPath);
  }
  for (const e of historyStore.entries) {
    usedPaths.add(e.toolPath);
  }

  const options = Array.from(usedPaths)
    .map(path => ({
      label: resolveTool(path)?.name ?? path,
      value: path,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return [{ label: 'All tools', value: '__all__' }, ...options];
});

const filteredEntries = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) {
    return historyStore.entries;
  }
  return historyStore.entries.filter((entry) => {
    const toolName = (resolveTool(entry.toolPath)?.name ?? '').toLowerCase();
    const preview = formatPayloadPreview(entry.payload).toLowerCase();
    return toolName.includes(q) || entry.toolPath.toLowerCase().includes(q) || preview.includes(q);
  });
});

const maxDailyCount = computed(() => {
  const counts = (historyStore.stats?.dailyActivity ?? []).map(d => d.count);
  return Math.max(1, ...counts);
});

const maxTopToolCount = computed(() => {
  const counts = (historyStore.stats?.topTools ?? []).map(t => t.count);
  return Math.max(1, ...counts);
});

async function loadAll() {
  const filterPath = selectedTool.value === '__all__' ? null : selectedTool.value;
  await Promise.all([
    historyStore.fetchStats(14),
    historyStore.fetchHistory(scope.value, filterPath),
    historyStore.fetchSessions(),
  ]);
}

onMounted(() => {
  loadAll();
});

watch([scope, selectedTool], () => {
  const filterPath = selectedTool.value === '__all__' ? null : selectedTool.value;
  historyStore.fetchHistory(scope.value, filterPath);
});

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) {
    return 'Just now';
  }
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDayShort(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    return dateStr;
  }
  return `${parts[1]}/${parts[2]}`;
}

function canRestore(entry: HistoryEntry): boolean {
  return entry.sensitivity === 'full' && Boolean(entry.payload);
}

async function confirmClear() {
  const action = pendingClearAction.value;
  pendingClearAction.value = null;
  if (action === 'session') {
    await historyStore.clearSession();
  }
  else if (action === 'all') {
    await historyStore.clearAll();
  }
  else if (action === 'tool' && selectedTool.value !== '__all__') {
    await historyStore.clearToolHistory(selectedTool.value);
  }
  await loadAll();
}

function selectTopTool(toolPath: string) {
  selectedTool.value = selectedTool.value === toolPath ? '__all__' : toolPath;
}

function summarizeUserAgent(ua: string): string {
  if (!ua) {
    return 'Unknown browser';
  }
  return ua.length > 72 ? `${ua.slice(0, 69)}...` : ua;
}
</script>

<template>
  <div class="usage-dashboard">
    <!-- Header Banner -->
    <section class="page-banner">
      <div class="banner-copy">
        <h1 class="banner-title">
          Usage &amp; History
        </h1>
        <p class="banner-subtitle">
          Track tool activity, restore non-sensitive snapshots, and manage active sessions.
        </p>
      </div>

      <div class="banner-actions">
        <template v-if="pendingClearAction">
          <span class="confirm-text">
            {{
              pendingClearAction === 'all'
                ? 'Clear ALL history across every session?'
                : pendingClearAction === 'tool'
                  ? `Clear history for ${resolveTool(selectedTool)?.name ?? selectedTool}?`
                  : 'Clear current session history?'
            }}
          </span>
          <c-button size="small" type="error" @click="confirmClear">
            Confirm clear
          </c-button>
          <c-button size="small" variant="text" @click="pendingClearAction = null">
            Cancel
          </c-button>
        </template>

        <template v-else>
          <c-button size="small" @click="loadAll">
            <n-icon size="15" :component="IconRefresh" />
            <span>Refresh</span>
          </c-button>
          <c-button
            size="small"
            :disabled="(historyStore.stats?.sessionUses ?? 0) === 0"
            @click="pendingClearAction = 'session'"
          >
            <n-icon size="15" :component="IconTrash" />
            <span>Clear session</span>
          </c-button>
          <c-button
            size="small"
            type="error"
            :disabled="(historyStore.stats?.totalUses ?? 0) === 0"
            @click="pendingClearAction = 'all'"
          >
            <n-icon size="15" :component="IconTrash" />
            <span>Clear all</span>
          </c-button>
        </template>
      </div>
    </section>

    <!-- KPI Cards -->
    <section class="kpi-grid" aria-label="Usage summary">
      <div class="kpi-card">
        <div class="kpi-icon">
          <n-icon size="20" :component="IconActivity" />
        </div>
        <div class="kpi-meta">
          <div class="kpi-label">
            Total uses
          </div>
          <div class="kpi-value">
            {{ historyStore.stats?.totalUses ?? 0 }}
          </div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon">
          <n-icon size="20" :component="IconClock" />
        </div>
        <div class="kpi-meta">
          <div class="kpi-label">
            Current session
          </div>
          <div class="kpi-value">
            {{ historyStore.stats?.sessionUses ?? 0 }}
          </div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon">
          <n-icon size="20" :component="IconApps" />
        </div>
        <div class="kpi-meta">
          <div class="kpi-label">
            Unique tools used
          </div>
          <div class="kpi-value">
            {{ historyStore.stats?.uniqueToolsUsed ?? 0 }}
          </div>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon">
          <n-icon size="20" :component="IconDatabase" />
        </div>
        <div class="kpi-meta">
          <div class="kpi-label">
            Saved snapshots
          </div>
          <div class="kpi-value">
            {{ historyStore.stats?.savedSnapshots ?? 0 }}
          </div>
        </div>
      </div>
    </section>

    <!-- Analytics Row -->
    <section class="analytics-grid">
      <!-- 14-Day Activity Chart -->
      <div class="panel-card">
        <div class="card-header">
          <h2 class="card-title">
            Activity (last 14 days)
          </h2>
        </div>

        <div class="chart-wrap">
          <div
            v-for="day in historyStore.stats?.dailyActivity ?? []"
            :key="day.date"
            class="chart-col"
            :title="`${day.date}: ${day.count} use${day.count === 1 ? '' : 's'}`"
          >
            <span class="chart-count">{{ day.count > 0 ? day.count : '' }}</span>
            <div class="chart-bar-track">
              <div
                class="chart-bar-fill"
                :style="{ height: day.count > 0 ? `${Math.max(10, Math.round((day.count / maxDailyCount) * 100))}%` : '2px' }"
                :class="{ empty: day.count === 0 }"
              />
            </div>
            <span class="chart-label">{{ formatDayShort(day.date) }}</span>
          </div>
        </div>
      </div>

      <!-- Most Used Tools -->
      <div class="panel-card">
        <div class="card-header">
          <h2 class="card-title">
            Most used tools
          </h2>
          <button
            v-if="selectedTool !== '__all__'"
            type="button"
            class="reset-filter-link"
            @click="selectedTool = '__all__'"
          >
            <n-icon size="13" :component="IconX" />
            Clear filter
          </button>
        </div>

        <div v-if="(historyStore.stats?.topTools ?? []).length === 0" class="card-empty">
          No tool usage recorded yet.
        </div>

        <ul v-else class="top-tools-list">
          <li v-for="item in historyStore.stats?.topTools ?? []" :key="item.toolPath">
            <button
              type="button"
              class="top-tool-row"
              :class="{ active: selectedTool === item.toolPath }"
              @click="selectTopTool(item.toolPath)"
            >
              <div class="top-tool-info">
                <span class="top-tool-icon">
                  <n-icon size="16" :component="resolveTool(item.toolPath)?.icon ?? IconClock" />
                </span>
                <span class="top-tool-name">{{ resolveTool(item.toolPath)?.name ?? item.toolPath }}</span>
                <span class="top-tool-count">{{ item.count }}</span>
              </div>
              <div class="top-tool-bar-bg">
                <div
                  class="top-tool-bar-fill"
                  :style="{ width: `${Math.max(6, Math.round((item.count / maxTopToolCount) * 100))}%` }"
                />
              </div>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <!-- Full History Log -->
    <section class="panel-card">
      <div class="card-header history-toolbar">
        <div class="toolbar-left">
          <h2 class="card-title">
            History log
          </h2>
          <div class="scope-toggle" role="tablist" aria-label="History scope">
            <button
              type="button"
              role="tab"
              class="scope-btn"
              :class="{ active: scope === 'all' }"
              :aria-selected="scope === 'all'"
              @click="scope = 'all'"
            >
              All sessions
            </button>
            <button
              type="button"
              role="tab"
              class="scope-btn"
              :class="{ active: scope === 'session' }"
              :aria-selected="scope === 'session'"
              @click="scope = 'session'"
            >
              Current session
            </button>
          </div>
        </div>

        <div class="toolbar-right">
          <div class="tool-select-wrap">
            <c-select v-model:value="selectedTool" :options="toolFilterOptions" />
          </div>

          <div class="search-wrap">
            <c-input-text v-model:value="searchQuery" placeholder="Search history..." clearable raw-text>
              <template #prefix>
                <n-icon size="15" :component="IconSearch" mr-1 op-50 />
              </template>
            </c-input-text>
          </div>

          <c-button
            v-if="selectedTool !== '__all__'"
            size="small"
            variant="text"
            @click="pendingClearAction = 'tool'"
          >
            <n-icon size="14" :component="IconTrash" />
            <span>Clear tool</span>
          </c-button>
        </div>
      </div>

      <div v-if="historyStore.isLoading" class="card-empty">
        <n-spin size="small" />
        <span>Loading history...</span>
      </div>

      <div v-else-if="filteredEntries.length === 0" class="card-empty">
        <n-icon size="24" :component="IconHistory" op-50 />
        <span>No matching history entries.</span>
      </div>

      <ul v-else class="entries-list">
        <li v-for="entry in filteredEntries" :key="entry.id" class="entry-row">
          <div class="entry-main">
            <div class="entry-icon" aria-hidden="true">
              <n-icon size="18" :component="resolveTool(entry.toolPath)?.icon ?? IconClock" />
            </div>

            <div class="entry-meta">
              <div class="entry-title-row">
                <router-link :to="entry.toolPath" class="entry-name">
                  {{ resolveTool(entry.toolPath)?.name ?? entry.toolPath }}
                </router-link>
                <span v-if="entry.sensitivity === 'usage_only'" class="badge badge--muted">
                  <n-icon size="11" :component="IconLock" />
                  Usage only
                </span>
                <span v-else class="badge badge--primary">
                  Snapshot
                </span>
                <span class="entry-time" :title="new Date(entry.createdAt).toLocaleString()">
                  {{ formatTimestamp(entry.createdAt) }}
                </span>
              </div>

              <div v-if="canRestore(entry)" class="entry-preview">
                {{ formatPayloadPreview(entry.payload) || 'Saved tool state' }}
              </div>
            </div>
          </div>

          <div class="entry-actions">
            <c-button
              v-if="canRestore(entry)"
              size="small"
              type="primary"
              @click="historyStore.requestRestore(entry)"
            >
              <n-icon size="14" :component="IconRotateClockwise" />
              <span>Restore</span>
            </c-button>

            <c-tooltip tooltip="Open tool" position="top">
              <c-button circle size="small" variant="text" :to="entry.toolPath" aria-label="Open tool">
                <n-icon size="15" :component="IconExternalLink" />
              </c-button>
            </c-tooltip>

            <c-tooltip tooltip="Delete entry" position="top">
              <c-button
                circle
                size="small"
                variant="text"
                aria-label="Delete history entry"
                @click="historyStore.deleteEntry(entry.id)"
              >
                <n-icon size="15" :component="IconTrash" />
              </c-button>
            </c-tooltip>
          </div>
        </li>
      </ul>
    </section>

    <!-- Active Sessions -->
    <section class="panel-card">
      <div class="card-header">
        <h2 class="card-title">
          <n-icon size="16" :component="IconDevices" mr-1.5 />
          Active sessions ({{ historyStore.sessions.length }})
        </h2>
      </div>

      <div v-if="historyStore.sessions.length === 0" class="card-empty">
        No active sessions found.
      </div>

      <ul v-else class="sessions-list">
        <li v-for="sess in historyStore.sessions" :key="sess.id" class="session-row">
          <div class="session-meta">
            <div class="session-title-row">
              <span class="session-ua">{{ summarizeUserAgent(sess.userAgent) }}</span>
              <span v-if="sess.isCurrent" class="badge badge--primary">Current</span>
            </div>
            <div class="session-times">
              Last active {{ formatTimestamp(sess.lastSeenAt) }} · Signed in {{ formatTimestamp(sess.createdAt) }}
            </div>
          </div>

          <c-button
            v-if="!sess.isCurrent"
            size="small"
            variant="text"
            @click="historyStore.revokeUserSession(sess.id)"
          >
            Revoke
          </c-button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped lang="less">
.usage-dashboard {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-radius: 14px;
  background: var(--et-banner-bg);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
}

.banner-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--et-text-1);
}

.banner-subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--et-text-3);
}

.banner-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.confirm-text {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--et-text-1);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 960px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
}

.kpi-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 12px;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
}

.kpi-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
}

.kpi-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--et-text-3);
}

.kpi-value {
  margin-top: 2px;
  font-size: 22px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--et-text-1);
  line-height: 1.1;
}

.analytics-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 16px;

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
}

.panel-card {
  border-radius: 12px;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.card-title {
  margin: 0;
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--et-text-1);
}

.reset-filter-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  color: var(--et-primary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.chart-wrap {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 6px;
  align-items: end;
  height: 168px;
  padding-top: 12px;
}

.chart-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  gap: 6px;
}

.chart-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--et-text-3);
  height: 14px;
}

.chart-bar-track {
  flex: 1 1 auto;
  width: 100%;
  max-width: 24px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-radius: 6px;
  background-color: var(--et-surface-2);
  overflow: hidden;
}

.chart-bar-fill {
  width: 100%;
  border-radius: 4px 4px 0 0;
  background: linear-gradient(180deg, #58a6ff 0%, #388bfd 100%);
  transition: height 0.25s ease;

  &.empty {
    background: var(--et-border);
  }
}

.chart-label {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--et-text-3);
  white-space: nowrap;
}

.top-tools-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.top-tool-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: var(--et-canvas);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover,
  &.active {
    border-color: var(--et-primary);
    background-color: var(--et-primary-soft);
  }
}

.top-tool-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.top-tool-icon {
  color: var(--et-primary);
  display: inline-flex;
  flex-shrink: 0;
}

.top-tool-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--et-text-1);
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-tool-count {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--et-text-2);
}

.top-tool-bar-bg {
  height: 4px;
  width: 100%;
  border-radius: 999px;
  background-color: var(--et-border);
  overflow: hidden;
}

.top-tool-bar-fill {
  height: 100%;
  border-radius: 999px;
  background-color: var(--et-primary);
}

.history-toolbar {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--et-border);
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.scope-toggle {
  display: inline-flex;
  padding: 3px;
  border-radius: 8px;
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
}

.scope-btn {
  border: none;
  background: transparent;
  color: var(--et-text-3);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 6px;
  cursor: pointer;

  &.active {
    background-color: var(--et-surface);
    color: var(--et-text-1);
    font-weight: 600;
  }
}

.tool-select-wrap {
  width: 200px;
}

.search-wrap {
  width: 220px;

  @media (max-width: 600px) {
    width: 100%;
  }
}

.card-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px 16px;
  font-size: 13px;
  color: var(--et-text-3);
}

.entries-list,
.sessions-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.entry-row,
.session-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background-color: var(--et-canvas);
  border: 1px solid var(--et-border);
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--et-primary-border);
  }
}

.entry-main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1 1 auto;
}

.entry-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
}

.entry-meta,
.session-meta {
  min-width: 0;
  flex: 1 1 auto;
}

.entry-title-row,
.session-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.entry-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--et-text-1);
  text-decoration: none;

  &:hover {
    color: var(--et-primary);
  }
}

.entry-time,
.session-times {
  font-size: 12px;
  color: var(--et-text-3);
}

.entry-preview {
  margin-top: 3px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--et-text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.badge--muted {
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
}

.badge--primary {
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
}

.entry-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.session-ua {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-1);
}
</style>
