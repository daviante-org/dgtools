<script setup lang="ts">
import type { Component } from 'vue';

const props = defineProps<{ icon: Component; title: string }>();
const { icon, title } = toRefs(props);
</script>

<template>
  <c-card class="colored-card">
    <n-icon class="icon" size="40" :component="icon" />
    <n-h3 class="title">
      <n-ellipsis>{{ title }}</n-ellipsis>
    </n-h3>

    <div class="description">
      <n-ellipsis :line-clamp="2" :tooltip="false">
        <slot />
      </n-ellipsis>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
.colored-card {
  background:
    linear-gradient(135deg, #0d1117 0%, #161b22 100%) padding-box,
    linear-gradient(90deg, #58a6ff 0%, #bc8cff 50%, #ff7b72 100%) border-box;
  border: 1.5px solid transparent;
  box-shadow: 0 8px 26px -6px rgba(88, 166, 255, 0.18), 0 0 18px rgba(188, 140, 255, 0.12);
  color: #ffffff;

  .icon {
    color: #58a6ff;
    opacity: 0.9;
  }

  .title {
    color: #ffffff;

    margin: 5px 0;
  }

  .description {
    color: #cbd5e1;
    opacity: 0.9;

    margin: 5px 0;

    ::v-deep(a) {
      color: #58a6ff;
      text-decoration: underline;
      font-weight: bold;
      transition: color ease 0.2s;

      &:hover {
        color: #bc8cff;
      }
    }
  }
}
</style>
