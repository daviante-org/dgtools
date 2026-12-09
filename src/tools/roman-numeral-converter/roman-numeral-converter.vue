<script setup lang="ts">
import {
  MAX_ARABIC_TO_ROMAN,
  MIN_ARABIC_TO_ROMAN,
  arabicToRoman,
  isValidRomanNumber,
  romanToArabic,
} from './roman-numeral-converter.service';
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';

const inputNumeral = ref<number | null>(42);
const outputRoman = computed(() =>
  inputNumeral.value !== null && Number.isInteger(inputNumeral.value)
    ? arabicToRoman(inputNumeral.value)
    : '',
);

const { attrs: validationNumeral } = useValidation({
  source: inputNumeral,
  rules: [
    {
      validator: value => value !== null && Number.isInteger(value) && value >= MIN_ARABIC_TO_ROMAN && value <= MAX_ARABIC_TO_ROMAN,
      message: `We can only convert numbers between ${MIN_ARABIC_TO_ROMAN.toLocaleString()} and ${MAX_ARABIC_TO_ROMAN.toLocaleString()}`,
    },
  ],
});

const inputRoman = ref('XLII');
const outputNumeral = computed(() => romanToArabic(inputRoman.value));

const validationRoman = useValidation({
  source: inputRoman,
  rules: [
    {
      validator: value => value.trim() === '' || isValidRomanNumber(value),
      message: 'The input you entered is not a valid roman number',
    },
  ],
});

const { copy: copyRoman } = useCopy({ source: outputRoman, text: 'Roman number copied to the clipboard' });
const { copy: copyArabic } = useCopy({ source: () => String(outputNumeral.value ?? ''), text: 'Arabic number copied to the clipboard' });
</script>

<template>
  <div>
    <c-card title="Arabic to roman">
      <div flex items-center justify-between>
        <n-form-item v-bind="validationNumeral as any">
          <n-input-number v-model:value="inputNumeral" :min="1" :max="3999" :precision="0" style="width: 200px" :show-button="false" />
        </n-form-item>
        <div class="result">
          {{ outputRoman }}
        </div>
        <c-button type="primary" autofocus :disabled="validationNumeral.validationStatus === 'error' || !outputRoman" @click="copyRoman()">
          <icon-mdi-content-copy text-15px />
          Copy
        </c-button>
      </div>
    </c-card>
    <c-card title="Roman to arabic" mt-5>
      <div flex items-center justify-between>
        <c-input-text v-model:value="inputRoman" style="width: 200px" :validation="validationRoman" />

        <div class="result">
          {{ outputNumeral }}
        </div>
        <c-button type="primary" :disabled="!validationRoman.isValid || outputNumeral === null" @click="copyArabic()">
          <icon-mdi-content-copy text-15px />
          Copy
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style lang="less" scoped>
.result {
  font-size: 22px;
}
</style>
