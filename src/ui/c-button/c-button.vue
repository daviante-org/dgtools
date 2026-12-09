<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router';
import { useAppTheme } from '../theme/themes';
import { useTheme } from './c-button.theme';
import { isSafeHttpOrRelativeHref } from '@/utils/dom';

const props = withDefaults(
  defineProps<{
    type?: 'default' | 'primary' | 'warning' | 'error'
    variant?: 'basic' | 'text'
    disabled?: boolean
    round?: boolean
    circle?: boolean
    href?: string
    to?: RouteLocationRaw
    size?: 'small' | 'medium' | 'large'
    buttonType?: 'button' | 'submit' | 'reset'
  }>(),
  {
    type: 'default',
    variant: 'basic',
    disabled: false,
    round: false,
    circle: false,
    href: undefined,
    to: undefined,
    size: 'medium',
    buttonType: 'button',
  },
);
const emits = defineEmits(['click']);
const attrs = useAttrs();

const { variant, disabled, round, circle, href, type, to, size: sizeName, buttonType } = toRefs(props);

const safeHref = computed(() => {
  if (!href.value) {
    return undefined;
  }
  return isSafeHttpOrRelativeHref(href.value) ? href.value : '#';
});

function handleClick(event: MouseEvent) {
  if (disabled.value) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  emits('click', event);
}

const theme = useTheme();
const variantTheme = computed(() => theme.value[variant.value][type.value]);
const tag = computed(() => {
  if (safeHref.value) {
    return 'a';
  }
  if (to.value) {
    return 'router-link';
  }
  return 'button';
});

const computedRel = computed(() => {
  if (tag.value !== 'a') {
    return undefined;
  }
  if (attrs.target === '_blank') {
    return (attrs.rel as string | undefined) ?? 'noopener noreferrer';
  }
  return attrs.rel as string | undefined;
});

const appTheme = useAppTheme();

const size = computed(() => theme.value.size[sizeName.value]);
</script>

<template>
  <component
    :is="tag"
    :type="tag === 'button' ? buttonType : undefined"
    :href="tag === 'a' && !disabled ? safeHref : undefined"
    :rel="computedRel"
    :disabled="tag === 'button' ? disabled : undefined"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled && tag !== 'button' ? -1 : undefined"
    class="c-button"
    :class="{ disabled, round, circle, 'is-basic-default': variant === 'basic' && type === 'default', 'is-basic-primary': variant === 'basic' && type === 'primary' }"
    :to="tag === 'router-link' && !disabled ? to : undefined"
    @click="handleClick"
  >
    <slot />
  </component>
</template>

<style lang="less" scoped>
.c-button {
  line-height: 1;
  font-family: inherit;
  font-size: v-bind('size.fontSize');
  border: none;
  text-align: center;
  cursor: pointer;
  text-decoration: none;
  height: v-bind('size.width');
  font-weight: 500;
  color: v-bind('variantTheme.textColor');
  padding: 0 14px;
  border-radius: 8px;
  transition: background-color cubic-bezier(0.4, 0, 0.2, 1) 0.2s, border-color 0.2s ease, color 0.2s ease;

  background-color: v-bind('variantTheme.backgroundColor');
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-shrink: 0;

  ::v-deep(svg) {
    flex-shrink: 0;
  }

  &.round {
    border-radius: 100px;
  }

  &.circle {
    border-radius: v-bind('size.width');
    width: v-bind('size.width');
    padding: 0;
  }

  &.is-basic-default {
    border: 1px solid var(--et-border);
  }

  &.is-basic-primary {
    border: 1px solid var(--et-primary-border);
  }

  &:not(.disabled) {
    &:hover {
      background-color: v-bind('variantTheme.hover.backgroundColor');
    }

    &:active {
      background-color: v-bind('variantTheme.pressed.backgroundColor');
    }
  }

  &:focus-visible {
    outline: 2px solid v-bind('appTheme.primary.color');
    outline-offset: 1px;
  }

  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>
