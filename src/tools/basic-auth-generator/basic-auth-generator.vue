<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';
import { textToBase64 } from '@/utils/base64';

const username = ref('');
const password = ref('');

const usernameValidation = useValidation({
  source: username,
  rules: [
    {
      validator: value => !value.includes(':'),
      message: 'Username must not contain a colon (":") per RFC 7617 §2',
    },
  ],
});

const header = computed(() => {
  if ((username.value === '' && password.value === '') || !usernameValidation.isValid) {
    return '';
  }
  return `Authorization: Basic ${textToBase64(`${username.value}:${password.value}`)}`;
});

const { copy } = useCopy({ source: header, text: 'Header copied to the clipboard' });
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="username"
      label="Username"
      placeholder="Your username..."
      :validation="usernameValidation"
      clearable
      raw-text
      mb-5
    />
    <c-input-text
      v-model:value="password"
      label="Password"
      placeholder="Your password..."
      clearable
      raw-text
      mb-5
      type="password"
    />

    <c-card>
      <n-statistic label="Authorization header:" class="header">
        <n-scrollbar x-scrollable style="margin-bottom: -10px; padding-bottom: 10px" trigger="none">
          {{ header || 'Enter a username or password above...' }}
        </n-scrollbar>
      </n-statistic>
    </c-card>
    <div mt-5 flex justify-center>
      <c-button type="primary" :disabled="!header" @click="copy()">
        <icon-mdi-content-copy text-15px />
        Copy header
      </c-button>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
::v-deep(.n-statistic-value__content) {
  font-family: monospace;
  font-size: 17px !important;
  white-space: nowrap;
}
</style>
