<script lang="ts">
import * as monaco from 'monaco-editor';
import { useStyleStore } from '@/stores/style.store';

let themesRegistered = false;
function ensureMonacoThemes() {
  if (themesRegistered) {
    return;
  }
  themesRegistered = true;

  monaco.editor.defineTheme('dgtools-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#00000000',
    },
  });

  monaco.editor.defineTheme('dgtools-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#00000000',
    },
  });
}
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{ options?: monaco.editor.IDiffEditorOptions }>(), { options: () => ({}) });
const { options } = toRefs(props);

ensureMonacoThemes();

const editorContainer = ref<HTMLElement | null>(null);
let editor: monaco.editor.IStandaloneDiffEditor | null = null;
let originalModel: monaco.editor.ITextModel | null = null;
let modifiedModel: monaco.editor.ITextModel | null = null;

const styleStore = useStyleStore();

watch(
  () => styleStore.isDarkTheme,
  isDarkTheme => monaco.editor.setTheme(isDarkTheme ? 'dgtools-dark' : 'dgtools-light'),
  { immediate: true },
);

watch(
  () => options.value,
  opts => editor?.updateOptions(opts),
  { immediate: true, deep: true },
);

useResizeObserver(editorContainer, () => {
  editor?.layout();
});

onMounted(() => {
  if (!editorContainer.value) {
    return;
  }

  editor = monaco.editor.createDiffEditor(editorContainer.value, {
    originalEditable: true,
    minimap: {
      enabled: false,
    },
  });

  originalModel = monaco.editor.createModel('original text', 'txt');
  modifiedModel = monaco.editor.createModel('modified text', 'txt');

  editor.setModel({
    original: originalModel,
    modified: modifiedModel,
  });
});

onBeforeUnmount(() => {
  editor?.dispose();
  editor = null;
  originalModel?.dispose();
  originalModel = null;
  modifiedModel?.dispose();
  modifiedModel = null;
});
</script>

<template>
  <div ref="editorContainer" h-600px />
</template>
