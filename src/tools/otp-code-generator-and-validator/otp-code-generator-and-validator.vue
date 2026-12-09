<script setup lang="ts">
import { useTimestamp } from '@vueuse/core';
import { useThemeVars } from 'naive-ui';
import { useQRCode } from '../qr-code-generator/useQRCode';
import { base32toHex, buildKeyUri, generateSecret, generateTOTP, getCounterFromTime, verifyTOTP } from './otp.service';
import TokenDisplay from './token-display.vue';
import { useStyleStore } from '@/stores/style.store';
import InputCopyable from '@/components/InputCopyable.vue';
import { computedRefreshable } from '@/composable/computedRefreshable';

const now = useTimestamp({ interval: 1000 });
const interval = computed(() => (now.value / 1000) % 30);
const theme = useThemeVars();
const styleStore = useStyleStore();

const secret = ref(generateSecret());
const otpToValidate = ref('');

function refreshSecret() {
  secret.value = generateSecret();
}

function isValidBase32Secret(value: string) {
  const trimmed = value.trim();
  if (!trimmed || !/^[A-Z2-7\s-]+=*$/i.test(trimmed) || !/[A-Z2-7]/i.test(trimmed)) {
    return false;
  }
  try {
    return base32toHex(trimmed).length > 0;
  }
  catch (_) {
    return false;
  }
}

const isSecretValid = computed(() => isValidBase32Secret(secret.value));

const [tokens] = computedRefreshable(
  () => {
    if (!isSecretValid.value) {
      return {
        previous: '------',
        current: '------',
        next: '------',
      };
    }

    return {
      previous: generateTOTP({ key: secret.value, now: now.value - 30000 }),
      current: generateTOTP({ key: secret.value, now: now.value }),
      next: generateTOTP({ key: secret.value, now: now.value + 30000 }),
    };
  },
  { throttle: 500 },
);

const secretHex = computed(() => (isSecretValid.value ? base32toHex(secret.value) : ''));

const keyUri = computed(() => (isSecretValid.value ? buildKeyUri({ secret: secret.value }) : ''));

const { qrcode } = useQRCode({
  text: keyUri,
  color: {
    background: computed(() => (styleStore.isDarkTheme ? '#ffffff' : '#00000000')),
    foreground: '#000000',
  },
  options: { width: 210 },
});

const secretValidationRules = [
  {
    message: 'Secret should be a valid Base32 string (A-Z, 2-7, spaces and optional = padding)',
    validator: (value: string) => isValidBase32Secret(value),
  },
  {
    message: 'Please set a secret',
    validator: (value: string) => value.trim() !== '',
  },
];

const validationResult = computed(() => {
  const code = otpToValidate.value.trim();
  if (!code || !isSecretValid.value) {
    return null;
  }
  return verifyTOTP({
    token: code,
    key: secret.value,
    window: 1,
    now: now.value,
  });
});
</script>

<template>
  <c-card title="Generator">
    <c-input-text
      v-model:value="secret"
      label="Secret"
      placeholder="Paste your TOTP secret..."
      raw-text
      mb-5
      :validation-rules="secretValidationRules"
    >
      <template #suffix>
        <c-tooltip tooltip="Generate a new random secret">
          <c-button
            circle
            variant="text"
            size="small"
            aria-label="Generate a new random secret"
            data-test-id="refresh-secret"
            @click="refreshSecret"
          >
            <icon-mdi-refresh />
          </c-button>
        </c-tooltip>
      </template>
    </c-input-text>

    <div>
      <TokenDisplay :tokens="tokens" />

      <n-progress :percentage="(100 * interval) / 30" :color="theme.primaryColor" :show-indicator="false" />
      <div style="text-align: center">
        Next in {{ String(Math.floor(30 - interval)).padStart(2, '0') }}s
      </div>
    </div>
    <div v-if="isSecretValid" mt-4 flex flex-col items-center justify-center gap-3>
      <n-image :src="qrcode" />
      <c-button :href="keyUri" target="_blank">
        <icon-mdi-open-in-new text-15px />
        Open Key URI in new tab
      </c-button>
    </div>
  </c-card>
  <c-card title="Details & validation">
    <InputCopyable
      label="Secret in hexadecimal"
      :value="secretHex"
      readonly
      placeholder="Secret in hex will be displayed here"
      mb-5
    />

    <InputCopyable
      label="Epoch"
      :value="Math.floor(now / 1000).toString()"
      readonly
      mb-5
      placeholder="Epoch in sec will be displayed here"
    />

    <p>Iteration</p>

    <InputCopyable
      :value="String(getCounterFromTime({ now, timeStep: 30 }))"
      readonly
      label="Count:"
      label-position="left"
      label-width="90px"
      label-align="right"
      placeholder="Iteration count will be displayed here"
    />

    <InputCopyable
      :value="getCounterFromTime({ now, timeStep: 30 }).toString(16).padStart(16, '0')"
      readonly
      placeholder="Iteration count in hex will be displayed here"
      label-position="left"
      label-width="90px"
      label-align="right"
      label="Padded hex:"
    />

    <c-card title="Validate OTP Code" mt-5>
      <c-input-text
        v-model:value="otpToValidate"
        label="6-digit OTP code"
        placeholder="Enter 6-digit code to verify..."
        raw-text
        clearable
      />

      <c-alert
        v-if="validationResult !== null"
        :type="validationResult ? 'success' : 'error'"
        mt-3
      >
        {{ validationResult ? 'Valid OTP code (within ±1 step window).' : 'Invalid or expired OTP code.' }}
      </c-alert>
    </c-card>
  </c-card>
</template>

<style lang="less" scoped>
.n-progress {
  margin-top: 10px;
  ::v-deep(.n-progress-graph-line-fill) {
    transition-duration: 0.05s !important;
  }
}

.token {
  text-align: center;
  &.token-current {
    font-size: 20px;
  }
}
</style>
