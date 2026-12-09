<script setup lang="ts">
// Duplicate issue with sub directory

import { addMilliseconds, formatRelative } from 'date-fns';
import { enGB } from 'date-fns/locale';
import { formatMsDuration } from './eta-calculator.service';

const MAX_SAFE_DURATION_MS = 8.64e14;
const MAX_SAFE_DATE_TIMESTAMP = 8.64e15;

const unitCount = ref<number | null>(3 * 62);
const unitPerTimeSpan = ref<number | null>(3);
const timeSpan = ref<number | null>(5);
const timeSpanUnitMultiplier = ref<number | null>(60000);
const startedAt = ref<number | null>(Date.now());

const durationMs = computed(() => {
  if (
    unitCount.value === null
    || unitCount.value <= 0
    || !Number.isFinite(unitCount.value)
    || unitPerTimeSpan.value === null
    || unitPerTimeSpan.value <= 0
    || !Number.isFinite(unitPerTimeSpan.value)
    || timeSpan.value === null
    || timeSpan.value <= 0
    || !Number.isFinite(timeSpan.value)
    || timeSpanUnitMultiplier.value === null
    || timeSpanUnitMultiplier.value <= 0
    || !Number.isFinite(timeSpanUnitMultiplier.value)
  ) {
    return unitCount.value === 0 ? 0 : Number.NaN;
  }

  const timeSpanMs = timeSpan.value * timeSpanUnitMultiplier.value;
  const res = (unitCount.value * timeSpanMs) / unitPerTimeSpan.value;

  return Number.isFinite(res) ? res : Number.NaN;
});

const endAt = computed(() => {
  if (
    startedAt.value === null
    || !Number.isFinite(startedAt.value)
    || !Number.isFinite(durationMs.value)
    || durationMs.value < 0
    || durationMs.value > MAX_SAFE_DURATION_MS
  ) {
    return '';
  }

  const endTimestamp = startedAt.value + durationMs.value;
  if (!Number.isFinite(endTimestamp) || Math.abs(endTimestamp) > MAX_SAFE_DATE_TIMESTAMP) {
    return '';
  }

  try {
    return formatRelative(addMilliseconds(startedAt.value, durationMs.value), Date.now(), { locale: enGB });
  }
  catch {
    return '';
  }
});
</script>

<template>
  <div>
    <div text-justify op-70>
      With a concrete example, if you wash 5 plates in 3 minutes and you have 500 plates to wash, it will take you 5
      hours to wash them all.
    </div>
    <n-divider />
    <div flex gap-2>
      <n-form-item label="Amount of element to consume" :show-feedback="false" flex-1>
        <n-input-number v-model:value="unitCount" :min="1" />
      </n-form-item>
      <n-form-item label="The consumption started at" :show-feedback="false" flex-1>
        <n-date-picker v-model:value="startedAt" type="datetime" />
      </n-form-item>
    </div>

    <p>Amount of unit consumed by time span</p>
    <div flex flex-col items-baseline gap-y-2 md:flex-row>
      <n-input-number v-model:value="unitPerTimeSpan" :min="1" />
      <div flex items-baseline gap-2>
        <span ml-2>in</span>
        <n-input-number v-model:value="timeSpan" min-w-130px :min="1" />
        <c-select
          v-model:value="timeSpanUnitMultiplier"
          min-w-130px
          :options="[
            { label: 'milliseconds', value: 1 },
            { label: 'seconds', value: 1000 },
            { label: 'minutes', value: 1000 * 60 },
            { label: 'hours', value: 1000 * 60 * 60 },
            { label: 'days', value: 1000 * 60 * 60 * 24 },
          ]"
        />
      </div>
    </div>

    <n-divider />
    <c-card mb-2>
      <n-statistic label="Total duration">
        {{ durationMs > MAX_SAFE_DURATION_MS ? '' : formatMsDuration(durationMs) }}
      </n-statistic>
    </c-card>
    <c-card>
      <n-statistic label="It will end ">
        {{ endAt }}
      </n-statistic>
    </c-card>
  </div>
</template>

<style lang="less" scoped>
.n-input-number,
.n-date-picker {
  width: 100%;
}
</style>
