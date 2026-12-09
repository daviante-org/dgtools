<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';

const encodeInput = ref('Hello world :)');
const strictRfc3986 = ref(false);

const encodeState = computed(() => {
  try {
    const encoded = encodeURIComponent(encodeInput.value);
    const output = strictRfc3986.value
      ? encoded.replace(/[!'()*]/g, ch => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`)
      : encoded;
    return { output, isValid: true };
  }
  catch (_) {
    return { output: '', isValid: false };
  }
});

const encodeOutput = computed(() => encodeState.value.output);

const encodedValidation = useValidation({
  source: encodeInput,
  watch: [strictRfc3986],
  rules: [
    {
      validator: () => encodeState.value.isValid,
      message: 'Impossible to parse this string',
    },
  ],
});

const { copy: copyEncoded } = useCopy({ source: encodeOutput, text: 'Encoded string copied to the clipboard' });

const decodeInput = ref('Hello%20world%20%3A)');
const decodePlusAsSpace = ref(false);

const decodeState = computed(() => {
  try {
    const normalized = decodePlusAsSpace.value ? decodeInput.value.replace(/\+/g, '%20') : decodeInput.value;
    return { output: decodeURIComponent(normalized), isValid: true };
  }
  catch (_) {
    return { output: '', isValid: false };
  }
});

const decodeOutput = computed(() => decodeState.value.output);

const decodeValidation = useValidation({
  source: decodeInput,
  watch: [decodePlusAsSpace],
  rules: [
    {
      validator: () => decodeState.value.isValid,
      message: 'Impossible to parse this string',
    },
  ],
});

const { copy: copyDecoded } = useCopy({ source: decodeOutput, text: 'Decoded string copied to the clipboard' });
</script>

<template>
  <c-card title="Encode">
    <n-form-item label="Strict RFC 3986 (! ' ( ) *)" label-placement="left" :show-feedback="false" mb-3>
      <n-switch v-model:value="strictRfc3986" />
    </n-form-item>

    <c-input-text
      v-model:value="encodeInput"
      label="Your string"
      :validation="encodedValidation"
      multiline
      raw-text
      autosize
      placeholder="The string to encode"
      rows="2"
      mb-3
    />

    <c-input-text
      label="Your string encoded"
      :value="encodeOutput"
      multiline
      raw-text
      autosize
      readonly
      placeholder="Your string encoded"
      rows="2"
      mb-3
    />

    <div flex justify-center>
      <c-button type="primary" @click="copyEncoded()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </c-card>
  <c-card title="Decode">
    <n-form-item label="Decode '+' as space (form-urlencoded)" label-placement="left" :show-feedback="false" mb-3>
      <n-switch v-model:value="decodePlusAsSpace" />
    </n-form-item>

    <c-input-text
      v-model:value="decodeInput"
      label="Your encoded string"
      :validation="decodeValidation"
      multiline
      raw-text
      autosize
      placeholder="The string to decode"
      rows="2"
      mb-3
    />

    <c-input-text
      label="Your string decoded"
      :value="decodeOutput"
      multiline
      raw-text
      autosize
      readonly
      placeholder="Your string decoded"
      rows="2"
      mb-3
    />

    <div flex justify-center>
      <c-button type="primary" @click="copyDecoded()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </c-card>
</template>
