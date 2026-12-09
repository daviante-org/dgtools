<script setup lang="ts">
import { normalizeEmailList } from './email-normalizer.service';
import { useCopy } from '@/composable/copy';

const emails = ref('');
const normalizedEmails = computed(() => normalizeEmailList(emails.value));

const { copy } = useCopy({ source: normalizedEmails, text: 'Normalized emails copied to the clipboard', createToast: true });
</script>

<template>
  <c-card>
    <div class="mb-2">
      Raw emails to normalize
    </div>
    <c-input-text
      v-model:value="emails"
      placeholder="Put your emails here (one per line)..."
      rows="3"

      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"

      autofocus multiline monospace
    />

    <div class="mb-2 mt-4">
      Normalized emails
    </div>
    <c-input-text
      :value="normalizedEmails"
      placeholder="Normalized emails will appear here..."
      rows="3"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      multiline
      readonly
      monospace
    />
    <div class="mt-4 flex justify-center gap-2">
      <c-button @click="emails = ''">
        <icon-mdi-delete-outline text-16px />
        Clear emails
      </c-button>
      <c-button type="primary" :disabled="!normalizedEmails" @click="copy()">
        <icon-mdi-content-copy text-15px />
        Copy normalized emails
      </c-button>
    </div>
  </c-card>
</template>
