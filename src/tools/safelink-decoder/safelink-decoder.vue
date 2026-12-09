<script setup lang="ts">
import { decodeSafeLinksURL } from './safelink-decoder.service';
import TextareaCopyable from '@/components/TextareaCopyable.vue';

const inputSafeLinkUrl = ref('');

const decodedResult = computed(() => {
  const trimmed = inputSafeLinkUrl.value.trim();
  if (!trimmed) {
    return { url: '', error: '' };
  }
  try {
    return { url: decodeSafeLinksURL(trimmed), error: '' };
  }
  catch (error) {
    return {
      url: '',
      error: error instanceof Error ? error.message : 'Invalid SafeLinks URL provided',
    };
  }
});
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="inputSafeLinkUrl"
      raw-text
      clearable
      placeholder="Your input Outlook SafeLink Url..."
      autofocus
      label="Your input Outlook SafeLink Url"
    />

    <n-divider />

    <c-alert v-if="decodedResult.error" type="error" title="Invalid SafeLinks URL">
      {{ decodedResult.error }}
    </c-alert>

    <n-form-item v-else label="Output decoded URL" :show-feedback="false">
      <TextareaCopyable :value="decodedResult.url" />
    </n-form-item>
  </c-card>
</template>
