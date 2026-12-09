<script setup lang="ts">
import type { PaletteOption } from '../command-palette.types';

const props = withDefaults(defineProps<{ option: PaletteOption; selected?: boolean }>(), {
  selected: false,
});
const emit = defineEmits(['activated']);
const { option } = toRefs(props);

const { selected } = toRefs(props);
</script>

<template>
  <div
    role="option"
    :aria-selected="selected"
    class="palette-option"
    :class="{ selected }"
    @click="() => emit('activated', option)"
  >
    <div v-if="option.icon" class="option-icon">
      <component :is="option.icon" h-18px w-18px />
    </div>

    <div flex-1 overflow-hidden>
      <div class="option-name" truncate>
        {{ option.name }}
      </div>

      <div v-if="option.description" class="option-desc" truncate>
        {{ option.description }}
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.palette-option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 10px;
  border-radius: 10px;
  cursor: pointer;
  overflow: hidden;
  transition: background-color 0.12s ease, color 0.12s ease;

  &:hover,
  &.selected {
    background-color: var(--et-primary-soft);

    .option-name {
      color: var(--et-primary);
    }
  }
}

.option-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background-color: var(--et-pill-bg);
  color: var(--et-primary);
}

.option-name {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--et-text-1);
}

.option-desc {
  font-size: 12px;
  line-height: 1.35;
  color: var(--et-text-3);
}
</style>
