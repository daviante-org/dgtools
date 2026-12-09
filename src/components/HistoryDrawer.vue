<script setup lang="ts">
import { h } from 'vue';
import { type DropdownOption, NIcon } from 'naive-ui';
import {
  IconChartBar,
  IconClock,
  IconHistory,
  IconLock,
  IconRotateClockwise,
  IconTrash,
  IconX,
} from '@tabler/icons-vue';
import { formatPayloadPreview, useHistoryStore } from '@/stores/history.store';
import { useToolStore } from '@/tools/tools.store';
import type { HistoryEntry } from '@/services/api';

const historyStore = useHistoryStore();
const toolStore = useToolStore();

const toolsByPath = computed(() => {
  const map = new Map<string, (typeof toolStore.tools)[number]>();
  for (const tool of toolStore.tools) {
    map.set(tool.path, tool);
  }
  return map;
});

const filteredToolName = computed(() => {
  if (!historyStore.toolFilter) {
    return null;
  }
  return toolsByPath.value.get(historyStore.toolFilter)?.name ?? historyStore.toolFilter;
});

watch(
  () => [historyStore.isDrawerOpen, historyStore.toolFilter] as const,
  ([isOpen]) => {
    if (isOpen) {
      historyStore.fetchHistory();
    }
  },
);

function resolveTool(toolPath: string) {
  return toolsByPath.value.get(toolPath);
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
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

function canRestore(entry: HistoryEntry): boolean {
  return entry.sensitivity === 'full' && Boolean(entry.payload);
}

const clearOptions = computed<DropdownOption[]>(() => [
  ...(historyStore.toolFilter
    ? [{
        key: 'clear-tool',
        label: `Clear ${filteredToolName.value} history`,
        icon: () => h(NIcon, { size: 15, component: IconTrash }),
      }]
    : []),
  {
    key: 'clear-session',
    label: 'Clear current session',
    icon: () => h(NIcon, { size: 15, component: IconTrash }),
  },
  {
    key: 'clear-all',
    label: 'Clear all history',
    icon: () => h(NIcon, { size: 15, component: IconTrash }),
  },
]);

function handleClearSelect(key: string) {
  if (key === 'clear-tool' && historyStore.toolFilter) {
    historyStore.clearToolHistory(historyStore.toolFilter);
  }
  else if (key === 'clear-session') {
    historyStore.clearSession();
  }
  else if (key === 'clear-all') {
    historyStore.clearAll();
  }
}
</script>

<template>
  <n-drawer
    v-model:show="historyStore.isDrawerOpen"
    :width="440"
    placement="right"
    class="history-drawer"
  >
    <n-drawer-content title="History" closable :native-scrollbar="false">
      <div class="drawer-controls">
        <div class="scope-toggle" role="tablist" aria-label="History scope">
          <button
            type="button"
            role="tab"
            class="scope-btn"
            :class="{ active: historyStore.scope === 'session' }"
            :aria-selected="historyStore.scope === 'session'"
            @click="historyStore.fetchHistory('session')"
          >
            Current session
          </button>
          <button
            type="button"
            role="tab"
            class="scope-btn"
            :class="{ active: historyStore.scope === 'all' }"
            :aria-selected="historyStore.scope === 'all'"
            @click="historyStore.fetchHistory('all')"
          >
            All sessions
          </button>
        </div>

        <div class="drawer-action-btns">
          <n-dropdown
            trigger="click"
            placement="bottom-end"
            :options="clearOptions"
            @select="handleClearSelect"
          >
            <c-button
              size="small"
              variant="text"
              :disabled="historyStore.isLoading"
            >
              <NIcon size="14" :component="IconTrash" />
              <span>Clear</span>
            </c-button>
          </n-dropdown>

          <c-button
            size="small"
            variant="text"
            to="/history"
            @click="historyStore.isDrawerOpen = false"
          >
            <NIcon size="14" :component="IconChartBar" />
            <span>Dashboard</span>
          </c-button>
        </div>
      </div>

      <div v-if="filteredToolName" class="active-filter-bar">
        <span class="filter-label">
          Filtered by: <strong>{{ filteredToolName }}</strong>
        </span>
        <button
          type="button"
          class="clear-filter-btn"
          aria-label="Show all tools"
          @click="historyStore.fetchHistory(historyStore.scope, null)"
        >
          <NIcon size="13" :component="IconX" />
          <span>All tools</span>
        </button>
      </div>

      <div v-if="historyStore.isLoading" class="drawer-state">
        <n-spin size="small" />
        <span>Loading history...</span>
      </div>

      <div v-else-if="historyStore.entries.length === 0" class="drawer-state drawer-empty">
        <NIcon size="28" :component="IconHistory" class="empty-icon" />
        <p class="empty-title">
          No history yet
        </p>
        <p class="empty-copy">
          Tools you open and transform inputs with will appear here.
        </p>
      </div>

      <ul v-else class="history-list">
        <li v-for="entry in historyStore.entries" :key="entry.id" class="history-item">
          <div class="item-main">
            <div class="item-icon" aria-hidden="true">
              <NIcon size="18" :component="resolveTool(entry.toolPath)?.icon ?? IconClock" />
            </div>

            <div class="item-meta">
              <div class="item-title-row">
                <router-link
                  :to="entry.toolPath"
                  class="item-name"
                  @click="historyStore.isDrawerOpen = false"
                >
                  {{ resolveTool(entry.toolPath)?.name ?? entry.toolPath }}
                </router-link>
                <span v-if="entry.sensitivity === 'usage_only'" class="usage-badge">
                  <NIcon size="11" :component="IconLock" />
                  Usage only
                </span>
              </div>
              <div v-if="canRestore(entry)" class="item-preview">
                {{ formatPayloadPreview(entry.payload) || 'Saved snapshot' }}
              </div>
              <div class="item-time">
                {{ formatTimestamp(entry.createdAt) }}
              </div>
            </div>
          </div>

          <div class="item-actions">
            <c-button
              v-if="canRestore(entry)"
              size="small"
              type="primary"
              @click="historyStore.requestRestore(entry)"
            >
              <NIcon size="14" :component="IconRotateClockwise" />
              Restore
            </c-button>

            <c-button
              circle
              size="small"
              variant="text"
              aria-label="Delete history entry"
              @click="historyStore.deleteEntry(entry.id)"
            >
              <NIcon size="16" :component="IconTrash" />
            </c-button>
          </div>
        </li>
      </ul>
    </n-drawer-content>
  </n-drawer>
</template>

<style lang="less" scoped>
.drawer-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--et-border);
}

.drawer-action-btns {
  display: flex;
  align-items: center;
  gap: 4px;
}

.active-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
  font-size: 12px;
  color: var(--et-text-2);
}

.clear-filter-btn {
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
  padding: 2px 4px;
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
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    color: var(--et-text-1);
  }

  &.active {
    background-color: var(--et-surface);
    color: var(--et-text-1);
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }
}

.drawer-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 48px 16px;
  color: var(--et-text-3);
  text-align: center;
  font-size: 13px;
}

.empty-icon {
  opacity: 0.55;
}

.empty-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--et-text-2);
}

.empty-copy {
  margin: 0;
  max-width: 260px;
  line-height: 1.5;
}

.history-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--et-primary-border);
  }
}

.item-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}

.item-icon {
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

.item-meta {
  min-width: 0;
  flex: 1 1 auto;
}

.item-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--et-text-1);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: var(--et-primary);
  }
}

.item-preview {
  margin-top: 2px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--et-text-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.usage-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
  flex-shrink: 0;
}

.item-time {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--et-text-3);
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
</style>
