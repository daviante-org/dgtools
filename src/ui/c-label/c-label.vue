<script lang="ts" setup>
import { toRefs } from 'vue';
import type { CLabelProps } from './c-label.types';

const props = withDefaults(defineProps<CLabelProps>(), { label: undefined, labelAlign: 'left', labelFor: undefined, labelPosition: 'top', labelWidth: 'auto' });
const { label, labelAlign, labelFor, labelPosition, labelWidth } = toRefs(props);
</script>

<template>
  <div
    class="c-label"
    :class="{
      'is-top': labelPosition === 'top',
      'is-left': labelPosition === 'left',
    }"
  >
    <label
      v-if="label" :for="labelFor" :style="{ flex: `0 0 ${labelWidth}` }"
      class="c-label-text"
      :class="{
        'text-left': labelAlign === 'left',
        'text-center': labelAlign === 'center',
        'text-right': labelAlign === 'right',
      }"
    >
      {{ label }}
    </label>
    <div class="c-label-content">
      <slot />
    </div>
  </div>
</template>

<style lang="less" scoped>
.c-label {
  display: flex;
  width: 100%;

  &.is-top {
    flex-direction: column;
    align-items: stretch;

    .c-label-text {
      margin-bottom: 6px;
    }
  }

  &.is-left {
    flex-direction: row;
    align-items: center;

    .c-label-text {
      margin-bottom: 0;
    }
  }
}

.c-label-text {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
  padding-right: 12px;
}

.c-label-content {
  flex: 1 1 0;
  min-width: 0;
}
</style>
