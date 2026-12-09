<script setup lang="ts">
import type { DigestEncoding } from '../hash-text/hash-text.service';
import {
  type HmacAlgoName,
  type KeyEncoding,
  computeHmac,
  hmacAlgos,
  isValidKeyForEncoding,
} from './hmac-generator.service';
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';

const plainText = ref('');
const secret = ref('');
const keyEncoding = ref<KeyEncoding>('Utf8');
const hashFunction = ref<HmacAlgoName>('SHA256');
const encoding = ref<DigestEncoding>('Hex');

const keyValidation = useValidation({
  source: secret,
  watch: [keyEncoding],
  rules: [
    {
      validator: value => isValidKeyForEncoding(value, keyEncoding.value),
      message: 'Invalid secret key for the selected key encoding (Hex requires an even number of 0-9a-f characters)',
    },
  ],
});

const hmac = computed(() => {
  if (!keyValidation.isValid) {
    return '';
  }
  try {
    return computeHmac({
      plainText: plainText.value,
      secret: secret.value,
      keyEncoding: keyEncoding.value,
      algo: hashFunction.value,
      encoding: encoding.value,
    });
  }
  catch (_) {
    return '';
  }
});

const { copy } = useCopy({ source: hmac });
</script>

<template>
  <c-card>
    <div flex flex-col gap-4>
      <c-input-text
        v-model:value="plainText"

        placeholder="Plain text to compute the hash..."
        rows="3"

        multiline raw-text autofocus autosize
        label="Plain text to compute the hash"
      />

      <div flex gap-2>
        <c-input-text
          v-model:value="secret"
          type="password"
          raw-text
          placeholder="Enter the secret key..."
          label="Secret key"
          clearable
          flex-1
          :validation="keyValidation"
        />
        <c-select
          v-model:value="keyEncoding"
          label="Key encoding"
          style="flex: 0 0 180px"
          :options="[
            { label: 'UTF-8 Text', value: 'Utf8' },
            { label: 'Hex', value: 'Hex' },
            { label: 'Base64', value: 'Base64' },
          ]"
        />
      </div>

      <div flex gap-2>
        <c-select
          v-model:value="hashFunction"
          label="Hashing function"
          flex-1
          placeholder="Select a hashing function..."
          :options="Object.keys(hmacAlgos).map((label) => ({ label, value: label }))"
        />
        <c-select
          v-model:value="encoding"
          label="Output encoding"
          flex-1
          placeholder="Select the result encoding..."
          :options="[
            {
              label: 'Binary (base 2)',
              value: 'Bin',
            },
            {
              label: 'Hexadecimal (base 16)',
              value: 'Hex',
            },
            {
              label: 'Base64 (base 64)',
              value: 'Base64',
            },
            {
              label: 'Base64-url (base 64 with url safe chars)',
              value: 'Base64url',
            },
          ]"
        />
      </div>
      <input-copyable v-model:value="hmac" type="textarea" placeholder="The result of the HMAC..." label="HMAC of your text" />
      <div flex justify-center>
        <c-button type="primary" :disabled="!hmac" @click="copy()">
          <icon-mdi-content-copy text-15px />
          Copy HMAC
        </c-button>
      </div>
    </div>
  </c-card>
</template>
