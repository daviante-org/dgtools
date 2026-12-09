<script setup lang="ts">
import markdownit from 'markdown-it';
import DOMPurify from 'dompurify';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { setSafeHTML } from '@/utils/dom';

const md = markdownit();
const inputMarkdown = ref('');
const outputHtml = computed(() => DOMPurify.sanitize(md.render(inputMarkdown.value)));

function printHtml() {
  const w = window.open('', '_blank');
  if (w === null) {
    return;
  }
  w.opener = null;
  w.document.open();
  w.document.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Markdown Document</title></head><body></body></html>',
  );
  setSafeHTML(w.document.body, outputHtml.value);
  w.document.close();

  const triggerPrint = () => {
    w.requestAnimationFrame(() => {
      w.focus();
      w.print();
    });
  };

  if (w.document.readyState === 'complete') {
    triggerPrint();
  }
  else {
    w.addEventListener('load', triggerPrint, { once: true });
  }
}
</script>

<template>
  <c-card title="Markdown">
    <c-input-text
      v-model:value="inputMarkdown"

      placeholder="Write or paste Markdown..."
      rows="14"
      raw-text autofocus multiline monospace
      class="markdown-input"
    />
  </c-card>

  <c-card title="HTML Output">
    <TextareaCopyable
      :value="outputHtml"
      language="html"
      class="flex-1"
    />

    <div mt-4 flex justify-end>
      <c-button type="primary" :disabled="!outputHtml" @click="printHtml">
        <icon-mdi-printer-outline text-16px />
        Print as PDF
      </c-button>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
.markdown-input {
  flex: 1;
}
</style>
