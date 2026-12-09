<script setup lang="ts">
import { formatXml, isValidXML } from './xml-formatter.service';
import type { UseValidationRule } from '@/composable/validation';

const defaultValue = '';
const indentSize = useStorage<number | null>('xml-formatter:indent-size', 2);
const collapseContent = useStorage('xml-formatter:collapse-content', true);

function transformer(value: string) {
  const size = indentSize.value ?? 2;
  const clampedIndent = Number.isFinite(size) ? Math.min(10, Math.max(0, Math.trunc(size))) : 2;

  return formatXml(value, {
    indentation: ' '.repeat(clampedIndent),
    collapseContent: collapseContent.value,
    lineSeparator: '\n',
  });
}

const rules: UseValidationRule<string>[] = [
  {
    validator: isValidXML,
    message: 'Provided XML is not valid.',
  },
];
</script>

<template>
  <div class="options-bar">
    <n-form-item label="Collapse content" label-placement="left" :show-feedback="false">
      <n-switch v-model:value="collapseContent" />
    </n-form-item>
    <n-form-item label="Indent size" label-placement="left" :show-feedback="false">
      <n-input-number v-model:value="indentSize" :min="0" :max="10" w-100px />
    </n-form-item>
  </div>

  <format-transformer
    input-label="Your XML"
    input-placeholder="Paste your XML here..."
    output-label="Formatted XML"
    output-language="xml"
    :input-validation-rules="rules"
    :transformer="transformer"
    :input-default="defaultValue"
  />
</template>

<style scoped lang="less">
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
