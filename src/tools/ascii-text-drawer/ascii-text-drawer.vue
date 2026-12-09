<script setup lang="ts">
import { asciiArtFonts, renderAsciiArt } from './ascii-text-drawer.service';
import TextareaCopyable from '@/components/TextareaCopyable.vue';

const input = ref('Ascii ART');
const font = useStorage('ascii-text-drawer:font', 'Standard');
const width = useStorage<number | null>('ascii-text-drawer:width', 80);
const output = ref('');
const errored = ref(false);
const processing = ref(false);

let currentRequestId = 0;

watch(
  [input, font, width],
  async ([currentInput, currentFont, currentWidth]) => {
    const requestId = ++currentRequestId;
    processing.value = true;

    try {
      const rendered = await renderAsciiArt({
        text: currentInput,
        font: currentFont,
        width: currentWidth,
      });

      if (requestId !== currentRequestId) {
        return;
      }

      output.value = rendered;
      errored.value = false;
    }
    catch {
      if (requestId !== currentRequestId) {
        return;
      }
      errored.value = true;
    }
    finally {
      if (requestId === currentRequestId) {
        processing.value = false;
      }
    }
  },
  { immediate: true },
);
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="input"
      label="Your text"
      placeholder="Your text to draw"
      raw-text
      multiline
      rows="4"
    />

    <n-divider />

    <n-grid cols="4" x-gap="12" w-full>
      <n-gi span="2">
        <c-select
          v-model:value="font"
          label-position="top"
          label="Font"
          :options="asciiArtFonts"
          :searchable="true"
          placeholder="Select font to use"
        />
      </n-gi>
      <n-gi span="2">
        <n-form-item label="Width" label-placement="top" label-width="100" :show-feedback="false">
          <n-input-number v-model:value="width" :min="1" :max="1000" w-full placeholder="Width of the text" />
        </n-form-item>
      </n-gi>
    </n-grid>

    <n-divider />

    <div v-if="processing" flex items-center justify-center>
      <n-spin size="medium" />
      <span class="ml-2">Loading font...</span>
    </div>

    <c-alert v-if="errored" mt-1 text-center type="error">
      Current settings resulted in error.
    </c-alert>

    <n-form-item v-if="!processing && !errored" label="Ascii Art text" :show-feedback="false">
      <TextareaCopyable
        :value="output"
        mb-1 mt-1
        copy-placement="outside"
      />
    </n-form-item>
  </c-card>
</template>
