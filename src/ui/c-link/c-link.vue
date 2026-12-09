<script lang="ts" setup>
import { type RouteLocationRaw, RouterLink } from 'vue-router';
import { useTheme } from './c-link.theme';
import { isSafeHttpOrRelativeHref } from '@/utils/dom';

const props = defineProps<{
  href?: string
  to?: RouteLocationRaw
}>();
const attrs = useAttrs();

const { href, to } = toRefs(props);

const safeHref = computed(() => {
  if (!href?.value) {
    return undefined;
  }
  return isSafeHttpOrRelativeHref(href.value) ? href.value : '#';
});

const theme = useTheme();
const tag = computed(() => {
  if (safeHref.value) {
    return 'a';
  }
  if (to?.value) {
    return RouterLink;
  }
  return 'span';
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
</script>

<template>
  <component
    :is="tag"
    :href="tag === 'a' ? safeHref : undefined"
    :rel="computedRel"
    class="c-link"
    :to="tag !== 'a' ? to : undefined"
  >
    <slot />
  </component>
</template>

<style lang="less" scoped>
.c-link {
  line-height: inherit;
  font-family: inherit;
  font-size: inherit;
  border: none;
  cursor: pointer;
  text-decoration: none;
  font-weight: 400;
  color: v-bind('theme.default.textColor');
  border-radius: 4px;
  transition: color cubic-bezier(0.4, 0, 0.2, 1) 0.3s;

  outline-offset: 1px;

  &:hover {
    color: v-bind('theme.default.hover.textColor');
  }

  &:active {
    color: v-bind('theme.default.textColor');
  }

  &:focus-visible {
    outline: 2px solid v-bind('theme.default.outline.color');
  }
}
</style>
