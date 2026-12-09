<script lang="ts" setup>
import { h } from 'vue';
import { type DropdownOption, NIcon } from 'naive-ui';

import { RouterLink, useRoute } from 'vue-router';
import { LayoutGrid, Menu2 } from '@vicons/tabler';
import { IconChartBar, IconHistory, IconLogout, IconUser, IconX } from '@tabler/icons-vue';

import { storeToRefs } from 'pinia';
import MenuLayout from '../components/MenuLayout.vue';
import NavbarButtons from '../components/NavbarButtons.vue';
import { useStyleStore } from '@/stores/style.store';
import { useAuthStore } from '@/stores/auth.store';
import { useHistoryStore } from '@/stores/history.store';
import { config } from '@/config';
import type { ToolCategory } from '@/tools/tools.types';
import { useToolStore } from '@/tools/tools.store';
import CollapsibleToolMenu from '@/components/CollapsibleToolMenu.vue';
import HistoryDrawer from '@/components/HistoryDrawer.vue';

const styleStore = useStyleStore();
const authStore = useAuthStore();
const historyStore = useHistoryStore();
const route = useRoute();
const version = config.app.version;
const commitSha = config.app.lastCommitSha.slice(0, 7);

const { t } = useI18n();

const toolStore = useToolStore();
const { favoriteTools, toolsByCategory, tools: allTools } = storeToRefs(toolStore);

const tools = computed<ToolCategory[]>(() => [
  ...(favoriteTools.value.length > 0 ? [{ name: t('tools.categories.favorite-tools'), components: favoriteTools.value }] : []),
  ...toolsByCategory.value,
]);

const currentTool = computed(() => allTools.value.find(tool => tool.path === route.path));
const isHome = computed(() => route.path === '/');
const isHistoryPage = computed(() => route.path === '/history');

const userInitials = computed(() => {
  const name = authStore.user?.displayName || authStore.user?.email || '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
});

const userMenuOptions = computed<DropdownOption[]>(() => [
  {
    key: 'user-info',
    type: 'render',
    render: () => h('div', { class: 'user-menu-header' }, [
      h('div', { class: 'user-menu-name' }, authStore.user?.displayName || 'Signed in'),
      authStore.user?.email ? h('div', { class: 'user-menu-email' }, authStore.user.email) : null,
    ]),
  },
  {
    key: 'divider',
    type: 'divider',
  },
  {
    key: 'sign-out',
    label: 'Sign out',
    icon: () => h(NIcon, { size: 16, component: IconLogout }),
  },
]);

function handleUserMenuSelect(key: string) {
  if (key === 'sign-out') {
    authStore.signOut();
  }
}

watch(
  () => route.path,
  () => {
    if (styleStore.isSmallScreen) {
      styleStore.isMenuCollapsed = true;
    }
  },
);
</script>

