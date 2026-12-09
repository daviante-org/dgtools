<script setup lang="ts">
import cronstrue from 'cronstrue';
import { isValidCron } from 'cron-validator';
import { useStyleStore } from '@/stores/style.store';

const CRON_MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

function isCronValid(v: string) {
  const trimmed = v.trim();
  const lower = trimmed.toLowerCase();
  if (lower === '@reboot' || Object.prototype.hasOwnProperty.call(CRON_MACROS, lower)) {
    return true;
  }

  return (
    isValidCron(trimmed, { allowBlankDay: true, alias: true, allowSevenAsSunday: true })
    || isValidCron(trimmed, { allowBlankDay: true, alias: true, allowSevenAsSunday: true, seconds: true })
  );
}

const styleStore = useStyleStore();

const cron = ref('40 * * * *');
const cronstrueConfig = reactive({
  verbose: true,
  dayOfWeekStartIndexZero: true,
  use24HourTimeFormat: true,
  throwExceptionOnParseError: true,
});

const helpers = [
  {
    symbol: '*',
    meaning: 'Any value',
    example: '* * * * *',
    equivalent: 'Every minute',
  },
  {
    symbol: '-',
    meaning: 'Range of values',
    example: '1-10 * * * *',
    equivalent: 'Minutes 1 through 10',
  },
  {
    symbol: ',',
    meaning: 'List of values',
    example: '1,10 * * * *',
    equivalent: 'At minutes 1 and 10',
  },
  {
    symbol: '/',
    meaning: 'Step values',
    example: '*/10 * * * *',
    equivalent: 'Every 10 minutes',
  },
  {
    symbol: '@yearly',
    meaning: 'Once every year at midnight of 1 January',
    example: '@yearly',
    equivalent: '0 0 1 1 *',
  },
  {
    symbol: '@annually',
    meaning: 'Same as @yearly',
    example: '@annually',
    equivalent: '0 0 1 1 *',
  },
  {
    symbol: '@monthly',
    meaning: 'Once a month at midnight on the first day',
    example: '@monthly',
    equivalent: '0 0 1 * *',
  },
  {
    symbol: '@weekly',
    meaning: 'Once a week at midnight on Sunday morning',
    example: '@weekly',
    equivalent: '0 0 * * 0',
  },
  {
    symbol: '@daily',
    meaning: 'Once a day at midnight',
    example: '@daily',
    equivalent: '0 0 * * *',
  },
  {
    symbol: '@midnight',
    meaning: 'Same as @daily',
    example: '@midnight',
    equivalent: '0 0 * * *',
  },
  {
    symbol: '@hourly',
    meaning: 'Once an hour at the beginning of the hour',
    example: '@hourly',
    equivalent: '0 * * * *',
  },
  {
    symbol: '@reboot',
    meaning: 'Run at startup',
    example: '@reboot',
    equivalent: 'At system startup',
  },
];

const cronString = computed(() => {
  const trimmed = cron.value.trim();
  const lower = trimmed.toLowerCase();

  if (lower === '@reboot') {
    return 'At system startup (reboot)';
  }

  if (isCronValid(trimmed)) {
    try {
      const expr = Object.prototype.hasOwnProperty.call(CRON_MACROS, lower) ? CRON_MACROS[lower] : trimmed;
      return cronstrue.toString(expr, cronstrueConfig);
    }
    catch {
      return ' ';
    }
  }
  return ' ';
});

const cronValidationRules = [
  {
    validator: (value: string) => isCronValid(value),
    message: 'This cron is invalid',
  },
];
</script>

<template>
  <c-card title="Cron expression" class="cron-card">
    <div w-full>
      <c-input-text
        v-model:value="cron"
        placeholder="* * * * *"
        :validation-rules="cronValidationRules"
        raw-text
        monospace
        class="cron-input"
      />
    </div>

    <div class="cron-string">
      {{ cronString }}
    </div>

    <div class="toggle-stack">
      <label class="toggle-tile">
        <span class="toggle-label">Verbose</span>
        <n-switch v-model:value="cronstrueConfig.verbose" />
      </label>
      <label class="toggle-tile">
        <span class="toggle-label">Use 24 hour time format</span>
        <n-switch v-model:value="cronstrueConfig.use24HourTimeFormat" />
      </label>
      <label class="toggle-tile">
        <span class="toggle-label">Days start at 0</span>
        <n-switch v-model:value="cronstrueConfig.dayOfWeekStartIndexZero" />
      </label>
    </div>

    <pre class="cron-diagram">┌──────────── [optional] seconds (0 - 59)
│ ┌────────── minute (0 - 59)
│ │ ┌──────── hour (0 - 23)
│ │ │ ┌────── day of month (1 - 31)
│ │ │ │ ┌──── month (1 - 12) OR jan,feb,mar,apr ...
│ │ │ │ │ ┌── day of week (0 - 6, sunday=0) OR sun,mon ...
│ │ │ │ │ │
* * * * * * command</pre>
  </c-card>

  <c-card title="Reference" class="cron-ref-card">
    <div v-if="styleStore.isSmallScreen">
      <c-card v-for="{ symbol, meaning, example, equivalent } in helpers" :key="symbol" mb-3>
        <div>
          Symbol: <code class="code-chip">{{ symbol }}</code>
        </div>
        <div mt-1>
          Meaning: {{ meaning }}
        </div>
        <div mt-1>
          Example: <code class="code-chip">{{ example }}</code>
        </div>
        <div mt-1>
          Equivalent: {{ equivalent }}
        </div>
      </c-card>
    </div>

    <c-table v-else :data="helpers">
      <template #symbol="{ value }">
        <code class="code-chip">{{ value }}</code>
      </template>
      <template #example="{ value }">
        <code class="code-chip">{{ value }}</code>
      </template>
    </c-table>
  </c-card>
</template>

<style lang="less" scoped>
.cron-card {
  gap: 16px;
}

.cron-input {
  ::v-deep(.input-wrapper) {
    min-height: 56px;
  }

  ::v-deep(input) {
    font-size: 26px;
    font-family: var(--font-mono);
    padding: 8px 4px;
    text-align: center;
    letter-spacing: 0.08em;
  }
}

.cron-string {
  text-align: center;
  font-size: 18px;
  font-weight: 600;
  color: var(--et-primary);
  padding: 12px 16px;
  border-radius: 10px;
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
  min-height: 48px;
}

.toggle-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toggle-tile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 8px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  cursor: pointer;
}

.toggle-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.cron-diagram {
  margin: 0;
  overflow-x: auto;
  padding: 14px 16px;
  border-radius: 8px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--et-text-2);
}

.code-chip {
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 5px;
  background-color: var(--et-pill-bg);
  border: 1px solid var(--et-border);
  color: var(--et-text-1);
  white-space: nowrap;
}
</style>
