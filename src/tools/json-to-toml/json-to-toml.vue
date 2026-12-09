<script setup lang="ts">
import { stringify as stringifyToml } from 'smol-toml';
import JSON5 from 'json5';
import { withDefaultOnError } from '../../utils/defaults';
import { isNotThrowing } from '@/utils/boolean';
import type { UseValidationRule } from '@/composable/validation';

function assertTomlCompatible(value: unknown, isRoot = false): void {
  if (value === null) {
    throw new Error('TOML does not support null values.');
  }
  if (isRoot && (typeof value !== 'object' || Array.isArray(value))) {
    throw new Error('TOML root must be an object.');
  }
  if (Array.isArray(value)) {
    value.forEach(item => assertTomlCompatible(item, false));
    return;
  }
  if (typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach(val => assertTomlCompatible(val, false));
  }
}

function convertJsonToToml(value: string) {
  const parsed = JSON5.parse(value);
  assertTomlCompatible(parsed, true);
  return stringifyToml(parsed as Record<string, unknown>).trim();
}

function transformer(value: string) {
  return value.trim() === '' ? '' : withDefaultOnError(() => convertJsonToToml(value), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v.trim() === '' || isNotThrowing(() => convertJsonToToml(v)),
    message: 'Provided JSON is not valid or cannot be converted to TOML.',
  },
];
</script>

<template>
  <format-transformer
    input-label="Your JSON"
    input-placeholder="Paste your JSON here..."
    output-label="TOML from your JSON"
    output-language="toml"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
