<script setup lang="ts">
import yaml from 'yaml';
import { useStorage } from '@vueuse/core';
import { formatYaml } from './yaml-models';
import { withDefaultOnError } from '@/utils/defaults';
import { isNotThrowing } from '@/utils/boolean';
import type { UseValidationRule } from '@/composable/validation';

const indentSize = useStorage<number | null>('yaml-prettify:indent-size', 2);
const sortKeys = useStorage('yaml-prettify:sort-keys', false);
const clampedIndentSize = computed(() => {
  const size = indentSize.value ?? 2;
  return Number.isFinite(size) ? Math.min(10, Math.max(1, Math.trunc(size))) : 2;
});

function transformer(value: string) {
  return withDefaultOnError(() => formatYaml({ rawYaml: ref(value), indentSize: clampedIndentSize, sortKeys }), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: v => v.trim() === '' || isNotThrowing(() => yaml.parse(v, { merge: true })),
    message: 'Provided YAML is not valid.',
  },
];
</script>

<template>
  <div class="options-bar">
    <n-form-item label="Sort keys" label-placement="left" :show-feedback="false">
      <n-switch v-model:value="sortKeys" />
    </n-form-item>
    <n-form-item label="Indent size" label-placement="left" :show-feedback="false">
      <n-input-number v-model:value="indentSize" :min="1" :max="10" style="width: 100px" />
    </n-form-item>
  </div>

  <format-transformer
    input-label="Your raw YAML"
    input-placeholder="Paste your raw YAML here..."
    output-label="Prettified YAML"
    output-language="yaml"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>

<style lang="less" scoped>
.options-bar {
  flex: 1 1 100% !important;
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 20px;
}
</style>