<template>
  <MenuLayout class="menu-layout" :class="{ isSmallScreen: styleStore.isSmallScreen }">
    <template #sider>
      <div class="sider-shell">
        <div class="sider-brand-row">
          <RouterLink to="/" class="brand-lockup" @click="styleStore.isSmallScreen && (styleStore.isMenuCollapsed = true)">
            <div class="brand-emblem" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="26" height="26">
                <defs>
                  <linearGradient id="et-lockup-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#58a6ff" />
                    <stop offset="50%" stop-color="#bc8cff" />
                    <stop offset="100%" stop-color="#ff7b72" />
                  </linearGradient>
                </defs>
                <g transform="translate(40, 40)">
                  <path
                    d="M 18,-22 L -7,-22 Q -18,-22 -18,-11 L -18,11 Q -18,22 -7,22 L 18,22"
                    fill="none"
                    stroke="url(#et-lockup-grad)"
                    stroke-width="5.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <line x1="-18" y1="0" x2="5" y2="0" stroke="#58a6ff" stroke-width="3.6" stroke-linecap="round" />
                  <circle cx="9.5" cy="0" r="4.8" fill="#58a6ff" />
                </g>
              </svg>
            </div>
            <div class="brand-copy">
              <div class="title">
                dgtools
              </div>
              <div class="brand-tag">
                &lt; DAVIANTE.ORG /&gt;
              </div>
            </div>
          </RouterLink>

          <c-button
            v-if="styleStore.isSmallScreen"
            circle
            variant="text"
            size="small"
            class="mobile-sider-close"
            aria-label="Close sidebar"
            @click="styleStore.isMenuCollapsed = true"
          >
            <NIcon size="18" :component="IconX" />
          </c-button>
        </div>

        <div class="sider-quick-nav">
          <RouterLink
            to="/"
            class="overview-link"
            :class="{ active: isHome }"
            @click="styleStore.isSmallScreen && (styleStore.isMenuCollapsed = true)"
          >
            <span flex items-center gap-2.5>
              <NIcon size="17" :component="LayoutGrid" />
              <span>{{ $t('home.categories.allTools') }}</span>
            </span>
            <span class="count-pill">{{ allTools.length }}</span>
          </RouterLink>

          <RouterLink
            v-if="authStore.historyEnabled && authStore.isAuthenticated"
            to="/history"
            class="overview-link mt-1"
            :class="{ active: isHistoryPage }"
            @click="styleStore.isSmallScreen && (styleStore.isMenuCollapsed = true)"
          >
            <span flex items-center gap-2.5>
              <NIcon size="17" :component="IconChartBar" />
              <span>Usage &amp; History</span>
            </span>
          </RouterLink>
        </div>

        <div class="sider-scroll pretty-scrollbar">
          <div v-if="styleStore.isSmallScreen" mb-3 flex flex-col items-center gap-2 px-3>
            <locale-selector w-full />

            <div flex justify-center gap-1>
              <NavbarButtons />
            </div>
          </div>

          <CollapsibleToolMenu :tools-by-category="tools" />
        </div>

        <div class="sider-footer">
          <div class="footer-meta">
            <c-link target="_blank" rel="noopener noreferrer" :href="`https://github.com/daviante-org/dgtools/tree/v${version}`">
              v{{ version }}
            </c-link>
            <template v-if="commitSha && commitSha.length > 0">
              <span op-40>·</span>
              <c-link
                target="_blank"
                rel="noopener noreferrer"
                type="primary"
                :href="`https://github.com/daviante-org/dgtools/tree/${commitSha}`"
              >
                {{ commitSha }}
              </c-link>
            </template>
          </div>
          <c-link target="_blank" rel="noopener noreferrer" href="https://github.com/daviante-org" class="footer-org">
            daviante-org
          </c-link>
        </div>
      </div>
    </template>

    <template #header>
      <div class="app-header">
        <div class="header-left">
          <c-button
            circle
            variant="text"
            size="small"
            :aria-label="$t('home.toggleMenu')"
            @click="styleStore.isMenuCollapsed = !styleStore.isMenuCollapsed"
          >
            <NIcon size="20" :component="Menu2" />
          </c-button>

          <nav v-if="!styleStore.isSmallScreen" class="breadcrumbs" aria-label="Breadcrumb">
            <RouterLink to="/" class="crumb-link" :class="{ current: isHome }">
              DGTools
            </RouterLink>
            <template v-if="currentTool">
              <span class="crumb-sep">/</span>
              <span class="crumb-muted">{{ currentTool.category }}</span>
              <span class="crumb-sep">/</span>
              <span class="crumb-current">{{ currentTool.name }}</span>
            </template>
            <template v-else-if="isHistoryPage">
              <span class="crumb-sep">/</span>
              <span class="crumb-current">Usage &amp; History</span>
            </template>
            <template v-else>
              <span class="crumb-sep">/</span>
              <span class="crumb-muted">{{ $t('home.categories.allTools') }}</span>
            </template>
          </nav>
        </div>

        <div class="header-center">
          <command-palette />
        </div>

        <div class="header-right">
          <c-tooltip tooltip="Runs locally in your browser" position="bottom">
            <span v-if="!styleStore.isSmallScreen" class="local-badge">
              <span class="local-dot" aria-hidden="true" />
              <span>Local</span>
            </span>
          </c-tooltip>

          <c-tooltip v-if="config.app.env === 'development'" :tooltip="$t('home.uiLib')" position="bottom">
            <c-button to="/c-lib" circle variant="text" size="small" :aria-label="$t('home.uiLib')">
              <icon-mdi:brush-variant text-18px />
            </c-button>
          </c-tooltip>

          <locale-selector v-if="!styleStore.isSmallScreen" />

          <div v-if="!styleStore.isSmallScreen" flex items-center gap-1>
            <NavbarButtons />
          </div>

          <template v-if="authStore.isAuthenticated">
            <c-tooltip tooltip="History" position="bottom">
              <c-button
                circle
                variant="text"
                size="small"
                aria-label="Open history"
                @click="historyStore.openDrawer(null)"
              >
                <NIcon size="20" :component="IconHistory" />
              </c-button>
            </c-tooltip>

            <n-dropdown
              trigger="click"
              placement="bottom-end"
              :options="userMenuOptions"
              @select="handleUserMenuSelect"
            >
              <button
                type="button"
                class="user-menu-trigger"
                :aria-label="authStore.user?.displayName || authStore.user?.email || 'Account menu'"
              >
                <span v-if="userInitials" class="user-avatar">{{ userInitials }}</span>
                <NIcon v-else size="16" :component="IconUser" />
                <span v-if="!styleStore.isSmallScreen" class="user-name">
                  {{ authStore.user?.displayName || authStore.user?.email }}
                </span>
              </button>
            </n-dropdown>
          </template>
        </div>
      </div>
    </template>

    <template #content>
      <slot />
    </template>
  </MenuLayout>

  <HistoryDrawer v-if="authStore.isAuthenticated" />
