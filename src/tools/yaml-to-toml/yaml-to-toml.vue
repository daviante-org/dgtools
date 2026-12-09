<script setup lang="ts">
import { stringify as stringifyToml } from 'smol-toml';
import { parse as parseYaml } from 'yaml';
import { withDefaultOnError } from '../../utils/defaults';
import { isNotThrowing } from '@/utils/boolean';
import type { UseValidationRule } from '@/composable/validation';

function isEmptyOrCommentOnlyYaml(value: string): boolean {
  return value.split(/\r?\n/).every((line) => {
    const trimmed = line.trim();
    return trimmed === '' || trimmed.startsWith('#');
  });
}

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

function convertYamlToToml(value: string) {
  if (isEmptyOrCommentOnlyYaml(value)) {
    parseYaml(value, { merge: true });
    return '';
  }
  const parsed = parseYaml(value, { merge: true });
  assertTomlCompatible(parsed, true);
  return stringifyToml(parsed as Record<string, unknown>).trim();
}

function transformer(value: string) {
  return value.trim() === '' ? '' : withDefaultOnError(() => convertYamlToToml(value), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v.trim() === '' || isNotThrowing(() => convertYamlToToml(v)),
    message: 'Provided YAML is not valid or cannot be converted to TOML.',
  },
];
</script>

<template>
  <format-transformer
    input-label="Your YAML"
    input-placeholder="Paste your YAML here..."
    output-label="TOML from your YAML"
    output-language="toml"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
