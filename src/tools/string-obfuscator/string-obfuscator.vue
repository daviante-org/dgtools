<script setup lang="ts">
import { useObfuscateString } from './string-obfuscator.model';
import { useCopy } from '@/composable/copy';

const str = ref('');
const keepFirst = ref<number | null>(4);
const keepLast = ref<number | null>(4);
const keepSpace = ref(true);

const isFullyMaskedWarning = computed(() => {
  const codePointLen = Array.from(str.value).length;
  const first = Math.max(0, Math.floor(keepFirst.value ?? 0));
  const last = Math.max(0, Math.floor(keepLast.value ?? 0));
  return codePointLen > 0 && (first > 0 || last > 0) && codePointLen <= first + last;
});

const obfuscatedString = useObfuscateString(str, { keepFirst, keepLast, keepSpace });
const { copy } = useCopy({ source: obfuscatedString });
</script>

<template>
  <c-card>
    <c-input-text v-model:value="str" raw-text placeholder="Enter string to obfuscate" label="String to obfuscate" clearable multiline />

    <div mt-4 flex flex-wrap gap-16px>
      <div>
        <div>Keep first</div>
        <n-input-number v-model:value="keepFirst" :min="0" />
      </div>

      <div>
        <div>Keep last</div>
        <n-input-number v-model:value="keepLast" :min="0" />
      </div>

      <div>
        <div mb-5px>
          Keep&nbsp;spaces
        </div>
        <n-switch v-model:value="keepSpace" />
      </div>
    </div>

    <c-alert v-if="isFullyMaskedWarning" type="warning" mt-4>
      String length is less than or equal to Keep first + Keep last, so all characters were masked to prevent returning the secret in plaintext.
    </c-alert>

    <c-card v-if="obfuscatedString" mt-6 flex items-center justify-between gap-12px font-mono>
      <div break-anywhere text-wrap>
        {{ obfuscatedString }}
      </div>

      <c-button @click="copy()">
        <icon-mdi:content-copy />
      </c-button>
    </c-card>
  </c-card>
</template>
