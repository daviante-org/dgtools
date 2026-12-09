<script setup lang="ts">
import { escapeHtmlEntities, unescapeHtmlEntities } from './html-entities.service';
import { useCopy } from '@/composable/copy';

const escapeInput = ref('<title>IT Tool</title>');
const escapeNonAscii = ref(false);
const escapeOutput = computed(() => escapeHtmlEntities(escapeInput.value, { escapeNonAscii: escapeNonAscii.value }));
const { copy: copyEscaped } = useCopy({ source: escapeOutput });

const unescapeInput = ref('&lt;title&gt;IT Tool&lt;/title&gt;');
const unescapeOutput = computed(() => unescapeHtmlEntities(unescapeInput.value));
const { copy: copyUnescaped } = useCopy({ source: unescapeOutput });
</script>

<template>
  <c-card title="Escape html entities">
    <n-form-item label="Escape non-ASCII characters" label-placement="left" :show-feedback="false" mb-3>
      <n-switch v-model:value="escapeNonAscii" />
    </n-form-item>

    <n-form-item label="Your string" :show-feedback="false" mb-3>
      <c-input-text
        v-model:value="escapeInput"

        placeholder="The string to escape"
        rows="3"

        multiline raw-text autosize
      />
    </n-form-item>

    <n-form-item label="Your string escaped" :show-feedback="false" mb-4>
      <c-input-text
        multiline
        readonly
        raw-text
        placeholder="Your string escaped"
        :value="escapeOutput"
        rows="3"
        autosize
      />
    </n-form-item>

    <div flex justify-center>
      <c-button type="primary" @click="copyEscaped()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </c-card>
  <c-card title="Unescape html entities">
    <n-form-item label="Your escaped string" :show-feedback="false" mb-3>
      <c-input-text
        v-model:value="unescapeInput"
        multiline
        placeholder="The string to unescape"
        rows="3"
        autosize
        raw-text
      />
    </n-form-item>

    <n-form-item label="Your string unescaped" :show-feedback="false" mb-4>
      <c-input-text
        :value="unescapeOutput"
        multiline
        readonly
        raw-text
        placeholder="Your string unescaped"
        rows="3"
        autosize
      />
    </n-form-item>

    <div flex justify-center>
      <c-button type="primary" @click="copyUnescaped()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </c-card>
</template>
