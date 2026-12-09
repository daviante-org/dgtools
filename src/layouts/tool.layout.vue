<script lang="ts" setup>
import { useRoute } from 'vue-router';
import { useHead } from '@vueuse/head';
import type { HeadObject } from '@vueuse/head';
import { IconHistory, IconLink } from '@tabler/icons-vue';

import BaseLayout from './base.layout.vue';
import FavoriteButton from '@/components/FavoriteButton.vue';
import ToolGuidePanel from '@/components/ToolGuidePanel.vue';
import type { Tool } from '@/tools/tools.types';
import { useToolStore } from '@/tools/tools.store';
import { useAuthStore } from '@/stores/auth.store';
import { useHistoryStore } from '@/stores/history.store';
import { isSensitiveToolPath } from '@/services/api';
import { useCopy } from '@/composable/copy';

const route = useRoute();
const toolStore = useToolStore();
const authStore = useAuthStore();
const historyStore = useHistoryStore();

const head = computed<HeadObject>(() => ({
  title: `${route.meta.name} - DGTools`,
  meta: [
    {
      name: 'description',
      content: route.meta?.description as string,
    },
    {
      name: 'keywords',
      content: ((route.meta.keywords ?? []) as string[]).join(','),
    },
  ],
}));
useHead(head);
const { t } = useI18n();

