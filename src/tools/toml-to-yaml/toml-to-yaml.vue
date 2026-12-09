<script setup lang="ts">
import { stringify as stringifyToYaml } from 'yaml';
import { withDefaultOnError } from '../../utils/defaults';
import { isValidToml, parseTomlSafe } from '../toml-to-json/toml.services';
import type { UseValidationRule } from '@/composable/validation';

function transformer(value: string) {
  return value.trim() === '' ? '' : withDefaultOnError(() => stringifyToYaml(parseTomlSafe(value)), '');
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
    output-label="YAML from your TOML"
    output-language="yaml"
    :input-validation-rules="rules"
    :transformer="transformer"
  />
</template>
