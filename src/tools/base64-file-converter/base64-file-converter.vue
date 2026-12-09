<script setup lang="ts">
import { useBase64 } from '@vueuse/core';
import type { Ref } from 'vue';
import { useCopy } from '@/composable/copy';
import { getExtensionFromMimeType, getMimeTypeFromBase64, previewImageFromBase64, useDownloadFileFromBase64Refs } from '@/composable/downloadBase64';
import { useValidation } from '@/composable/validation';
import { isValidBase64 } from '@/utils/base64';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_TEXTAREA_PREVIEW_CHARS = 100_000;

const fileName = ref('file');
const fileExtension = ref('');
const base64Input = ref('');
const previewError = ref('');
const uploadError = ref('');
const previewContainerRef = ref<HTMLElement | null>(null);

const { download } = useDownloadFileFromBase64Refs({
  source: base64Input,
  filename: fileName,
  extension: fileExtension,
});

const base64InputValidation = useValidation({
  source: base64Input,
  rules: [
    {
      message: 'Invalid base 64 string',
      validator: value => isValidBase64(value.trim()),
    },
  ],
});

watch(base64Input, (newValue) => {
  previewError.value = '';
  previewContainerRef.value?.replaceChildren();

  const { mimeType } = getMimeTypeFromBase64({ base64String: newValue });
  fileExtension.value = mimeType ? (getExtensionFromMimeType(mimeType) || '') : '';
});

function previewImage() {
  previewError.value = '';
  previewContainerRef.value?.replaceChildren();

  if (!base64InputValidation.isValid || !base64Input.value.trim()) {
    return;
  }

  try {
    const image = previewImageFromBase64(base64Input.value.trim());
    image.style.maxWidth = '100%';
    image.style.maxHeight = '400px';
    image.addEventListener('error', () => {
      previewError.value = 'Unable to render Base64 data as a valid image.';
      previewContainerRef.value?.replaceChildren();
    });
    previewContainerRef.value?.replaceChildren(image);
  }
  catch (_) {
    previewError.value = 'Unable to preview Base64 string as an image.';
  }
}

function downloadFile() {
  if (!base64InputValidation.isValid || !base64Input.value.trim()) {
    return;
  }

  try {
    download();
  }
  catch (_) {
    previewError.value = 'Unable to download decoded Base64 file.';
  }
}

const fileInput = ref() as Ref<File>;
const { base64: fileBase64 } = useBase64(fileInput);
const { copy: copyFileBase64 } = useCopy({ source: fileBase64, text: 'Base64 string copied to the clipboard' });

const isFileBase64Truncated = computed(() => (fileBase64.value?.length ?? 0) > MAX_TEXTAREA_PREVIEW_CHARS);
const displayedFileBase64 = computed(() => {
  const raw = fileBase64.value ?? '';
  if (raw.length <= MAX_TEXTAREA_PREVIEW_CHARS) {
    return raw;
  }
  return `${raw.slice(0, MAX_TEXTAREA_PREVIEW_CHARS)}\n... [Preview truncated at 100,000 chars for responsiveness — click Copy to copy full ${raw.length.toLocaleString()}-char Base64 string]`;
});

async function onUpload(file: File) {
  uploadError.value = '';
  if (!file) {
    return;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    uploadError.value = 'File exceeds the 20 MB maximum size limit.';
    return;
  }
  fileInput.value = file;
}
</script>

<template>
  <c-card title="Base64 to file">
    <n-grid cols="3" x-gap="12">
      <n-gi span="2">
        <c-input-text
          v-model:value="fileName"
          label="File Name"
          placeholder="Download filename"
          raw-text
          mb-2
        />
      </n-gi>
      <n-gi>
        <c-input-text
          v-model:value="fileExtension"
          label="Extension"
          placeholder="Extension"
          raw-text
          mb-2
        />
      </n-gi>
    </n-grid>
    <c-input-text
      v-model:value="base64Input"

      placeholder="Put your base64 file string here..."
      rows="5"
      :validation="base64InputValidation"
      raw-text multiline mb-2
    />

    <c-alert v-if="previewError" type="error" my-2>
      {{ previewError }}
    </c-alert>

    <div flex justify-center py-2>
      <div id="previewContainer" ref="previewContainerRef" />
    </div>

    <div flex justify-center gap-3>
      <c-button :disabled="base64Input === '' || !base64InputValidation.isValid" @click="previewImage()">
        <icon-mdi-eye-outline text-16px />
        Preview image
      </c-button>
      <c-button type="primary" :disabled="base64Input === '' || !base64InputValidation.isValid" @click="downloadFile()">
        <icon-mdi-download text-16px />
        Download file
      </c-button>
    </div>
  </c-card>

  <c-card title="File to base64">
    <c-file-upload
      title="Drag and drop a file here, or click to select a file"
      :max-size="MAX_UPLOAD_BYTES"
      @file-upload="onUpload"
    />

    <c-alert v-if="uploadError" type="error" my-2>
      {{ uploadError }}
    </c-alert>

    <c-alert v-if="isFileBase64Truncated" type="info" my-2>
      Large output preview is truncated in the text box to keep the browser responsive. Use the Copy button below to copy the complete Base64 string.
    </c-alert>

    <c-input-text :value="displayedFileBase64" placeholder="File in base64 will be here" rows="5" multiline raw-text readonly my-2 />

    <div flex justify-center>
      <c-button type="primary" :disabled="!fileBase64" @click="copyFileBase64()">
        <icon-mdi-content-copy text-15px />
        Copy
      </c-button>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
::v-deep(.n-upload-trigger) {
  width: 100%;
}
</style>
