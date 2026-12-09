<script setup lang="ts">
import {
  chineseSimplifiedWordList,
  chineseTraditionalWordList,
  czechWordList,
  englishWordList,
  frenchWordList,
  italianWordList,
  japaneseWordList,
  koreanWordList,
  portugueseWordList,
  spanishWordList,
} from '@it-tools/bip39';
import { Copy, Refresh } from '@vicons/tabler';
import {
  type Bip39StrengthBits,
  entropyToMnemonic,
  generateBip39Entropy,
  isValidEntropyHex,
  mnemonicToEntropy,
} from './bip39-generator.service';

import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';

const languages = {
  'English': englishWordList,
  'Chinese simplified': chineseSimplifiedWordList,
  'Chinese traditional': chineseTraditionalWordList,
  'Czech': czechWordList,
  'French': frenchWordList,
  'Italian': italianWordList,
  'Japanese': japaneseWordList,
  'Korean': koreanWordList,
  'Portuguese': portugueseWordList,
  'Spanish': spanishWordList,
};

const strengthOptions: { label: string; value: Bip39StrengthBits }[] = [
  { label: '12 words (128 bits)', value: 128 },
  { label: '15 words (160 bits)', value: 160 },
  { label: '18 words (192 bits)', value: 192 },
  { label: '21 words (224 bits)', value: 224 },
  { label: '24 words (256 bits)', value: 256 },
];

const strength = ref<Bip39StrengthBits>(128);
const entropy = ref(generateBip39Entropy(128));
const passphraseInput = ref('');

const language = ref<keyof typeof languages>('English');

watch(strength, (newBits) => {
  if (entropy.value.trim().length !== newBits / 4) {
    entropy.value = generateBip39Entropy(newBits);
  }
});

const passphrase = computed({
  get() {
    return withDefaultOnError(() => entropyToMnemonic(entropy.value, languages[language.value]), passphraseInput.value);
  },
  set(value: string) {
    passphraseInput.value = value;
    entropy.value = withDefaultOnError(() => {
      const derived = mnemonicToEntropy(value, languages[language.value]);
      const derivedBits = (derived.length * 4) as Bip39StrengthBits;
      if ([128, 160, 192, 224, 256].includes(derivedBits)) {
        strength.value = derivedBits;
      }
      return derived;
    }, '');
  },
});

const entropyValidation = useValidation({
  source: entropy,
  rules: [
    {
      validator: value => value === '' || /^[a-fA-F0-9]*$/.test(value.trim()),
      message: 'Entropy should be a hexadecimal string',
    },
    {
      validator: value => value === '' || isValidEntropyHex(value),
      message: 'Entropy length must be 32, 40, 48, 56, or 64 hex characters (128, 160, 192, 224, or 256 bits)',
    },
  ],
});

const mnemonicValidation = useValidation({
  source: passphrase,
  rules: [
    {
      validator: value => value === '' || isNotThrowing(() => mnemonicToEntropy(value, languages[language.value])),
      message: 'Invalid BIP-0039 mnemonic (check word count, wordlist, and checksum)',
    },
  ],
});

function refreshEntropy() {
  entropy.value = generateBip39Entropy(strength.value);
}

const { copy: copyEntropy } = useCopy({ source: entropy, text: 'Entropy copied to the clipboard' });
const { copy: copyPassphrase } = useCopy({ source: passphrase, text: 'Passphrase copied to the clipboard' });
</script>

<template>
  <c-card>
    <n-grid cols="1 m:3" responsive="screen" x-gap="12" y-gap="12">
      <n-gi span="1">
        <c-select
          v-model:value="language"
          searchable
          label="Language"
          :options="Object.keys(languages)"
        />
      </n-gi>
      <n-gi span="1">
        <c-select
          v-model:value="strength"
          label="Mnemonic length"
          :options="strengthOptions"
        />
      </n-gi>
      <n-gi span="1">
        <n-form-item
          label="Entropy (hex)"
          :feedback="entropyValidation.message"
          :validation-status="entropyValidation.status"
        >
          <n-input-group>
            <c-input-text v-model:value="entropy" placeholder="32–64 hex chars..." raw-text />

            <c-button @click="refreshEntropy()">
              <n-icon size="22">
                <Refresh />
              </n-icon>
            </c-button>
            <c-button @click="copyEntropy()">
              <n-icon size="22">
                <Copy />
              </n-icon>
            </c-button>
          </n-input-group>
        </n-form-item>
      </n-gi>
    </n-grid>
    <n-form-item
      label="Passphrase (mnemonic)"
      :feedback="mnemonicValidation.message"
      :validation-status="mnemonicValidation.status"
    >
      <n-input-group>
        <c-input-text v-model:value="passphrase" placeholder="Your mnemonic..." raw-text />

        <c-button @click="copyPassphrase()">
          <n-icon size="22" :component="Copy" />
        </c-button>
      </n-input-group>
    </n-form-item>
  </c-card>
</template>
