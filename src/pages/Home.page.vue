<script setup lang="ts">
import { IconBrandGithub, IconChartBar, IconDragDrop, IconSearch } from '@tabler/icons-vue';
import { useHead } from '@vueuse/head';
import { computed, ref } from 'vue';
import Draggable from 'vuedraggable';
import ToolCard from '../components/ToolCard.vue';
import { useToolStore } from '@/tools/tools.store';
import { useAuthStore } from '@/stores/auth.store';

const toolStore = useToolStore();
const authStore = useAuthStore();

useHead({ title: 'DGTools - Developer Utilities' });
const { t } = useI18n();

const favoriteTools = computed(() => toolStore.favoriteTools);
const recentTools = computed(() => toolStore.recentTools);

const selectedCategory = ref<string>('__all__');
const filterQuery = ref('');

const categoryTabs = computed(() => [
  { key: '__all__', label: t('home.categories.allTools'), count: toolStore.tools.length },
  ...(favoriteTools.value.length > 0
    ? [{ key: '__favorites__', label: t('home.categories.favoriteTools'), count: favoriteTools.value.length }]
    : []),
  ...toolStore.toolsByCategory.map(cat => ({
    key: cat.name,
    label: cat.name,
    count: cat.components.length,
  })),
]);

const filteredTools = computed(() => {
  const query = filterQuery.value.trim().toLowerCase();
  let list = toolStore.tools;

  if (selectedCategory.value === '__favorites__') {
    list = favoriteTools.value;
  }
  else if (selectedCategory.value !== '__all__') {
    list = list.filter(tool => tool.category === selectedCategory.value);
  }

  if (!query) {
    return list;
  }

  return list.filter(tool =>
    tool.name.toLowerCase().includes(query)
    || tool.description.toLowerCase().includes(query)
    || tool.category.toLowerCase().includes(query)
    || (tool.keywords ?? []).some(k => k.toLowerCase().includes(query)),
  );
});

const showFavoritesSection = computed(
  () => favoriteTools.value.length > 0 && selectedCategory.value === '__all__' && filterQuery.value.trim() === '',
);

const showRecentsSection = computed(
  () => recentTools.value.length > 0 && selectedCategory.value === '__all__' && filterQuery.value.trim() === '',
);

// Update favorite tools order when drag is finished
function onUpdateFavoriteTools() {
  toolStore.updateFavoriteTools(favoriteTools.value);
}
</script>