const i18nKey = computed<string>(() => route.path.trim().replace(/\//g, ''));
const toolTitle = computed<string>(() => t(`tools.${i18nKey.value}.title`, String(route.meta.name)));
const toolDescription = computed<string>(() => t(`tools.${i18nKey.value}.description`, String(route.meta.description)));
const currentTool = computed(() => toolStore.tools.find(tool => tool.path === route.path));

const { copy: copyLink } = useCopy({ text: 'Link copied to clipboard' });

function handleCopyLink() {
  copyLink(window.location.href);
}

let interactionTimer: ReturnType<typeof setTimeout> | null = null;

function cancelPendingInteraction() {
  if (interactionTimer !== null) {
    clearTimeout(interactionTimer);
    interactionTimer = null;
  }
}

function scheduleToolHistoryLog(toolPath: string, inputValue?: string) {
  if (!authStore.historyEnabled || !authStore.isAuthenticated || !toolPath || toolPath === '/') {
    return;
  }
  cancelPendingInteraction();
  interactionTimer = setTimeout(() => {
    interactionTimer = null;
    if (route.path !== toolPath) {
      return;
    }
    if (historyStore.wasRecentlyRecorded(toolPath, 3500)) {
      return;
    }
    if (isSensitiveToolPath(toolPath)) {
      historyStore.recordUsage(toolPath);
      return;
    }
    if (inputValue && inputValue.trim().length > 0) {
      historyStore.recordSnapshot(toolPath, { input: inputValue });
    }
    else {
      historyStore.recordUsage(toolPath);
    }
  }, 1650);
}

function handleToolInputOrChange(event: Event) {
  if (!event.isTrusted) {
    return;
  }
  const target = event.target as HTMLElement | null;
  if (!target) {
    return;
  }
  // FormatTransformer handles its own debounced full snapshot logging
  if (target.closest('.split-transformer')) {
    return;
  }

  const path = route.path;
  if (isSensitiveToolPath(path)) {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      if (target.type !== 'checkbox' && target.type !== 'radio' && target.type !== 'range' && target.type !== 'file' && !target.value.trim()) {
        return;
      }
    }
    scheduleToolHistoryLog(path);
    return;
  }

  if (target instanceof HTMLTextAreaElement) {
    if (target.readOnly || !target.value.trim()) {
      return;
    }
    scheduleToolHistoryLog(path, target.value);
    return;
  }

  if (target instanceof HTMLInputElement) {
    if (target.readOnly) {
      return;
    }
    if (target.type === 'password') {
      if (target.value.trim()) {
        scheduleToolHistoryLog(path);
      }
      return;
    }
    if (target.type === 'checkbox' || target.type === 'radio' || target.type === 'range' || target.type === 'color' || target.type === 'file') {
      scheduleToolHistoryLog(path);
      return;
    }
    if (!target.value.trim()) {
      return;
    }
    scheduleToolHistoryLog(path, target.value);
    return;
  }

  if (target instanceof HTMLSelectElement) {
    scheduleToolHistoryLog(path);
    return;
  }

  if (target.isContentEditable && target.textContent?.trim()) {
    scheduleToolHistoryLog(path, target.textContent.trim());
  }
}

function handleToolClick(event: MouseEvent) {
  if (!event.isTrusted) {
    return;
  }
  const target = event.target as HTMLElement | null;
  const btn = target?.closest('button');
  if (!btn || btn.closest('.split-transformer')) {
    return;
  }
  const label = (btn.textContent || btn.getAttribute('aria-label') || '').toLowerCase();
  if (label.includes('clear') || label.includes('reset')) {
    return;
  }
  if (label.includes('refresh') || label.includes('generate') || label.includes('start') || label.includes('download') || label.includes('copy')) {
    scheduleToolHistoryLog(route.path);
  }
}

watch(
  () => route.path,
  (path) => {
    cancelPendingInteraction();
    toolStore.recordToolVisit(path);
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  cancelPendingInteraction();
});
</script>

<template>
  <BaseLayout>
    <div class="tool-page-shell">
      <div class="tool-layout">
        <div class="tool-header">
          <div class="header-main">
            <div v-if="currentTool?.icon" class="tool-icon-badge" aria-hidden="true">
              <n-icon size="24" :component="currentTool.icon" />
            </div>

            <div class="header-text">
              <div class="title-row">
                <n-h1 class="tool-title">
                  {{ toolTitle }}
                </n-h1>
                <span v-if="currentTool?.category" class="category-badge">
                  {{ currentTool.category }}
                </span>
              </div>

              <p class="description">
                {{ toolDescription }}
              </p>
            </div>
          </div>

          <div class="header-actions">
            <c-tooltip v-if="authStore.historyEnabled && authStore.isAuthenticated" tooltip="Tool history" position="bottom">
              <c-button
                circle
                variant="text"
                size="small"
                aria-label="Tool history"
                @click="historyStore.openDrawer(route.path)"
              >
                <n-icon size="18" :component="IconHistory" />
              </c-button>
            </c-tooltip>
            <c-tooltip tooltip="Copy link" position="bottom">
              <c-button circle variant="text" size="small" aria-label="Copy link" @click="handleCopyLink">
                <n-icon size="18" :component="IconLink" />
              </c-button>
            </c-tooltip>
            <FavoriteButton :tool="{ name: route.meta.name, path: route.path } as Tool" />
          </div>
        </div>
      </div>

      <div
        class="tool-content"
        @input.capture="handleToolInputOrChange"
        @change.capture="handleToolInputOrChange"
        @click.capture="handleToolClick"
      >
        <slot />
      </div>

      <ToolGuidePanel :tool-path="route.path" :tool-title="toolTitle" />
    </div>
  </BaseLayout>
</template>

<style lang="less" scoped>
.tool-page-shell {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.tool-content {
  width: 100%;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 16px;

  ::v-deep(& > *) {
    flex: 1 1 460px;
    min-width: 0;
  }

  ::v-deep(& > :only-child) {
    flex: 1 1 100%;
    max-width: 100%;
  }

  ::v-deep(& > .split-transformer:only-child) {
    max-width: 100%;
  }

  ::v-deep(& > .c-card) {
    display: flex;
    flex-direction: column;
  }
}

.tool-layout {
  width: 100%;
  margin: 0 0 24px;
  box-sizing: border-box;

  .tool-header {
    padding: 8px 0 22px;
    width: 100%;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid var(--et-border);

    .header-main {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      min-width: 0;
    }

    .tool-icon-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: var(--et-primary);
      background-color: var(--et-primary-soft);
      border: 1px solid var(--et-primary-border);
    }

    .header-text {
      min-width: 0;
    }

    .title-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .tool-title {
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.02em;
      margin: 0;
      line-height: 1.2;
      color: var(--et-text-1);
    }

    .category-badge {
      font-size: 12px;
      font-weight: 500;
      padding: 2px 10px;
      border-radius: 999px;
      color: var(--et-text-3);
      background-color: var(--et-pill-bg);
    }

    .description {
      margin: 6px 0 0;
      font-size: 14px;
      line-height: 1.55;
      color: var(--et-text-3);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
  }
}
</style>
