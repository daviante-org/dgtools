<script setup lang="ts">
import JSON5 from 'json5';
import { convertArrayToCsv } from './json-to-csv.service';
import type { UseValidationRule } from '@/composable/validation';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';

const preventCsvInjection = ref(true);

function isPlainObjectArray(parsed: unknown): parsed is Record<string, unknown>[] {
  return Array.isArray(parsed) && parsed.every(x => x !== null && typeof x === 'object' && !Array.isArray(x));
}

function transformer(value: string) {
  return withDefaultOnError(() => {
    if (value.trim() === '') {
      return '';
    }
    const parsed = JSON5.parse(value);
    if (!isPlainObjectArray(parsed)) {
      return '';
    }
    return convertArrayToCsv({
      array: parsed,
      preventCsvInjection: preventCsvInjection.value,
    });
  }, '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v.trim() === '' || isNotThrowing(() => JSON5.parse(v)),
    message: 'Provided JSON is not valid.',
  },
  {
    validator: (v: string) => {
      if (v.trim() === '') {
        return true;
      }
      try {
        return isPlainObjectArray(JSON5.parse(v));
      }
      catch {
        return true;
      }
    },
    message: 'Provided JSON must be an array of plain objects.',
  },
];
</script>

<template>
  <div important:flex-full important:flex-shrink-0 important:flex-grow-0>
    <div flex justify-center>
      <n-form-item label="Escape spreadsheet formulas (=, +, -, @)" label-placement="left" :show-feedback="false">
        <n-switch v-model:value="preventCsvInjection" />
      </n-form-item>
    </div>
  </div>

  <format-transformer
    input-label="Your raw JSON"
    input-placeholder="Paste your raw JSON here..."
    output-label="CSV version of your JSON"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
