<script setup lang="ts">
import { Marked } from 'marked';
import DomPurify from 'dompurify';
import { escapeHtml, isSafeHttpOrRelativeHref } from '@/utils/dom';

const props = withDefaults(defineProps<{ markdown?: string }>(), { markdown: '' });
const { markdown } = toRefs(props);

const markdownParser = new Marked({
  renderer: {
    link(href, title, text) {
      const safeHref = isSafeHttpOrRelativeHref(href) ? escapeHtml(href ?? '') : '#';
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return `<a class="text-primary transition decoration-none hover:underline" href="${safeHref}"${titleAttr} target="_blank" rel="noopener noreferrer">${text}</a>`;
    },
  },
});

const html = computed(() => {
  const rawHtml = markdownParser.parse(markdown.value, { async: false }) as string;
  return DomPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel'],
    ALLOW_DATA_ATTR: false,
  });
});
</script>

<template>
  <div v-html="html" />
</template>