</template>

<style lang="less" scoped>
.sider-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.sider-brand-row {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  flex-shrink: 0;
}

.mobile-sider-close {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
}

.brand-lockup {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 13px 16px;
  text-decoration: none;
  flex-shrink: 0;
  background: linear-gradient(160deg, rgba(88, 166, 255, 0.08) 0%, rgba(188, 140, 255, 0.03) 65%, transparent 100%);

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: linear-gradient(90deg, rgba(88, 166, 255, 0.15) 0%, #58a6ff 22%, #bc8cff 50%, #ff7b72 78%, rgba(255, 123, 114, 0.15) 100%);
  }

  .brand-emblem {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background-color: #0d1117;
    border: 1px solid rgba(88, 166, 255, 0.28);
    transition: transform 0.2s ease, border-color 0.2s ease;
  }

  &:hover .brand-emblem {
    transform: translateY(-1px);
    border-color: rgba(88, 166, 255, 0.55);
  }

  .brand-copy {
    min-width: 0;
  }

  .title {
    font-size: 16px;
    font-weight: 800;
    letter-spacing: -0.01em;
    line-height: 1.2;
    background: linear-gradient(90deg, #58a6ff 0%, #bc8cff 50%, #ff7b72 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .brand-tag {
    margin-top: 2px;
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.18em;
    color: #8b949e;
  }
}

.sider-quick-nav {
  padding: 12px 10px 4px;
  flex-shrink: 0;

  .overview-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    color: inherit;
    transition: background-color 0.15s ease, color 0.15s ease;

    &:hover {
      background-color: rgba(148, 163, 184, 0.12);
    }

    &.active {
      background-color: rgba(88, 166, 255, 0.14);
      color: #58a6ff;
      font-weight: 600;
    }

    .count-pill {
      font-family: var(--font-mono);
      font-size: 11px;
      padding: 1px 6px;
      border-radius: 6px;
      background-color: rgba(148, 163, 184, 0.14);
      color: #8b949e;
    }
  }
}

.sider-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0 16px;
}

.sider-footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  font-size: 11.5px;
  color: #8b949e;
  border-top: 1px solid rgba(148, 163, 184, 0.16);

  .footer-meta {
    display: flex;
    align-items: center;
    gap: 5px;
    font-family: var(--font-mono);
  }

  .footer-org {
    font-weight: 500;
  }
}

.app-header {
  height: 56px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--et-border);
  background-color: var(--et-header-bg);
  color: var(--et-text-1);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);

  @media (max-width: 700px) {
    padding: 0 12px;
    gap: 8px;
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 0;

  @media (max-width: 1080px) {
    flex: 0 0 auto;
  }
}

.header-center {
  flex: 1 1 200px;
  max-width: 380px;
  min-width: 120px;
}

.header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: 0 0 auto;
}

.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;

  @media (max-width: 1080px) {
    display: none;
  }

  .crumb-link {
    text-decoration: none;
    color: var(--et-text-3);
    transition: color 0.15s ease;

    &:hover {
      color: var(--et-primary);
    }

    &.current {
      color: var(--et-text-1);
      font-weight: 600;
    }
  }

  .crumb-sep {
    color: var(--et-text-3);
    opacity: 0.55;
  }

  .crumb-muted {
    color: var(--et-text-3);
  }

  .crumb-current {
    color: var(--et-text-1);
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.local-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--et-mint);
  background-color: var(--et-mint-soft);
  border: 1px solid var(--et-mint-border);
  white-space: nowrap;

  @media (max-width: 1080px) {
    display: none;
  }
}

.local-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.user-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 2px 10px 2px 4px;
  border-radius: 999px;
  border: 1px solid var(--et-border);
  background-color: var(--et-surface);
  color: var(--et-text-1);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover {
    border-color: var(--et-primary-border);
    background-color: var(--et-surface-hover);
  }
}

.user-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  flex-shrink: 0;
}

.user-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<style lang="less">
.user-menu-header {
  padding: 8px 14px 6px;
  max-width: 240px;

  .user-menu-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--et-text-1);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-menu-email {
    margin-top: 2px;
    font-size: 11.5px;
    color: var(--et-text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
