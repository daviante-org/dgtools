<script setup lang="ts" generic="T extends unknown">
import { useAppTheme } from '../theme/themes';
import type { CLabelProps } from '../c-label/c-label.types';
import type { CSelectOption } from './c-select.types';
import { useTheme } from './c-select.theme';
import { clamp } from '@/modules/shared/number.models';
import { useFuzzySearch } from '@/composable/fuzzySearch';

const props = withDefaults(
  defineProps<{
    options?: CSelectOption<T>[] | string[]
    value?: T
    placeholder?: string
    size?: 'small' | 'medium' | 'large'
    searchable?: boolean
    clearable?: boolean
  } & CLabelProps >(),
  {
    options: () => [],
    value: undefined,
    placeholder: undefined,
    size: 'medium',
    searchable: false,
    clearable: false,
  },
);

const emits = defineEmits(['update:value']);

const { options: rawOptions, placeholder, size: sizeName, searchable, clearable } = toRefs(props);

const options = computed<CSelectOption<T>[]>(() => {
  return rawOptions.value.map((option: string | CSelectOption<T>) => {
    if (typeof option === 'string') {
      return { label: option, value: option as unknown as T };
    }

    return option;
  });
});

const keys = useMagicKeys();
const value = useVModel(props, 'value', emits);
const theme = useTheme();
const appTheme = useAppTheme();

const isOpen = ref(false);
const selectedOption = shallowRef<CSelectOption<T> | undefined>(options.value.find((option: CSelectOption<T>) => option.value === value.value));
const focusIndex = ref(0);
const elementRef = ref(null);

const size = computed(() => theme.value.sizes[sizeName.value as 'small' | 'medium' | 'large']);

const searchQuery = ref('');
const searchInputRef = ref();

whenever(() => !isOpen.value, () => {
  focusIndex.value = 0;
  searchQuery.value = '';
});

whenever(() => isOpen.value, () => {
  nextTick(() => searchInputRef.value?.focus());
});

onClickOutside(elementRef, close);
whenever(keys.escape, close);

watch(
  [value, options],
  ([newValue, currentOptions]) => {
    selectedOption.value = currentOptions.find((option: CSelectOption<T>) => option.value === newValue);
  },
);

const { searchResult: filteredOptions } = useFuzzySearch<CSelectOption<T>>({
  search: searchQuery,
  data: options,
  options: {
    keys: ['label'],
    shouldSort: false,
    threshold: 0.3,
    filterEmpty: false,
  },
});

function close() {
  isOpen.value = false;
}

function toggleOpen() {
  isOpen.value = !isOpen.value;
}

function clearSelection(event: MouseEvent) {
  event.stopPropagation();
  selectedOption.value = undefined;
  // @ts-expect-error vue generic v-model null/undefined clear
  value.value = null;
  isOpen.value = false;
}

function selectOption({ option }: { option: CSelectOption<T> | undefined }) {
  if (!option) {
    return;
  }
  selectedOption.value = option;
  // @ts-expect-error vue template generic is a bit flacky thanks to withDefaults
  value.value = option.value;
  isOpen.value = false;
}

function handleKeydown(event: KeyboardEvent) {
  const { key } = event;
  const isEnter = key === 'Enter';
  const isSpace = key === ' ' && !searchable.value;
  const isArrowUpOrDown = ['ArrowUp', 'ArrowDown'].includes(key);
  const isArrowDown = key === 'ArrowDown';

  if (isEnter || isSpace) {
    if (isOpen.value && filteredOptions.value.length > 0 && focusIndex.value >= 0 && focusIndex.value < filteredOptions.value.length) {
      selectOption({ option: filteredOptions.value[focusIndex.value] });
    }
    else {
      toggleOpen();
    }

    event.preventDefault();
    return;
  }

  if (isArrowUpOrDown) {
    if (!isOpen.value) {
      isOpen.value = true;
      event.preventDefault();
      return;
    }
    const maxIdx = Math.max(filteredOptions.value.length - 1, 0);
    const increment = isArrowDown ? 1 : -1;
    focusIndex.value = clamp({
      value: focusIndex.value + increment,
      min: 0,
      max: maxIdx,
    });

    event.preventDefault();
  }
}

