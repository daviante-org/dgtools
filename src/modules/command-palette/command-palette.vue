<script setup lang="ts">
import { storeToRefs } from 'pinia';
import _ from 'lodash';
import { useCommandPaletteStore } from './command-palette.store';
import type { PaletteOption } from './command-palette.types';
import { isSafeHttpOrRelativeHref } from '@/utils/dom';

const isModalOpen = ref(false);
const inputRef = ref();
const router = useRouter();
const isMac = computed(() => window.navigator.userAgent.toLowerCase().includes('mac'));

const commandPaletteStore = useCommandPaletteStore();
const { searchPrompt, filteredSearchResult } = storeToRefs(commandPaletteStore);

const keys = useMagicKeys({
  passive: false,
  onEventFired(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && e.type === 'keydown') {
      e.preventDefault();
    }
  },
});

whenever(isModalOpen, () => nextTick(() => inputRef.value?.focus()));

whenever(keys.ctrl_k, open);
whenever(keys.meta_k, open);
whenever(keys.escape, close);

function open() {
  isModalOpen.value = true;
}

function close() {
  isModalOpen.value = false;
  searchPrompt.value = '';
}

const selectedOptionIndex = ref(0);

watch(searchPrompt, () => {
  selectedOptionIndex.value = 0;
});

function handleKeydown(event: KeyboardEvent) {
  const { key } = event;
  const isEnterPressed = key === 'Enter';
  const isArrowUpOrDown = ['ArrowUp', 'ArrowDown'].includes(key);
  const isArrowDown = key === 'ArrowDown';

  if (isArrowUpOrDown) {
    const increment = isArrowDown ? 1 : -1;
    const maxIndex = Math.max(_.chain(filteredSearchResult.value).values().flatten().size().value() - 1, 0);

    selectedOptionIndex.value = Math.min(Math.max(selectedOptionIndex.value + increment, 0), maxIndex);
    event.preventDefault();
    return;
  }

  if (isEnterPressed && !event.isComposing) {
    const option = _.chain(filteredSearchResult.value)
      .values()
      .flatten()
      .nth(selectedOptionIndex.value)
      .value();

    if (option) {
      event.preventDefault();
      activateOption(option);
    }
  }
}

function getOptionIndex(option: PaletteOption) {
  return _.chain(filteredSearchResult.value)
    .values()
    .flatten()
    .findIndex(o => o === option)
    .value();
}

function activateOption(option: PaletteOption | undefined) {
  if (!option) {
    return;
  }
  const { closeOnSelect } = option;

  if (option.action) {
    option.action();

    if (closeOnSelect) {
      close();
    }

    return;
  }

  const closeAfterNavigation = closeOnSelect || _.isUndefined(closeOnSelect);

  if (option.to) {
    router.push(option.to);

    if (closeAfterNavigation) {
      close();
    }
    return;
  }

  if (option.href && isSafeHttpOrRelativeHref(option.href)) {
    window.open(option.href, '_blank', 'noopener,noreferrer');

    if (closeAfterNavigation) {
      close();
    }
  }
}
</script>

<template>
  <div flex-1>
    <button type="button" class="palette-trigger" @click="isModalOpen = true">
      <span class="trigger-left">
        <icon-mdi-search text-16px op-60 />
        <span truncate>{{ $t('search.label') }}</span>
      </span>

      <span class="trigger-kbd" aria-hidden="true">
        <kbd>{{ isMac ? '⌘' : 'Ctrl' }}</kbd>
        <kbd>K</kbd>
      </span>
    </button>

    <c-modal
      v-model:open="isModalOpen"
      :centered="false"
      class="palette-modal"
      mt-72px
      shadow-2xl
      important:max-w-620px
      important:pa-0
      @keydown="handleKeydown"
    >
      <div class="palette-search-bar">
        <icon-mdi-search shrink-0 text-18px op-50 />
        <c-input-text
          ref="inputRef"
          v-model:value="searchPrompt"
          raw-text
          placeholder="Search tools or commands..."
          autofocus
          clearable
          class="palette-input"
        />
        <kbd class="esc-cap">Esc</kbd>
      </div>

      <div class="palette-results pretty-scrollbar">
        <div v-for="(options, category) in filteredSearchResult" :key="category" class="palette-group">
          <div class="palette-category">
            {{ category }}
          </div>
          <command-palette-option
            v-for="option in options"
            :key="option.name"
            :option="option"
            :selected="selectedOptionIndex === getOptionIndex(option)"
            @activated="activateOption"
          />
        </div>
      </div>

      <div class="palette-footer">
        <span class="hint-group">
          <kbd>↑</kbd><kbd>↓</kbd> Navigate
        </span>
        <span class="hint-group">
          <kbd>↵</kbd> Open
        </span>
        <span class="hint-group">
          <kbd>Esc</kbd> Close
        </span>
      </div>
    </c-modal>
  </div>
</template>

<style scoped lang="less">
.palette-trigger {
  width: 100%;
  height: 34px;
  padding: 0 10px 0 12px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: inherit;
  font-size: 13px;
  color: var(--et-text-3);
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: var(--et-primary);
    color: var(--et-text-1);
  }

  .trigger-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .trigger-kbd {
    display: none;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;

    @media (min-width: 640px) {
      display: inline-flex;
    }
  }
}

kbd {
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 5px;
  border: 1px solid var(--et-border);
  background-color: var(--et-pill-bg);
  color: var(--et-text-3);
}

.palette-search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--et-border);
}

.palette-input {
  flex: 1;
  font-size: 15px;

  ::v-deep(.input-wrapper) {
    border: none !important;
    box-shadow: none !important;
    background-color: transparent !important;
    padding: 0;
  }
}

.esc-cap {
  color: var(--et-text-3);
  flex-shrink: 0;
}

.palette-results {
  max-height: 380px;
  overflow-y: auto;
  padding: 8px;
}

.palette-group {
  margin-bottom: 6px;
}

.palette-category {
  padding: 6px 10px 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--et-text-3);
}

.palette-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 9px 14px;
  font-size: 11.5px;
  color: var(--et-text-3);
  border-top: 1px solid var(--et-border);
  background-color: var(--et-sidebar);
  border-radius: 0 0 16px 16px;

  .hint-group {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
}
</style>