<template>
  <div class="dashboard-root">
    <!-- Compact Workspace Header -->
    <section class="workspace-banner">
      <div class="banner-copy">
        <h1 class="banner-title">
          DGTools
        </h1>
        <p class="banner-subtitle">
          Client-side utilities for developers.
        </p>
      </div>

      <div class="banner-actions">
        <div class="stat-chips">
          <span class="stat-chip">{{ toolStore.tools.length }} tools</span>
          <span class="stat-chip">{{ toolStore.toolsByCategory.length }} categories</span>
          <span class="stat-chip stat-chip--mint">Offline ready</span>
        </div>

        <c-button
          v-if="authStore.historyEnabled && authStore.isAuthenticated"
          to="/history"
          size="small"
        >
          <n-icon size="16" :component="IconChartBar" mr-1.5 />
          Usage &amp; History
        </c-button>

        <c-button
          href="https://github.com/daviante-org/dgtools"
          target="_blank"
          rel="noopener noreferrer"
          size="small"
          class="github-btn"
        >
          <n-icon size="16" :component="IconBrandGithub" mr-1.5 />
          GitHub
        </c-button>
      </div>
    </section>

    <!-- Recently Used Strip -->
    <section v-if="showRecentsSection" class="dashboard-section">
      <div class="section-header">
        <h2 class="section-title">
          Recently used
        </h2>
      </div>
      <div class="recent-grid">
        <router-link
          v-for="tool in recentTools"
          :key="tool.path"
          :to="tool.path"
          class="recent-card"
        >
          <span class="recent-icon">
            <n-icon size="18" :component="tool.icon" />
          </span>
          <span class="recent-meta">
            <span class="recent-name">{{ tool.name }}</span>
            <span class="recent-cat">{{ tool.category }}</span>
          </span>
        </router-link>
      </div>
    </section>

    <!-- Pinned Favorites (Draggable) -->
    <transition name="height">
      <section v-if="showFavoritesSection" class="dashboard-section">
        <div class="section-header">
          <h2 class="section-title">
            {{ $t('home.categories.favoriteTools') }}
            <c-tooltip :tooltip="$t('home.categories.favoritesDndToolTip')">
              <n-icon :component="IconDragDrop" size="15" ml-1 op-60 />
            </c-tooltip>
          </h2>
        </div>
        <Draggable
          :list="favoriteTools"
          class="tool-grid"
          ghost-class="ghost-favorites-draggable"
          item-key="name"
          @end="onUpdateFavoriteTools"
        >
          <template #item="{ element: tool }">
            <ToolCard :tool="tool" />
          </template>
        </Draggable>
      </section>
    </transition>

    <!-- Category Filter Bar & Tools Grid -->
    <section class="dashboard-section">
      <div class="filter-bar">
        <div class="category-pills pretty-scrollbar" role="tablist" aria-label="Tool categories">
          <button
            v-for="tab in categoryTabs"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="selectedCategory === tab.key"
            class="cat-pill"
            :class="{ active: selectedCategory === tab.key }"
            @click="selectedCategory = tab.key"
          >
            <span>{{ tab.label }}</span>
            <span class="pill-count">{{ tab.count }}</span>
          </button>
        </div>

        <div class="filter-input-wrap">
          <c-input-text
            v-model:value="filterQuery"
            placeholder="Filter tools..."
            clearable
            raw-text
          >
            <template #prefix>
              <n-icon size="16" :component="IconSearch" mr-1.5 op-50 />
            </template>
          </c-input-text>
        </div>
      </div>

      <div v-if="filteredTools.length > 0" class="tool-grid">
        <ToolCard v-for="tool in filteredTools" :key="tool.path" :tool="tool" />
      </div>

      <c-card v-else class="empty-state">
        No tools found matching "{{ filterQuery }}".
      </c-card>
    </section>
  </div>
</template>

<style scoped lang="less">
.dashboard-root {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.workspace-banner {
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
  gap: 10px;
}

.stat-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.stat-chip {
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 8px;
  color: var(--et-text-2);
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
}

.stat-chip--mint {
  color: var(--et-mint);
  background-color: var(--et-mint-soft);
  border-color: var(--et-mint-border);
}

.dashboard-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  margin: 0;
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--et-text-3);
}

.recent-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 12px;
}

.recent-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  text-decoration: none;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  transition: transform 0.15s ease, border-color 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    border-color: var(--et-primary);
  }
}

.recent-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
}

.recent-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.recent-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--et-text-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-cat {
  font-size: 11.5px;
  color: var(--et-text-3);
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.category-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  flex: 1 1 360px;
}

.cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  color: var(--et-text-2);
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: var(--et-primary-border);
    color: var(--et-text-1);
  }

  &.active {
    color: var(--et-primary);
    background-color: var(--et-primary-soft);
    border-color: var(--et-primary);
  }

  .pill-count {
    font-family: var(--font-mono);
    font-size: 11px;
    opacity: 0.7;
  }
}

.filter-input-wrap {
  width: 240px;
  flex-shrink: 0;

  @media (max-width: 700px) {
    width: 100%;
  }
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 16px;

  @media (min-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (min-width: 1024px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (min-width: 1280px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  @media (min-width: 1600px) {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #64748b;
}

.height-enter-active,
.height-leave-active {
  transition: all 0.35s ease-in-out;
  overflow: hidden;
  max-height: 600px;
}

.height-enter-from,
.height-leave-to {
  max-height: 0;
  overflow: hidden;
  opacity: 0;
}

.ghost-favorites-draggable {
  opacity: 0.45;
  border: 2px dashed #58a6ff;
  border-radius: 12px;
}
</style>
