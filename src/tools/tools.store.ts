import { type MaybeRef, get, useDebounceFn, useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import type { Ref } from 'vue';
import _ from 'lodash';
import type { Tool, ToolCategory, ToolWithCategory } from './tools.types';
import { toolsWithCategory } from './index';
import { useAuthStore } from '@/stores/auth.store';
import { getPreferences, putPreferences } from '@/services/api';

export const useToolStore = defineStore('tools', () => {
  const favoriteToolsName = useStorage('favoriteToolsName', []) as Ref<string[]>;
  const recentToolPaths = useStorage<string[]>('dgtools:recent-paths', [], undefined, {
    serializer: {
      read: (v) => {
        if (!v) {
          return [];
        }
        try {
          const parsed = JSON.parse(v);
          return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string').slice(0, 6) : [];
        }
        catch (_) {
          return [];
        }
      },
      write: v => JSON.stringify(v.slice(0, 6)),
    },
  });
  const { t } = useI18n();
  const authStore = useAuthStore();

  let isHydratingPreferences = false;
  let hasHydratedPreferences = false;

  const syncPreferencesToServer = useDebounceFn(async () => {
    if (!authStore.isAuthenticated || isHydratingPreferences) {
      return;
    }
    try {
      await putPreferences({
        favorites: [...favoriteToolsName.value],
        recentPaths: [...recentToolPaths.value].slice(0, 6),
      });
    }
    catch (_) {
      // Best-effort sync; localStorage remains source of fallback
    }
  }, 1000);

  async function hydratePreferences() {
    if (!authStore.isAuthenticated || hasHydratedPreferences) {
      return;
    }
    isHydratingPreferences = true;
    try {
      const prefs = await getPreferences();
      if (Array.isArray(prefs.favorites)) {
        favoriteToolsName.value = prefs.favorites.filter((item): item is string => typeof item === 'string');
      }
      if (Array.isArray(prefs.recentPaths)) {
        recentToolPaths.value = prefs.recentPaths.filter((item): item is string => typeof item === 'string').slice(0, 6);
      }
      hasHydratedPreferences = true;
    }
    catch (_) {
      // Best-effort fallback to localStorage
    }
    finally {
      isHydratingPreferences = false;
    }
  }

  watch(
    () => authStore.isAuthenticated,
    (isAuth) => {
      if (isAuth) {
        hydratePreferences();
      }
      else {
        hasHydratedPreferences = false;
      }
    },
    { immediate: true },
  );

  watch(
    [favoriteToolsName, recentToolPaths],
    () => {
      if (authStore.isAuthenticated && !isHydratingPreferences) {
        syncPreferencesToServer();
      }
    },
    { deep: true },
  );

  const tools = computed<ToolWithCategory[]>(() => toolsWithCategory.map((tool) => {
    const toolI18nKey = tool.path.replace(/\//g, '');

    return ({
      ...tool,
      path: tool.path,
      name: t(`tools.${toolI18nKey}.title`, tool.name),
      description: t(`tools.${toolI18nKey}.description`, tool.description),
      category: t(`tools.categories.${tool.category.toLowerCase()}`, tool.category),
    });
  }));

  const toolsByCategory = computed<ToolCategory[]>(() => {
    return _.chain(tools.value)
      .groupBy('category')
      .map((components, name, path) => ({
        name,
        path,
        components,
      }))
      .value();
  });

  const favoriteTools = computed(() => {
    return favoriteToolsName.value
      .map(favoriteName => tools.value.find(({ name, path }) => name === favoriteName || path === favoriteName))
      .filter(Boolean) as ToolWithCategory[]; // cast because .filter(Boolean) does not remove undefined from type
  });

  const recentTools = computed(() => {
    return recentToolPaths.value
      .map(toolPath => tools.value.find(({ path }) => path === toolPath))
      .filter(Boolean) as ToolWithCategory[];
  });

  function recordToolVisit(path: string) {
    if (!path || path === '/') {
      return;
    }
    const exists = tools.value.some(tool => tool.path === path);
    if (!exists) {
      return;
    }
    recentToolPaths.value = [path, ...recentToolPaths.value.filter(p => p !== path)].slice(0, 6);
  }

  return {
    tools,
    favoriteTools,
    recentTools,
    toolsByCategory,
    newTools: computed(() => tools.value.filter(({ isNew }) => isNew)),
    recordToolVisit,

    addToolToFavorites({ tool }: { tool: MaybeRef<Tool> }) {
      const toolPath = get(tool).path;
      if (toolPath) {
        favoriteToolsName.value.push(toolPath);
      }
    },

    removeToolFromFavorites({ tool }: { tool: MaybeRef<Tool> }) {
      favoriteToolsName.value = favoriteToolsName.value.filter(name => get(tool).name !== name && get(tool).path !== name);
    },

    isToolFavorite({ tool }: { tool: MaybeRef<Tool> }) {
      return favoriteToolsName.value.includes(get(tool).name)
        || favoriteToolsName.value.includes(get(tool).path);
    },

    updateFavoriteTools(newOrder: ToolWithCategory[]) {
      favoriteToolsName.value = newOrder.map(tool => tool.path);
    },
  };
});
