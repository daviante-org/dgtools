<script setup lang="ts">
import { IconArrowRight } from '@tabler/icons-vue';
import FavoriteButton from './FavoriteButton.vue';
import type { Tool } from '@/tools/tools.types';

const props = defineProps<{ tool: Tool & { category: string } }>();
const { tool } = toRefs(props);
</script>

<template>
  <router-link :to="tool.path" class="tool-card-link">
    <c-card class="tool-card">
      <div class="card-top">
        <div class="icon-badge">
          <n-icon size="22" :component="tool.icon" />
        </div>

        <div flex items-center gap-6px>
          <span v-if="tool.isNew" class="new-badge">
            {{ $t('toolCard.new') }}
          </span>

          <FavoriteButton :tool="tool" />
        </div>
      </div>

      <div class="card-body">
        <div class="card-title">
          {{ tool.name }}
        </div>

        <div class="card-desc">
          {{ tool.description }}
        </div>
      </div>

      <div class="card-footer">
        <span class="category-tag">{{ tool.category }}</span>
        <span class="open-cue" aria-hidden="true">
          <n-icon size="15" :component="IconArrowRight" />
        </span>
      </div>
    </c-card>
  </router-link>
</template>

<style scoped lang="less">
.tool-card-link {
  text-decoration: none;
  display: block;
  height: 100%;
}

.tool-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px 20px;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--et-primary);
    box-shadow: var(--et-card-hover-shadow);

    .open-cue {
      opacity: 1;
      transform: translateX(0);
    }
  }
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.icon-badge {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
}

.new-badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
}

.card-body {
  flex: 1;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--et-text-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 5px;
}

.card-desc {
  font-size: 13px;
  line-height: 1.5;
  color: var(--et-text-3);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--et-border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.category-tag {
  font-size: 11.5px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 6px;
  color: var(--et-text-3);
  background-color: var(--et-pill-bg);
}

.open-cue {
  display: inline-flex;
  align-items: center;
  color: var(--et-primary);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.18s ease, transform 0.18s ease;
}
</style>
