<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core';
import { generateKeyPair, isValidRsaModulusBits } from './rsa-key-pair-generator.service';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useValidation } from '@/composable/validation';

const bits = ref<number | null>(2048);
const emptyCerts = { publicKeyPem: '', privateKeyPem: '' };
const certs = ref(emptyCerts);
const isGenerating = ref(false);

const { attrs: bitsValidationAttrs } = useValidation({
  source: bits,
  rules: [
    {
      message: 'Bits should be 1024 <= bits <= 8192 and be a multiple of 8',
      validator: value => isValidRsaModulusBits(value),
    },
  ],
});

let currentRunId = 0;
async function refreshCerts() {
  const targetBits = bits.value;
  if (!isValidRsaModulusBits(targetBits)) {
    ++currentRunId;
    certs.value = emptyCerts;
    isGenerating.value = false;
    return;
  }

  const runId = ++currentRunId;
  isGenerating.value = true;
  try {
    const generated = await generateKeyPair({ bits: targetBits });
    if (runId === currentRunId) {
      certs.value = generated;
    }
  }
  catch (_) {
    if (runId === currentRunId) {
      certs.value = emptyCerts;
    }
  }
  finally {
    if (runId === currentRunId) {
      isGenerating.value = false;
    }
  }
}

const debouncedRefresh = useDebounceFn(refreshCerts, 300);

watch(bits, (newBits) => {
  if (!isValidRsaModulusBits(newBits)) {
    ++currentRunId;
    certs.value = emptyCerts;
    isGenerating.value = false;
    return;
  }
  debouncedRefresh();
});

refreshCerts();
</script>

<template>
  <div style="flex: 0 0 100%">
    <div item-style="flex: 1 1 0" mx-auto flex gap-3>
      <n-form-item label="Bits" v-bind="bitsValidationAttrs as any" label-placement="left" label-width="100">
        <n-input-number v-model:value="bits" :min="2048" :max="8192" :step="256" />
      </n-form-item>

      <c-button type="primary" :disabled="!isValidRsaModulusBits(bits) || isGenerating" @click="refreshCerts">
        <icon-mdi-refresh text-16px />
        {{ isGenerating ? 'Generating...' : 'Refresh key-pair' }}
      </c-button>
    </div>

    <div v-if="bits !== null && bits >= 1024 && bits < 2048" mx-auto mt-2>
      <c-alert type="warning">
        RSA keys smaller than 2048 bits are deprecated by NIST SP 800-57 and considered insecure. Use at least 2048 bits.
      </c-alert>
    </div>
  </div>

  <div>
    <h3>Public key</h3>
    <TextareaCopyable :value="certs.publicKeyPem" />
  </div>

  <div>
    <h3>Private key</h3>
    <TextareaCopyable :value="certs.privateKeyPem" />
  </div>
</template>
