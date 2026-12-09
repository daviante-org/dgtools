<script setup lang="ts">
import { Copy } from '@vicons/tabler';
import { useElementSize } from '@vueuse/core';
import hljs from 'highlight.js/lib/core';
import jsonHljs from 'highlight.js/lib/languages/json';
import sqlHljs from 'highlight.js/lib/languages/sql';
import xmlHljs from 'highlight.js/lib/languages/xml';
import yamlHljs from 'highlight.js/lib/languages/yaml';
import iniHljs from 'highlight.js/lib/languages/ini';
import markdownHljs from 'highlight.js/lib/languages/markdown';
import { useCopy } from '@/composable/copy';

const props = withDefaults(
  defineProps<{
    value: string
    followHeightOf?: HTMLElement | { inputWrapperRef?: HTMLElement } | null
    language?: string
    copyPlacement?: 'top-right' | 'bottom-right' | 'outside' | 'none'
    copyMessage?: string
  }>(),
  {
    followHeightOf: null,
    language: 'txt',
    copyPlacement: 'top-right',
    copyMessage: 'Copy to clipboard',
  },
);
hljs.registerLanguage('sql', sqlHljs);
hljs.registerLanguage('json', jsonHljs);
hljs.registerLanguage('html', xmlHljs);
hljs.registerLanguage('xml', xmlHljs);
hljs.registerLanguage('yaml', yamlHljs);
hljs.registerLanguage('toml', iniHljs);
hljs.registerLanguage('markdown', markdownHljs);

const { value, language, followHeightOf, copyPlacement, copyMessage } = toRefs(props);

const resolvedTargetEl = computed<HTMLElement | null>(() => {
  const target = followHeightOf.value;
  if (!target) {
    return null;
  }
  if (target instanceof HTMLElement) {
    return target;
  }
  return target.inputWrapperRef ?? null;
});

const { height } = useElementSize(resolvedTargetEl);

const { copy, isJustCopied } = useCopy({ source: value, createToast: false });
const tooltipText = computed(() => isJustCopied.value ? 'Copied!' : copyMessage.value);
</script>

<template>
  <div style="overflow-x: hidden; width: 100%; min-width: 0; max-width: 100%">
    <c-card relative class="code-output-card">
      <n-scrollbar
        x-scrollable
        trigger="none"
        :style="height ? `min-height: ${Math.max(0, height - 40 /* card padding */ + 10 /* negative margin compensation */)}px` : ''"
      >
        <n-config-provider :hljs="hljs">
          <n-code :code="value" :language="language" :trim="false" data-test-id="area-content" />
        </n-config-provider>
      </n-scrollbar>
      <div v-if="copyPlacement !== 'none' && copyPlacement !== 'outside'" absolute right-8px top-8px>
        <c-tooltip v-if="value" :tooltip="tooltipText" position="left">
          <c-button circle size="small" :aria-label="copyMessage" @click="copy()">
            <n-icon size="16" :component="Copy" />
          </c-button>
        </c-tooltip>
      </div>
    </c-card>
    <div v-if="copyPlacement === 'outside'" mt-4 flex justify-center>
      <c-button type="primary" @click="copy()">
        <icon-mdi-content-copy text-15px />
        {{ tooltipText }}
      </c-button>
    </div>
  </div>
</template>

<style lang="less" scoped>
.code-output-card {
  background-color: var(--et-input) !important;
  box-shadow: none !important;
}

::v-deep(.n-scrollbar) {
  padding-bottom: 10px;
  margin-bottom: -10px;
}
</style>