function onSearchInput() {
  focusIndex.value = 0;
}
</script>

<template>
  <c-label v-bind="props">
    <div ref="elementRef" relative class="c-select" w-full>
      <div
        role="combobox"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        flex flex-nowrap cursor-pointer items-center
        :class="{ 'is-open': isOpen, 'important:border-primary': isOpen }"
        class="c-select-input"
        tabindex="0"
        hover:important:border-primary
        @click="toggleOpen"
        @keydown="handleKeydown"
      >
        <div flex-1 truncate>
          <slot name="displayed-value">
            <input
              v-if="searchable && isOpen"
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              placeholder="Search..."
              class="search-input"

              w-full color-current lh-normal
              @click.stop
              @input="onSearchInput"
            >
            <span v-else-if="selectedOption" lh-normal>
              {{ selectedOption.label }}
            </span>
            <span v-else class="placeholder" lh-normal>
              {{ placeholder ?? 'Select an option' }}
            </span>
          </slot>
        </div>

        <c-button
          v-if="clearable && selectedOption"
          variant="text"
          circle
          size="small"
          aria-label="Clear selection"
          mr-1
          @click="clearSelection"
        >
          <icon-mdi-close />
        </c-button>

        <icon-mdi-chevron-down class="chevron" />
      </div>

      <transition name="dropdown">
        <div
          v-show="isOpen"
          role="listbox"
          class="c-select-dropdown"
          absolute right-0 z-50 mt-1 max-h-380px overflow-x-hidden overflow-y-auto pretty-scrollbar
        >
          <template v-if="!filteredOptions.length">
            <slot name="empty">
              <div px-4 py-1 opacity-70>
                No results found
              </div>
            </slot>
          </template>
          <template v-else>
            <div
              v-for="(option, index) in filteredOptions"
              :key="option.label"
              role="option"
              :aria-selected="selectedOption?.label === option.label"
              cursor-pointer
              px-4
              py-1
              :class="{ active: selectedOption?.label === option.label, hover: focusIndex === index }"
              class="c-select-dropdown-option"
              @click="selectOption({ option })"
            >
              {{ option.label }}
            </div>
          </template>
        </div>
      </transition>
    </div>
  </c-label>
</template>

<style lang="less" scoped>
.c-select {
  .search-input{
    all: unset;

    &::placeholder {
      color: v-bind('appTheme.text.mutedColor');
    }
  }

  .c-select-input {
    background-color: v-bind('theme.backgroundColor');
    border: 1px solid v-bind('theme.borderColor');
    border-radius: 8px;
    padding: 0 12px;
    font-family: inherit;
    font-size: v-bind('size.fontSize');
    height: v-bind('size.height');
    transition: border-color 0.18s ease-in-out, box-shadow 0.18s ease-in-out, background-color 0.18s ease-in-out;

    &:focus-visible,
    &.is-open {
      outline: none;
      border-color: v-bind('appTheme.primary.color');
      box-shadow: 0 0 0 3px v-bind('appTheme.primary.colorFaded');
      background-color: v-bind('theme.focus.backgroundColor');
    }

    .placeholder, .chevron {
      color: v-bind('appTheme.text.mutedColor');
    }

    .chevron {
      transition: transform 0.18s ease;
    }

    &.is-open .chevron {
      transform: rotate(180deg);
    }
  }

  .c-select-dropdown {
    min-width: 100%;
    width: max-content;
    max-width: min(360px, 90vw);
    background-color: var(--et-surface);
    border: 1px solid var(--et-border);
    border-radius: 10px;
    box-shadow: v-bind('theme.dropdownShadow');
    font-family: inherit;
    font-size: 13.5px;
    line-height: 1.35;
    padding: 5px;

    .c-select-dropdown-option{
      border-radius: 6px;
      padding: 8px 10px;
      background-color: transparent;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: background-color 0.15s ease-in-out;

      &.active {
        color: v-bind('theme.option.active.textColor');
        background-color: var(--et-primary-soft);
        font-weight: 500;
      }

      &:hover, &.hover {
        background-color: v-bind('theme.option.hover.backgroundColor');
      }
    }
  }
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.dropdown-enter-to,
.dropdown-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
