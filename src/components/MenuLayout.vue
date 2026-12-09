<script setup lang="ts">
import { useStyleStore } from '@/stores/style.store';

const styleStore = useStyleStore();
const { isMenuCollapsed, isSmallScreen } = toRefs(styleStore);
const siderPosition = computed(() => (isSmallScreen.value ? 'absolute' : 'static'));

function closeMobileMenu() {
  if (isSmallScreen.value) {
    isMenuCollapsed.value = true;
  }
}

onKeyStroke('Escape', () => {
  if (isSmallScreen.value && !isMenuCollapsed.value) {
    isMenuCollapsed.value = true;
  }
});
</script>

<template>
  <n-layout has-sider>
    <n-layout-sider
      bordered
      collapse-mode="width"
      :collapsed-width="0"
      :width="256"
      :collapsed="isMenuCollapsed"
      :show-trigger="false"
      :native-scrollbar="true"
      :position="siderPosition"
      class="saas-sider"
    >
      <slot name="sider" />
    </n-layout-sider>
    <div
      v-if="isSmallScreen && !isMenuCollapsed"
      class="overlay"
      aria-label="Close navigation menu"
      @click="closeMobileMenu"
    />
    <n-layout class="content">
      <div class="workspace-shell">
        <header v-if="$slots.header" class="workspace-header">
          <slot name="header" />
        </header>
        <div class="workspace-body">
          <slot name="content" />
        </div>
      </div>
    </n-layout>
  </n-layout>
</template>

<style lang="less" scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 35;
  background-color: rgba(5, 8, 14, 0.56);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  cursor: pointer;
}

.saas-sider {
  z-index: 40;

  &:not(.n-layout-sider--collapsed) {
    width: 256px !important;
    min-width: 256px !important;
    max-width: 256px !important;
  }

  &.n-layout-sider--collapsed {
    width: 0 !important;
    min-width: 0 !important;
    max-width: 0 !important;
    border-right: none !important;
    overflow: hidden !important;
    pointer-events: none;
    opacity: 0;

    ::v-deep(.n-layout-sider-scroll-container) {
      visibility: hidden;
      display: none;
    }
  }

  ::v-deep(.n-layout-sider-scroll-container) {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }
}

.content {
  ::v-deep(.n-layout-scroll-container) {
    padding: 0;
  }
}

.workspace-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.workspace-header {
  position: sticky;
  top: 0;
  z-index: 20;
}

.workspace-body {
  flex: 1;
  padding: 24px 28px 40px;

  @media (max-width: 700px) {
    padding: 16px 16px 32px;
  }
}

.n-layout {
  height: 100vh;
}
</style>
