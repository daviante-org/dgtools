<script setup lang="ts">
import _ from 'lodash';
import { Copy, Trash } from '@vicons/tabler';
import { useRoute } from 'vue-router';
import type { UseValidationRule } from '@/composable/validation';
import { useValidation } from '@/composable/validation';
import { useCopy } from '@/composable/copy';
import { useHistoryStore } from '@/stores/history.store';

const props = withDefaults(
  defineProps<{
    transformer?: (v: string) => string
    inputValidationRules?: UseValidationRule<string>[]
    inputLabel?: string
    inputPlaceholder?: string
    inputDefault?: string
    outputLabel?: string
    outputLanguage?: string
  }>(),
  {
    transformer: _.identity,
    inputValidationRules: () => [],
    inputLabel: 'Input',
    inputDefault: '',
    inputPlaceholder: 'Input...',
    outputLabel: 'Output',
    outputLanguage: '',
  },
);

const { transformer, inputValidationRules, inputLabel, outputLabel, outputLanguage, inputPlaceholder, inputDefault }
  = toRefs(props);

const route = useRoute();
const historyStore = useHistoryStore();

const input = ref(inputDefault.value);
const output = computed(() => transformer.value(input.value));

const validation = useValidation({
  source: input,
  rules: inputValidationRules,
});

const { copy, isJustCopied } = useCopy({ source: output, createToast: false });

const isRestoring = ref(false);

function applyPendingRestore(toolPath: string) {
  const payload = historyStore.consumeRestore(toolPath);
  if (payload && typeof payload.input === 'string') {
    isRestoring.value = true;
    input.value = payload.input;
    nextTick(() => {
      isRestoring.value = false;
    });
  }
}

const saveSnapshot = useDebounceFn((toolPath: string, value: string) => {
  if (!value.trim()) {
    return;
  }
  historyStore.recordSnapshot(toolPath, { input: value });
}, 1500);

watch(input, (value) => {
  if (isRestoring.value || !value.trim()) {
    return;
  }
  saveSnapshot(route.path, value);
});

watch(
  [() => route.path, () => historyStore.pendingRestore],
  ([path]) => {
    applyPendingRestore(path);
  },
  { immediate: true },
);
</script>

<template>
  <div class="split-transformer">
    <div class="pane" :class="{ 'has-error': !validation.isValid }">
      <div class="pane-header">
        <span class="pane-title">{{ inputLabel }}</span>
        <div class="pane-actions">
          <span v-if="!validation.isValid" class="error-pill" role="alert">
            {{ validation.message }}
          </span>
          <c-button size="small" :disabled="!input" @click="input = ''">
            <n-icon size="14" :component="Trash" />
            Clear
          </c-button>
        </div>
      </div>

      <div class="pane-editor">
        <textarea
          v-model="input"
          :placeholder="inputPlaceholder"
          data-test-id="input"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          class="flush-textarea pretty-scrollbar"
        />
      </div>
    </div>

    <div class="pane">
      <div class="pane-header">
        <span class="pane-title">{{ outputLabel }}</span>
        <div class="pane-actions">
          <c-button
            size="small"
            :type="output ? 'primary' : 'default'"
            :disabled="!output"
            @click="copy()"
          >
            <n-icon size="14" :component="Copy" />
            {{ isJustCopied ? 'Copied' : 'Copy' }}
          </c-button>
        </div>
      </div>

      <div class="pane-editor pane-editor--output">
        <textarea-copyable
          :value="output"
          :language="outputLanguage"
          copy-placement="none"
          class="flush-output"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.split-transformer {
  flex: 1 1 100% !important;
  max-width: 100% !important;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }
}

.pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: 12px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
  overflow: hidden;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;

  &:focus-within {
    border-color: var(--et-primary);
    box-shadow: 0 0 0 3px var(--et-primary-soft);
  }

  &.has-error {
    border-color: #ff7b72;
  }
}

.pane-header {
  height: 44px;
  padding: 0 12px 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
  border-bottom: 1px solid var(--et-border);
  background-color: var(--et-surface);
}

.pane-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--et-text-2);
  white-space: nowrap;
}

.pane-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.error-pill {
  font-size: 11.5px;
  font-weight: 500;
  color: #ff7b72;
  background-color: rgba(255, 123, 114, 0.12);
  border: 1px solid rgba(255, 123, 114, 0.28);
  padding: 2px 8px;
  border-radius: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pane-editor {
  height: 420px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background-color: var(--et-input);
}

.pane-editor--output {
  background-color: var(--et-pill-bg);
}

.flush-textarea {
  width: 100%;
  height: 100%;
  padding: 14px 16px;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--et-text-1);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.55;
  overflow: auto;

  &::placeholder {
    color: var(--et-text-3);
  }
}

.flush-output {
  height: 100%;

  ::v-deep(.c-card) {
    height: 100%;
    border: none !important;
    border-radius: 0 !important;
    background-color: transparent !important;
    box-shadow: none !important;
    padding: 14px 16px;
    overflow: auto;
  }

  ::v-deep(pre),
  ::v-deep(code) {
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.55;
  }
}
</style>
