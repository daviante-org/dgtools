<script setup lang="ts">
import JSON5 from 'json5';
import { useStorage } from '@vueuse/core';
import { formatJson } from './json.models';
import { withDefaultOnError } from '@/utils/defaults';
import { isNotThrowing } from '@/utils/boolean';
import type { UseValidationRule } from '@/composable/validation';

const indentSize = useStorage<number | null>('json-prettify:indent-size', 3);
const sortKeys = useStorage('json-prettify:sort-keys', true);
const clampedIndentSize = computed(() => {
  const size = indentSize.value ?? 3;
  return Number.isFinite(size) ? Math.min(10, Math.max(0, Math.trunc(size))) : 3;
});

function transformer(value: string) {
  return withDefaultOnError(() => formatJson({ rawJson: ref(value), indentSize: clampedIndentSize, sortKeys }), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: v => v === '' || isNotThrowing(() => JSON5.parse(v)),
    message: 'Provided JSON is not valid.',
  },
];
</script>

<template>
  <div class="options-bar">
    <n-form-item label="Sort keys" label-placement="left" :show-feedback="false">
      <n-switch v-model:value="sortKeys" />
    </n-form-item>
    <n-form-item label="Indent size" label-placement="left" :show-feedback="false">
      <n-input-number v-model:value="indentSize" :min="0" :max="10" style="width: 100px" />
    </n-form-item>
  </div>

  <format-transformer
    input-label="Your raw JSON"
    input-placeholder="Paste your raw JSON here..."
    input-default=""
    output-label="Prettified JSON"
    output-language="json"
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
