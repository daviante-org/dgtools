<script setup lang="ts">
import { createToken } from './token-generator.service';
import { useCopy } from '@/composable/copy';
import { useQueryParam } from '@/composable/queryParams';
import { computedRefreshable } from '@/composable/computedRefreshable';

const length = useQueryParam({ name: 'length', defaultValue: 64, min: 1, max: 2048, integer: true });
const withUppercase = useQueryParam({ name: 'uppercase', defaultValue: true });
const withLowercase = useQueryParam({ name: 'lowercase', defaultValue: true });
const withNumbers = useQueryParam({ name: 'numbers', defaultValue: true });
const withSymbols = useQueryParam({ name: 'symbols', defaultValue: false });
const { t } = useI18n();

const hasNoCharset = computed(
  () => !withUppercase.value && !withLowercase.value && !withNumbers.value && !withSymbols.value,
);

const [token, refreshToken] = computedRefreshable(() =>
  createToken({
    length: length.value,
    withUppercase: withUppercase.value,
    withLowercase: withLowercase.value,
    withNumbers: withNumbers.value,
    withSymbols: withSymbols.value,
  }),
);

const { copy } = useCopy({ source: token, text: t('tools.token-generator.copied') });
</script>

<template>
  <div>
    <c-card>
      <div class="charset-grid">
        <label class="toggle-tile">
          <span class="toggle-label">{{ t('tools.token-generator.uppercase') }}</span>
          <n-switch v-model:value="withUppercase" />
        </label>

        <label class="toggle-tile">
          <span class="toggle-label">{{ t('tools.token-generator.lowercase') }}</span>
          <n-switch v-model:value="withLowercase" />
        </label>

        <label class="toggle-tile">
          <span class="toggle-label">{{ t('tools.token-generator.numbers') }}</span>
          <n-switch v-model:value="withNumbers" />
        </label>

        <label class="toggle-tile">
          <span class="toggle-label">{{ t('tools.token-generator.symbols') }}</span>
          <n-switch v-model:value="withSymbols" />
        </label>
      </div>

      <div class="length-row">
        <span class="length-label">{{ t('tools.token-generator.length') }}</span>
        <n-slider v-model:value="length" :step="1" :min="1" :max="512" flex-1 />
        <n-input-number v-model:value="length" :min="1" :max="2048" :step="1" class="length-input" />
      </div>

      <c-alert v-if="hasNoCharset" type="warning" mb-4>
        Enable at least one character set (uppercase, lowercase, numbers, or symbols) to generate a token.
      </c-alert>

      <c-input-text
        v-model:value="token"

        :placeholder="hasNoCharset ? 'Select at least one character type above...' : t('tools.token-generator.tokenPlaceholder')"

        rows="3"
        raw-text readonly autosize multiline monospace
        class="token-display"
      />

      <div mt-5 flex justify-center gap-3>
        <c-button type="primary" :disabled="hasNoCharset" @click="copy()">
          <icon-mdi-content-copy text-15px />
          {{ t('tools.token-generator.button.copy') }}
        </c-button>
        <c-button :disabled="hasNoCharset" @click="refreshToken">
          <icon-mdi-refresh text-16px />
          {{ t('tools.token-generator.button.refresh') }}
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.charset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 18px;

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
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
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--et-primary-border);
  }
}

.toggle-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.length-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.length-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
  white-space: nowrap;
}

.length-input {
  width: 112px;
  flex-shrink: 0;
}

::v-deep(.token-display) {
  textarea {
    text-align: center;
  }
}
</style>
