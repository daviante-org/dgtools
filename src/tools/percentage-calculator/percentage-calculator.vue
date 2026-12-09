<script setup lang="ts">
import _ from 'lodash';

function formatResult(result: number): string {
  if (!Number.isFinite(result) || Number.isNaN(result)) {
    return '';
  }
  return String(Number(result.toPrecision(12)));
}

const percentageX = ref<number | null>(null);
const percentageY = ref<number | null>(null);
const percentageResult = computed(() => {
  if (_.isNil(percentageX.value) || _.isNil(percentageY.value)) {
    return '';
  }
  return formatResult((percentageX.value / 100) * percentageY.value);
});

const numberX = ref<number | null>(null);
const numberY = ref<number | null>(null);
const numberResult = computed(() => {
  if (_.isNil(numberX.value) || _.isNil(numberY.value)) {
    return '';
  }
  return formatResult((100 * numberX.value) / numberY.value);
});

const numberFrom = ref<number | null>(null);
const numberTo = ref<number | null>(null);
const percentageIncreaseDecrease = computed(() => {
  if (_.isNil(numberFrom.value) || _.isNil(numberTo.value)) {
    return '';
  }
  return formatResult(((numberTo.value - numberFrom.value) / numberFrom.value) * 100);
});
</script>

<template>
  <div style="flex: 0 0 100%">
    <div>
      <c-card mb-3>
        <div mb-3 sm:hidden>
          What is
        </div>
        <div flex gap-2>
          <div hidden pt-1 sm:block style="min-width: 48px;">
            What is
          </div>
          <n-input-number v-model:value="percentageX" data-test-id="percentageX" placeholder="X" />
          <div min-w-fit pt-1>
            % of
          </div>
          <n-input-number v-model:value="percentageY" data-test-id="percentageY" placeholder="Y" />
          <input-copyable :value="percentageResult" data-test-id="percentageResult" readonly placeholder="Result" style="max-width: 150px;" />
        </div>
      </c-card>

      <c-card mb-3>
        <div mb-3 sm:hidden>
          X is what percent of Y
        </div>
        <div flex gap-2>
          <n-input-number v-model:value="numberX" data-test-id="numberX" placeholder="X" />
          <div hidden min-w-fit pt-1 sm:block>
            is what percent of
          </div>
          <n-input-number v-model:value="numberY" data-test-id="numberY" placeholder="Y" />
          <input-copyable :value="numberResult" data-test-id="numberResult" readonly placeholder="Result" style="max-width: 150px;" />
        </div>
      </c-card>

      <c-card mb-3>
        <div mb-3>
          What is the percentage increase/decrease
        </div>
        <div flex gap-2>
          <n-input-number v-model:value="numberFrom" data-test-id="numberFrom" placeholder="From" />
          <n-input-number v-model:value="numberTo" data-test-id="numberTo" placeholder="To" />
          <input-copyable :value="percentageIncreaseDecrease" data-test-id="percentageIncreaseDecrease" readonly placeholder="Result" style="max-width: 150px;" />
        </div>
      </c-card>
    </div>
  </div>
</template>
