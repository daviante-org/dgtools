<script setup lang="ts">
const { availableLocales, locale } = useI18n();

const localesLong: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  no: 'Norwegian',
  pt: 'Português',
  ru: 'Русский',
  uk: 'Українська',
  zh: '中文',
  vi: 'Tiếng Việt',
};

const localeOptions = computed(() =>
  availableLocales.map(locale => ({
    label: localesLong[locale] ?? locale,
    value: locale,
  })),
);
</script>

<template>
  <div class="locale-selector">
    <c-select
      v-model:value="locale"
      :options="localeOptions"
      placeholder="Select a language"
    />
  </div>
</template>

<style scoped lang="less">
.locale-selector {
  width: 156px;
  min-width: 156px;
  flex-shrink: 0;
}
</style>
