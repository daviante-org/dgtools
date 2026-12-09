<script setup lang="ts">
import { monotonicFactory } from 'ulid';
import _ from 'lodash';
import { computedRefreshable } from '@/composable/computedRefreshable';
import { useCopy } from '@/composable/copy';

const generateUlid = monotonicFactory();

const amount = useStorage<number | null>('ulid-generator-amount', 1);
const formats = [{ label: 'Raw', value: 'raw' }, { label: 'JSON', value: 'json' }] as const;
const format = useStorage<typeof formats[number]['value']>('ulid-generator-format', formats[0].value);

const [ulids, refreshUlids] = computedRefreshable(() => {
  const safeAmount = Math.min(500, Math.max(1, Math.floor(amount.value ?? 1)));
  const ids = _.times(safeAmount, () => generateUlid());

  if (format.value === 'json') {
    return JSON.stringify(ids, null, 2);
  }

  return ids.join('\n');
});

const { copy } = useCopy({ source: ulids, text: 'ULIDs copied to the clipboard' });
</script>

<template>
  <div flex flex-col justify-center gap-2>
    <div flex items-center>
      <label w-75px> Quantity:</label>
      <n-input-number v-model:value="amount" :min="1" :max="100" flex-1 />
    </div>

    <c-buttons-select v-model:value="format" :options="formats" label="Format: " label-width="75px" />

    <c-card mt-5 flex data-test-id="ulids">
      <pre m-0 m-x-auto>{{ ulids }}</pre>
    </c-card>

    <div flex justify-center gap-2>
      <c-button data-test-id="refresh" @click="refreshUlids()">
        <icon-mdi-refresh text-16px />
        Refresh
      </c-button>
      <c-button type="primary" @click="copy()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </div>
</template>
