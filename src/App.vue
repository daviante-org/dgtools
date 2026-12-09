<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import { NGlobalStyle, NMessageProvider, NNotificationProvider, darkTheme } from 'naive-ui';
import { darkThemeOverrides, lightThemeOverrides } from './themes';
import { layouts } from './layouts';
import { useStyleStore } from './stores/style.store';

const route = useRoute();
const layout = computed(() => route?.meta?.layout ?? layouts.base);
const styleStore = useStyleStore();

const theme = computed(() => (styleStore.isDarkTheme ? darkTheme : null));
const themeOverrides = computed(() => (styleStore.isDarkTheme ? darkThemeOverrides : lightThemeOverrides));

const { locale } = useI18n();

syncRef(
  locale,
  useStorage('locale', locale),
);

// Purge legacy persisted raw payloads from localStorage so sensitive user data never lingers on disk
for (const legacySensitiveKey of [
  'json-prettify:raw-json',
  'yaml-prettify:raw-yaml',
  'html-wysiwyg-editor--html',
]) {
  try {
    window.localStorage?.removeItem(legacySensitiveKey);
  }
  catch (_) {
    // Ignore storage access errors in restricted/incognito contexts
  }
}
</script>

<template>
  <n-config-provider :theme="theme" :theme-overrides="themeOverrides">
    <NGlobalStyle />
    <NMessageProvider placement="bottom">
      <NNotificationProvider placement="bottom-right">
        <component :is="layout">
          <RouterView />
        </component>
      </NNotificationProvider>
    </NMessageProvider>
  </n-config-provider>
</template>

<style>
:root {
  color-scheme: light dark;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  --font-mono: 'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* Light theme semantic tokens */
  --et-canvas: #f8fafc;
  --et-sidebar: #ffffff;
  --et-surface: #ffffff;
  --et-surface-hover: #f1f5f9;
  --et-input: #ffffff;
  --et-header-bg: rgba(248, 250, 252, 0.85);
  --et-border: #e2e8f0;
  --et-border-subtle: rgba(148, 163, 184, 0.22);
  --et-text-1: #0f172a;
  --et-text-2: #334155;
  --et-text-3: #64748b;
  --et-primary: #2563eb;
  --et-primary-soft: rgba(37, 99, 235, 0.09);
  --et-primary-border: rgba(37, 99, 235, 0.22);
  --et-mint: #16a34a;
  --et-mint-soft: rgba(22, 163, 74, 0.09);
  --et-mint-border: rgba(22, 163, 74, 0.24);
  --et-pill-bg: #f1f5f9;
  --et-card-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.08);
  --et-card-hover-shadow: 0 12px 24px -14px rgba(37, 99, 235, 0.22);
  --et-banner-bg:
    radial-gradient(ellipse 65% 90% at 88% 10%, rgba(188, 140, 255, 0.1), transparent 60%),
    radial-gradient(ellipse 60% 85% at 12% 10%, rgba(37, 99, 235, 0.08), transparent 65%),
    #ffffff;

  --scrollbar-thumb-light: rgba(100, 116, 139, 0.32);
  --scrollbar-track-light: transparent;
  --scrollbar-thumb-dark: rgba(139, 148, 158, 0.28);
  --scrollbar-track-dark: transparent;
  --scrollbar-thumb: var(--scrollbar-thumb-light);
  --scrollbar-track: var(--scrollbar-track-light);
  accent-color: #2563eb;
}

html.dark {
  color-scheme: dark;
  --et-canvas: #0b0f17;
  --et-sidebar: #111622;
  --et-surface: #161b26;
  --et-surface-hover: #1c2333;
  --et-input: #0d111a;
  --et-header-bg: rgba(11, 15, 23, 0.82);
  --et-border: #242d3d;
  --et-border-subtle: rgba(148, 163, 184, 0.14);
  --et-text-1: #f8fafc;
  --et-text-2: #cbd5e1;
  --et-text-3: #8b949e;
  --et-primary: #58a6ff;
  --et-primary-soft: rgba(88, 166, 255, 0.14);
  --et-primary-border: rgba(88, 166, 255, 0.28);
  --et-mint: #7ee787;
  --et-mint-soft: rgba(126, 231, 135, 0.12);
  --et-mint-border: rgba(126, 231, 135, 0.26);
  --et-pill-bg: #111622;
  --et-card-shadow: 0 8px 24px -12px rgba(0, 0, 0, 0.5);
  --et-card-hover-shadow: 0 12px 28px -12px rgba(88, 166, 255, 0.24);
  --et-banner-bg:
    radial-gradient(ellipse 70% 90% at 88% 10%, rgba(188, 140, 255, 0.14), transparent 60%),
    radial-gradient(ellipse 65% 85% at 12% 10%, rgba(88, 166, 255, 0.14), transparent 65%),
    #161b26;

  --scrollbar-thumb: var(--scrollbar-thumb-dark);
  --scrollbar-track: var(--scrollbar-track-dark);
  accent-color: #58a6ff;
}

html:not(.dark) {
  color-scheme: light;
}

* {
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}

@supports not (scrollbar-color: auto) {
  ::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }

  ::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb);
    border-radius: 999px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }
}

body {
  min-height: 100%;
  margin: 0;
  padding: 0;
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

html {
  height: 100%;
  margin: 0;
  padding: 0;
}

* {
  box-sizing: border-box;
}

::selection {
  background-color: #58a6ff;
  color: #0b0f17;
}

html.dark .content .n-layout-scroll-container {
  background-color: #0b0f17;
  background-image:
    radial-gradient(ellipse 68% 42% at 50% 0%, rgba(88, 166, 255, 0.08), rgba(188, 140, 255, 0.03) 55%, transparent 80%),
    radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px;
}

html:not(.dark) .content .n-layout-scroll-container {
  background-color: #f8fafc;
  background-image:
    radial-gradient(ellipse 65% 40% at 50% 0%, rgba(37, 99, 235, 0.045), transparent 72%),
    radial-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px;
}

@media (forced-colors: active) {
  .c-card,
  .tool-card,
  .c-button,
  .c-modal--container {
    border: 1px solid CanvasText !important;
  }
}

/* Seamless integration for c-input-text / InputCopyable inside n-input-group */
.n-input-group .n-input-group-label {
  height: 36px;
  line-height: 34px;
  font-size: 13px;
  font-weight: 500;
  background-color: var(--et-pill-bg);
  color: var(--et-text-2);
  border-color: var(--et-border);
  border-top-left-radius: 8px;
  border-bottom-left-radius: 8px;
}

.n-input-group > .c-input-text:not(:first-child) .input-wrapper {
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
  border-left-width: 0;
}

.n-input-group > .c-input-text:not(:last-child) .input-wrapper {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

/* Eliminate oversized empty Naive UI feedback gaps and align left labels cleanly */
.n-form-item .n-form-item-feedback-wrapper:empty {
  min-height: 10px !important;
}

.n-form-item.n-form-item--left-labelled .n-form-item-label {
  align-items: center;
  padding-top: 0;
}
</style>
