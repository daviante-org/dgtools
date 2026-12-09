<script lang="ts" setup>
import _ from 'lodash';
import { formatBytes } from '@/utils/convert';

const props = withDefaults(defineProps<{
  multiple?: boolean
  accept?: string
  title?: string
  maxSize?: number
}>(), {
  multiple: false,
  accept: undefined,
  title: 'Drag and drop files here, or click to select files',
  maxSize: 20 * 1024 * 1024, // 20 MB default client-side memory safety bound
});

const emit = defineEmits<{
  (event: 'filesUpload', files: File[]): void
  (event: 'fileUpload', file: File): void
}>();

const { multiple, accept, maxSize } = toRefs(props);

const dragDepth = ref(0);
const isOverDropZone = computed(() => dragDepth.value > 0);
const uploadError = ref<string | undefined>();

const fileInput = ref<HTMLInputElement | null>(null);

function triggerFileInput() {
  fileInput.value?.click();
}

function matchesAccept(file: File, acceptSpec?: string): boolean {
  if (!acceptSpec || acceptSpec.trim() === '') {
    return true;
  }
  const tokens = acceptSpec.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
  if (tokens.length === 0) {
    return true;
  }
  const fileName = file.name.toLowerCase();
  const fileMime = (file.type || '').toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith('.')) {
      return fileName.endsWith(token);
    }
    if (token.endsWith('/*')) {
      const baseType = token.slice(0, -1);
      return fileMime.startsWith(baseType);
    }
    return fileMime === token;
  });
}

function handleFileInput(event: Event) {
  const input = event.target as HTMLInputElement;
  handleUpload(input.files);
  input.value = '';
}

function handleDragEnter() {
  dragDepth.value += 1;
}

function handleDragLeave() {
  dragDepth.value = Math.max(0, dragDepth.value - 1);
}

function handleDrop(event: DragEvent) {
  dragDepth.value = 0;

  const items = event.dataTransfer?.items;
  if (items) {
    for (let i = 0; i < items.length; i++) {
      const entry = items[i].webkitGetAsEntry?.();
      if (entry?.isDirectory) {
        uploadError.value = 'Directories cannot be uploaded. Please select a file.';
        return;
      }
    }
  }

  handleUpload(event.dataTransfer?.files);
}

function handleUpload(files: FileList | null | undefined) {
  uploadError.value = undefined;

  if (_.isNil(files) || _.isEmpty(files)) {
    return;
  }

  const fileList = Array.from(files);

  for (const file of fileList) {
    if (maxSize.value > 0 && file.size > maxSize.value) {
      uploadError.value = `File "${file.name}" (${formatBytes(file.size)}) exceeds the maximum allowed size of ${formatBytes(maxSize.value)}.`;
      return;
    }
    if (!matchesAccept(file, accept.value)) {
      uploadError.value = `File "${file.name}" does not match the accepted format (${accept.value}).`;
      return;
    }
  }

  if (multiple.value) {
    emit('filesUpload', fileList);
    return;
  }

  emit('fileUpload', fileList[0]);
}
</script>

<template>
  <div>
    <div
      role="button"
      tabindex="0"
      :aria-label="title"
      class="dropzone"
      :class="{ 'is-over': isOverDropZone }"
      @click="triggerFileInput"
      @keydown.enter.prevent="triggerFileInput"
      @keydown.space.prevent="triggerFileInput"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @dragenter.prevent="handleDragEnter"
      @dragleave.prevent="handleDragLeave"
    >
      <input
        ref="fileInput"
        type="file"
        class="hidden"
        :aria-label="title"
        :multiple="multiple"
        :accept="accept"
        @change="handleFileInput"
      >
      <slot>
        <div class="upload-icon" aria-hidden="true">
          <icon-mdi-cloud-upload-outline text-22px />
        </div>

        <span class="dropzone-title">
          {{ title }}
        </span>

        <div class="dropzone-divider">
          <div class="divider-line" />
          <div class="divider-text">
            or
          </div>
          <div class="divider-line" />
        </div>

        <c-button tabindex="-1" size="small">
          <icon-mdi-folder-open-outline text-15px />
          Browse files
        </c-button>
      </slot>
    </div>

    <c-alert v-if="uploadError" type="error" mt-3>
      {{ uploadError }}
    </c-alert>
  </div>
</template>

<style scoped lang="less">
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  border-radius: 12px;
  border: 1.5px dashed var(--et-border);
  background-color: var(--et-input);
  cursor: pointer;
  transition: border-color 0.18s ease, background-color 0.18s ease;

  &:hover,
  &:focus-visible,
  &.is-over {
    outline: none;
    border-color: var(--et-primary);
    background-color: var(--et-primary-soft);
  }
}

.upload-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  color: var(--et-primary);
  background-color: var(--et-primary-soft);
  border: 1px solid var(--et-primary-border);
}

.dropzone-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--et-text-2);
  text-align: center;
}

.dropzone-divider {
  margin: 12px 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;

  .divider-line {
    height: 1px;
    max-width: 96px;
    flex: 1;
    background-color: var(--et-border);
  }

  .divider-text {
    margin: 0 10px;
    font-size: 12px;
    color: var(--et-text-3);
  }
}
</style>
