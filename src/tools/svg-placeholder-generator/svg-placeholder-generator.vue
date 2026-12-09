<script setup lang="ts">
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useCopy } from '@/composable/copy';
import { useDownloadFileFromBase64 } from '@/composable/downloadBase64';
import { textToBase64 } from '@/utils/base64';
import { escapeHtml } from '@/utils/dom';

const SAFE_CSS_COLOR_RE = /^(?:#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/+-]+\s*\)|[a-zA-Z]{1,32})$/;

function clampNumber(value: number | null | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function sanitizeCssColor(color: string | null | undefined, fallback: string): string {
  if (typeof color !== 'string') {
    return fallback;
  }
  const trimmed = color.trim();
  return SAFE_CSS_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

const width = ref<number | null>(600);
const height = ref<number | null>(350);
const fontSize = ref<number | null>(26);
const bgColor = ref('#cccccc');
const fgColor = ref('#333333');
const useExactSize = ref(true);
const customText = ref('');

const safeWidth = computed(() => clampNumber(width.value, 1, 4096, 600));
const safeHeight = computed(() => clampNumber(height.value, 1, 4096, 350));
const safeFontSize = computed(() => clampNumber(fontSize.value, 1, 500, 26));

const svgString = computed(() => {
  const w = safeWidth.value;
  const h = safeHeight.value;
  const fs = safeFontSize.value;
  const bg = sanitizeCssColor(bgColor.value, '#cccccc');
  const fg = sanitizeCssColor(fgColor.value, '#333333');
  const rawText = customText.value.length > 0 ? customText.value : `${w}x${h}`;
  const text = escapeHtml(rawText);
  const size = useExactSize.value ? ` width="${w}" height="${h}"` : '';

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${size}>
  <rect width="${w}" height="${h}" fill="${escapeHtml(bg)}"></rect>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="monospace" font-size="${fs}px" fill="${escapeHtml(fg)}">${text}</text>   
</svg>
  `.trim();
});
const base64 = computed(() => `data:image/svg+xml;base64,${textToBase64(svgString.value)}`);

const { copy: copySVG } = useCopy({ source: svgString });
const { copy: copyBase64 } = useCopy({ source: base64 });
const { download } = useDownloadFileFromBase64({ source: base64, filename: 'placeholder.svg' });
</script>

<template>
  <c-card title="Configuration" class="svg-config-card">
    <div class="svg-form-grid">
      <n-form-item label="Width (px)" :show-feedback="false">
        <n-input-number v-model:value="width" placeholder="SVG width..." :min="1" :max="4096" />
      </n-form-item>

      <n-form-item label="Background" :show-feedback="false">
        <n-color-picker v-model:value="bgColor" :modes="['hex']" />
      </n-form-item>

      <n-form-item label="Height (px)" :show-feedback="false">
        <n-input-number v-model:value="height" placeholder="SVG height..." :min="1" :max="4096" />
      </n-form-item>

      <n-form-item label="Text color" :show-feedback="false">
        <n-color-picker v-model:value="fgColor" :modes="['hex']" />
      </n-form-item>

      <n-form-item label="Font size" :show-feedback="false">
        <n-input-number v-model:value="fontSize" placeholder="Font size..." :min="1" :max="500" />
      </n-form-item>

      <c-input-text
        v-model:value="customText"
        label="Custom text"
        :placeholder="`Default is ${safeWidth}x${safeHeight}`"
        raw-text
      />
    </div>

    <label class="exact-size-tile">
      <span class="tile-label">Use exact size attributes</span>
      <n-switch v-model:value="useExactSize" />
    </label>

    <div class="code-section">
      <div class="code-label">
        SVG HTML element
      </div>
      <TextareaCopyable :value="svgString" language="xml" copy-placement="none" />
    </div>

    <div class="code-section">
      <div class="code-label">
        SVG in Base64
      </div>
      <TextareaCopyable :value="base64" copy-placement="none" />
    </div>

    <div class="action-bar">
      <c-button type="primary" @click="download()">
        <icon-mdi-download text-16px />
        Download SVG
      </c-button>
      <c-button @click="copySVG()">
        <icon-mdi-content-copy text-15px />
        Copy SVG
      </c-button>
      <c-button @click="copyBase64()">
        <icon-mdi-content-copy text-15px />
        Copy Base64
      </c-button>
    </div>
  </c-card>

  <c-card title="Preview" class="svg-preview-card">
    <div class="preview-stage">
      <img :src="base64" alt="Generated SVG placeholder preview" class="preview-image">
    </div>
  </c-card>
</template>

<style lang="less" scoped>
.svg-config-card {
  gap: 16px;
  min-width: 0;
  overflow: hidden;
}

.code-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}

.svg-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
}

.n-input-number {
  width: 100%;
}

.exact-size-tile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 8px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  cursor: pointer;
}

.tile-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.code-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.action-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 10px;
}

.svg-preview-card {
  display: flex;
  flex-direction: column;
}

.preview-stage {
  flex: 1;
  min-height: 280px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  border-radius: 10px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  overflow: auto;
}

.preview-image {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  display: block;
}
</style>
