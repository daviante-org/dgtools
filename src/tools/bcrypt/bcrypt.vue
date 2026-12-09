<script setup lang="ts">
import { compare, hash } from 'bcryptjs';
import { useDebounceFn } from '@vueuse/core';
import { useThemeVars } from 'naive-ui';
import { useCopy } from '@/composable/copy';

const themeVars = useThemeVars();

const input = ref('');
const saltCount = ref<number | null>(10);
const hashed = ref('');
const isHashing = ref(false);

const inputByteLength = computed(() => new TextEncoder().encode(input.value).length);
const exceedsBcryptLimit = computed(() => inputByteLength.value > 72);

let hashRequestId = 0;
async function computeHashNow() {
  const currentId = ++hashRequestId;
  const safeRounds = Math.min(16, Math.max(4, Math.floor(saltCount.value ?? 10)));
  isHashing.value = true;
  try {
    const result = await hash(input.value, safeRounds);
    if (currentId === hashRequestId) {
      hashed.value = result;
    }
  }
  catch (_) {
    if (currentId === hashRequestId) {
      hashed.value = '';
    }
  }
  finally {
    if (currentId === hashRequestId) {
      isHashing.value = false;
    }
  }
}

const debouncedComputeHash = useDebounceFn(computeHashNow, 250);

watch([input, saltCount], () => {
  isHashing.value = true;
  debouncedComputeHash();
});

computeHashNow();

const { copy } = useCopy({ source: hashed, text: 'Hashed string copied to the clipboard' });

const compareString = ref('');
const compareHash = ref('');
const compareMatch = ref(false);
const isComparing = ref(false);

const compareByteLength = computed(() => new TextEncoder().encode(compareString.value).length);

let compareRequestId = 0;
const debouncedCompare = useDebounceFn(async () => {
  const currentId = ++compareRequestId;
  const trimmedHash = compareHash.value.trim();
  if (!trimmedHash) {
    compareMatch.value = false;
    isComparing.value = false;
    return;
  }

  isComparing.value = true;
  try {
    const matched = await compare(compareString.value, trimmedHash);
    if (currentId === compareRequestId) {
      compareMatch.value = matched;
    }
  }
  catch (_) {
    if (currentId === compareRequestId) {
      compareMatch.value = false;
    }
  }
  finally {
    if (currentId === compareRequestId) {
      isComparing.value = false;
    }
  }
}, 250);

watch([compareString, compareHash], () => {
  if (!compareHash.value.trim()) {
    ++compareRequestId;
    compareMatch.value = false;
    isComparing.value = false;
    return;
  }
  isComparing.value = true;
  debouncedCompare();
});
</script>

<template>
  <c-card title="Hash">
    <c-alert v-if="exceedsBcryptLimit" type="warning" mb-4 title="72-byte Bcrypt limit exceeded">
      Your input is {{ inputByteLength }} UTF-8 bytes. Bcrypt silently truncates inputs after the first 72 UTF-8 bytes, so any characters beyond byte 72 are ignored.
    </c-alert>

    <c-input-text
      v-model:value="input"
      placeholder="Your string to bcrypt..."
      raw-text
      label="Your string"
      label-position="left"
      label-align="right"
      label-width="120px"
      mb-2
    />
    <n-form-item label="Salt count" label-placement="left" label-width="120" :show-feedback="false" mb-4>
      <n-input-number v-model:value="saltCount" placeholder="Salt rounds (4–16)..." :max="16" :min="4" w-full />
    </n-form-item>

    <c-input-text
      :value="isHashing ? 'Computing bcrypt hash...' : hashed"
      readonly
      raw-text
      text-center
    />

    <div mt-5 flex justify-center>
      <c-button type="primary" :disabled="isHashing || !hashed" @click="copy()">
        <icon-mdi-content-copy text-15px />
        Copy hash
      </c-button>
    </div>
  </c-card>

  <c-card title="Compare string with hash">
    <c-alert v-if="compareByteLength > 72" type="warning" mb-4 title="72-byte Bcrypt limit exceeded">
      Your comparison string is {{ compareByteLength }} UTF-8 bytes. Bcrypt only compares the first 72 UTF-8 bytes.
    </c-alert>

    <n-form label-width="120">
      <n-form-item label="Your string" label-placement="left" :show-feedback="false" mb-2>
        <c-input-text v-model:value="compareString" placeholder="Your string to compare..." raw-text />
      </n-form-item>
      <n-form-item label="Your hash" label-placement="left" :show-feedback="false" mb-2>
        <c-input-text v-model:value="compareHash" placeholder="Your hash to compare..." raw-text />
      </n-form-item>
      <n-form-item label="Do they match?" label-placement="left" :show-feedback="false">
        <div v-if="isComparing" op-70>
          Checking...
        </div>
        <div v-else class="compare-result" :class="{ positive: compareMatch }">
          {{ compareMatch ? 'Yes' : 'No' }}
        </div>
      </n-form-item>
    </n-form>
  </c-card>
</template>

<style lang="less" scoped>
.compare-result {
  color: v-bind('themeVars.errorColor');

  &.positive {
    color: v-bind('themeVars.successColor');
  }
}
</style>
