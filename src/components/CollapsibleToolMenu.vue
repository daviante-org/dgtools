<script setup lang="ts">
import { useStorage } from '@vueuse/core';
import { useThemeVars } from 'naive-ui';
import { RouterLink, useRoute } from 'vue-router';
import MenuIconItem from './MenuIconItem.vue';
import type { Tool, ToolCategory } from '@/tools/tools.types';

const props = withDefaults(defineProps<{ toolsByCategory?: ToolCategory[] }>(), { toolsByCategory: () => [] });
const { toolsByCategory } = toRefs(props);
const route = useRoute();

const makeLabel = (tool: Tool) => () => h(RouterLink, { to: tool.path }, { default: () => tool.name });
const makeIcon = (tool: Tool) => () => h(MenuIconItem, { tool });

const collapsedCategories = useStorage<Record<string, boolean>>(
  'menu-tool-option:collapsed-categories',
  {},
  undefined,
  {
    deep: true,
    serializer: {
      read: (v) => {
        if (!v) {
          return {};
        }
        try {
          const parsed = JSON.parse(v);
          return parsed && typeof parsed === 'object' ? parsed : {};
        }
        catch (_) {
          return {};
        }
      },
      write: v => JSON.stringify(v),
    },
  },
);

function toggleCategoryCollapse({ name }: { name: string }) {
  collapsedCategories.value[name] = !collapsedCategories.value[name];
}

const menuOptions = computed(() =>
  toolsByCategory.value.map(({ name, components }) => ({
    name,
    isCollapsed: collapsedCategories.value[name],
    tools: components.map(tool => ({
      label: makeLabel(tool),
      icon: makeIcon(tool),
      key: tool.path,
    })),
  })),
);

const themeVars = useThemeVars();
</script>

<template>
  <div v-for="{ name, tools, isCollapsed } of menuOptions" :key="name" class="category-group">
    <button
      type="button"
      class="category-trigger"
      :aria-expanded="!isCollapsed"
      @click="toggleCategoryCollapse({ name })"
    >
      <span class="category-left">
        <span :class="{ 'rotate-0': isCollapsed, 'rotate-90': !isCollapsed }" class="chevron">
          <icon-mdi-chevron-right />
        </span>
        <span class="category-name">{{ name }}</span>
      </span>
      <span class="category-count">{{ tools.length }}</span>
    </button>

    <n-collapse-transition :show="!isCollapsed">
      <div class="menu-wrapper">
        <n-menu
          class="menu"
          :value="route.path"
          :collapsed-width="64"
          :collapsed-icon-size="20"
          :options="tools"
          :indent="12"
          :default-expand-all="true"
        />
      </div>
    </n-collapse-transition>
  </div>
</template>

<style scoped lang="less">
.category-group {
  margin-top: 10px;
}

.category-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 14px 5px 12px;
  border: none;
  background: transparent;
  color: v-bind('themeVars.textColor3');
  cursor: pointer;
  transition: color 0.15s ease;

  &:hover {
    color: v-bind('themeVars.textColor1');
  }

  .category-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .chevron {
    font-size: 14px;
    line-height: 1;
    opacity: 0.7;
    transition: transform 0.18s ease;
    display: inline-flex;
  }

  .category-name {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .category-count {
    font-family: var(--font-mono);
    font-size: 10.5px;
    opacity: 0.65;
  }
}

.menu-wrapper {
  padding: 2px 8px 0;

  .menu {
    flex: 1;

    ::v-deep(.n-menu-item-content) {
      border-radius: 8px;
      padding-left: 12px !important;
      padding-right: 10px !important;
      font-size: 13px;
    }

    ::v-deep(.n-menu-item-content::before) {
      left: 0;
      right: 0;
      border-radius: 8px;
    }

    ::v-deep(.n-menu-item-content--selected::after) {
      content: '';
      position: absolute;
      left: 0;
      top: 6px;
      bottom: 6px;
      width: 3px;
      border-radius: 0 3px 3px 0;
      background-color: v-bind('themeVars.primaryColor');
    }
  }
}
</style>
