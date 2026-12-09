<script setup lang="ts">
import InputCopyable from '../../components/InputCopyable.vue';
import {
  DIGEST_ENCODINGS,
  type DigestEncoding,
  HASH_ALGO_NAMES,
  type HashAlgoName,
  hashTextWithAlgo,
} from './hash-text.service';
import { useQueryParam } from '@/composable/queryParams';

const encoding = useQueryParam<DigestEncoding>({
  defaultValue: 'Hex',
  name: 'encoding',
  allowedValues: [...DIGEST_ENCODINGS],
});
const clearText = ref('');

const hashText = (algo: HashAlgoName, value: string) => hashTextWithAlgo(algo, value, encoding.value);
</script>

<template>
  <div>
    <c-card>
      <c-input-text v-model:value="clearText" placeholder="Your string to hash..." rows="3" multiline raw-text autofocus autosize label="Your text to hash:" />

      <n-divider />

      <c-select
        v-model:value="encoding"
        mb-4
        label="Digest encoding"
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
            label: 'Base64url (base 64 with url safe chars)',
            value: 'Base64url',
          },
        ]"
      />

      <div v-for="algo in HASH_ALGO_NAMES" :key="algo" style="margin: 5px 0">
        <n-input-group>
          <n-input-group-label style="flex: 0 0 130px">
            {{ algo }}
          </n-input-group-label>
          <InputCopyable :value="hashText(algo, clearText)" readonly />
        </n-input-group>
      </div>
    </c-card>
  </div>
</template>
