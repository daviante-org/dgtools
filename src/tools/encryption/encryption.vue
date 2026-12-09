<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core';
import { Copy } from '@vicons/tabler';
import {
  ENCRYPTION_ALGO_OPTIONS,
  type EncryptionAlgo,
  decryptText,
  encryptText,
} from './encryption.service';
import { useCopy } from '@/composable/copy';

const cypherInput = ref('');
const cypherAlgo = ref<EncryptionAlgo>('AES-256-GCM');
const cypherSecret = ref('');
const cypherOutput = ref('');
const cypherError = ref('');
const isEncrypting = ref(false);

let encryptRunId = 0;
const runEncrypt = useDebounceFn(async () => {
  const currentRun = ++encryptRunId;
  cypherError.value = '';

  if (!cypherSecret.value || !cypherInput.value) {
    cypherOutput.value = '';
    isEncrypting.value = false;
    return;
  }

  isEncrypting.value = true;
  try {
    const result = await encryptText({
      text: cypherInput.value,
      passphrase: cypherSecret.value,
      algo: cypherAlgo.value,
    });
    if (currentRun === encryptRunId) {
      cypherOutput.value = result;
    }
  }
  catch (error) {
    if (currentRun === encryptRunId) {
      cypherOutput.value = '';
      cypherError.value = error instanceof Error ? error.message : 'Unable to encrypt your text';
    }
  }
  finally {
    if (currentRun === encryptRunId) {
      isEncrypting.value = false;
    }
  }
}, 250);

watch([cypherInput, cypherSecret, cypherAlgo], () => {
  if (!cypherSecret.value || !cypherInput.value) {
    ++encryptRunId;
    cypherOutput.value = '';
    cypherError.value = '';
    isEncrypting.value = false;
    return;
  }
  runEncrypt();
});

const decryptInput = ref('');
const decryptAlgo = ref<EncryptionAlgo>('AES-256-GCM');
const decryptSecret = ref('');
const decryptOutput = ref('');
const decryptError = ref('');
const isDecrypting = ref(false);

let decryptRunId = 0;
const runDecrypt = useDebounceFn(async () => {
  const currentRun = ++decryptRunId;
  decryptError.value = '';

  if (!decryptSecret.value || !decryptInput.value.trim()) {
    decryptOutput.value = '';
    isDecrypting.value = false;
    return;
  }

  isDecrypting.value = true;
  try {
    const result = await decryptText({
      ciphertext: decryptInput.value,
      passphrase: decryptSecret.value,
      algo: decryptAlgo.value,
    });
    if (currentRun === decryptRunId) {
      decryptOutput.value = result;
    }
  }
  catch (error) {
    if (currentRun === decryptRunId) {
      decryptOutput.value = '';
      decryptError.value = error instanceof Error ? error.message : 'Unable to decrypt your text';
    }
  }
  finally {
    if (currentRun === decryptRunId) {
      isDecrypting.value = false;
    }
  }
}, 250);

watch([decryptInput, decryptSecret, decryptAlgo], () => {
  if (!decryptSecret.value || !decryptInput.value.trim()) {
    ++decryptRunId;
    decryptOutput.value = '';
    decryptError.value = '';
    isDecrypting.value = false;
    return;
  }
  runDecrypt();
});
const { copy: copyEncrypted, isJustCopied: isEncryptedCopied } = useCopy({ source: cypherOutput, createToast: false });
const { copy: copyDecrypted, isJustCopied: isDecryptedCopied } = useCopy({ source: decryptOutput, createToast: false });
</script>

<template>
  <c-card title="Encrypt" class="crypto-card">
    <c-alert v-if="cypherAlgo !== 'AES-256-GCM'" type="warning" mb-4 title="Legacy unauthenticated cipher">
      {{ cypherAlgo }} uses legacy CryptoJS OpenSSL MD5 key derivation (EVP_BytesToKey) without ciphertext authentication. Prefer AES-256-GCM (PBKDF2-SHA256) for all new data.
    </c-alert>

    <div class="controls-grid">
      <c-input-text
        v-model:value="cypherSecret"
        label="Passphrase"
        placeholder="Enter a strong passphrase..."
        type="password"
        raw-text
        clearable
      />

      <c-select
        v-model:value="cypherAlgo"
        label="Algorithm"
        :options="ENCRYPTION_ALGO_OPTIONS"
      />
    </div>

    <c-input-text
      v-model:value="cypherInput"
      label="Plaintext"
      placeholder="Text to encrypt..."
      rows="4"
      raw-text
      multiline
      monospace
      class="fixed-area"
    />

    <c-alert v-if="cypherError" type="error" mt-4 title="Error while encrypting">
      {{ cypherError }}
    </c-alert>
    <div v-else class="output-block">
      <div class="output-header">
        <span class="output-label">Encrypted output</span>
        <c-button size="small" :type="cypherOutput ? 'primary' : 'default'" :disabled="!cypherOutput" @click="copyEncrypted()">
          <n-icon size="14" :component="Copy" />
          {{ isEncryptedCopied ? 'Copied' : 'Copy' }}
        </c-button>
      </div>
      <c-input-text
        :value="cypherOutput"
        rows="4"
        :placeholder="!cypherSecret ? 'Enter a passphrase above to encrypt...' : (isEncrypting ? 'Deriving key and encrypting...' : 'Encrypted output')"
        multiline
        monospace
        raw-text
        readonly
        class="fixed-area"
      />
    </div>
  </c-card>

  <c-card title="Decrypt" class="crypto-card">
    <c-alert v-if="decryptAlgo !== 'AES-256-GCM'" type="warning" mb-4 title="Legacy unauthenticated cipher">
      {{ decryptAlgo }} lacks integrity protection and uses legacy MD5 key derivation. Only use it to decrypt existing legacy payloads.
    </c-alert>

    <div class="controls-grid">
      <c-input-text
        v-model:value="decryptSecret"
        label="Passphrase"
        placeholder="Enter a strong passphrase..."
        type="password"
        clearable
        raw-text
      />

      <c-select
        v-model:value="decryptAlgo"
        label="Algorithm"
        :options="ENCRYPTION_ALGO_OPTIONS"
      />
    </div>

    <c-input-text
      v-model:value="decryptInput"
      label="Ciphertext"
      placeholder="Paste ciphertext (e.g. v1:...)"
      rows="4"
      multiline
      raw-text
      monospace
      class="fixed-area"
    />

    <c-alert v-if="decryptError" type="error" mt-4 title="Error while decrypting">
      {{ decryptError }}
    </c-alert>
    <div v-else class="output-block">
      <div class="output-header">
        <span class="output-label">Decrypted output</span>
        <c-button size="small" :type="decryptOutput ? 'primary' : 'default'" :disabled="!decryptOutput" @click="copyDecrypted()">
          <n-icon size="14" :component="Copy" />
          {{ isDecryptedCopied ? 'Copied' : 'Copy' }}
        </c-button>
      </div>
      <c-input-text
        :value="decryptOutput"
        :placeholder="!decryptSecret ? 'Enter your passphrase above to decrypt...' : (isDecrypting ? 'Deriving key and decrypting...' : 'Decrypted plaintext')"
        rows="4"
        multiline
        monospace
        readonly
        raw-text
        class="fixed-area"
      />
    </div>
  </c-card>
</template>

<style scoped lang="less">
.crypto-card {
  gap: 16px;

  ::v-deep(.c-card-title) {
    margin-bottom: 2px;
  }
}

.controls-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
}

.output-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.output-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.output-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.fixed-area {
  ::v-deep(.input-wrapper) {
    height: 112px;
  }
}
</style>
