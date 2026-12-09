<script setup lang="ts">
import { refDebounced } from '@vueuse/core';
import { evaluateMathExpression } from './math-evaluator.service';
import { withDefaultOnError } from '@/utils/defaults';

const expression = ref('');
const debouncedExpression = refDebounced(expression, 150);

const result = computed(() => withDefaultOnError(() => evaluateMathExpression(debouncedExpression.value), ''));
</script>

<template>
  <div>
    <c-input-text
      v-model:value="expression"
      rows="1"

      placeholder="Your math expression (ex: 2*sqrt(6) )..."

      raw-text autofocus autosize multiline monospace
    />

    <c-card v-if="result !== ''" title="Result " mt-5>
      {{ result }}
    </c-card>
  </div>
</template>
