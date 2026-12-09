<script setup lang="ts">
import { withDefaultOnError } from '../../utils/defaults';
import { isValidToml, parseTomlSafe } from './toml.services';
import type { UseValidationRule } from '@/composable/validation';

function replaceBigInt(_key: string, value: unknown) {
  if (typeof value === 'bigint') {
    const asNumber = Number(value);
    return Number.isSafeInteger(asNumber) ? asNumber : value.toString();
  }
  return value;
}

function transformer(value: string) {
  return value.trim() === '' ? '' : withDefaultOnError(() => JSON.stringify(parseTomlSafe(value), replaceBigInt, 3), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: isValidToml,
    message: 'Provided TOML is not valid.',
  },
];
</script>

<template>
  <format-transformer
    input-label="Your TOML"
    input-placeholder="Paste your TOML here..."
    output-label="JSON from your TOML"
    output-language="json"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
