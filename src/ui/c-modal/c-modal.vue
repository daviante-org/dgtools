<script setup lang="ts">
defineOptions({
  inheritAttrs: false,
});

const props = withDefaults(defineProps<{ open?: boolean; centered?: boolean }>(), {
  open: false,
  centered: true,
});

const emit = defineEmits(['update:open']);

const isOpen = useVModel(props, 'open', emit, { passive: true });
const keys = useMagicKeys();

const { centered } = toRefs(props);

function close() {
  isOpen.value = false;
}

function open() {
  isOpen.value = true;
}

function toggle() {
  isOpen.value = !isOpen.value;
}

whenever(keys.escape, () => {
  if (isOpen.value) {
    close();
  }
});

defineExpose({
  close,
  open,
  toggle,
  isOpen,
});

const modal = ref();

onClickOutside(modal, () => {
  if (isOpen.value) {
    close();
  }
});
</script>

<template>
  <Teleport to="body">
    <transition>
      <div
        v-if="isOpen"
        class="c-modal--overlay"
        fixed left-0 top-0 z-50 h-full w-full flex justify-center px-2
        :class="centered ? 'items-center' : 'items-start'"
      >
        <div
          ref="modal"
          role="dialog"
          aria-modal="true"
          class="c-modal--container"
          v-bind="$attrs"
          max-w-xl w-full flex-grow rounded-2xl pa-24px
        >
          <slot />
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped lang="less">
.c-modal--overlay {
  background-color: rgba(5, 8, 14, 0.62);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.c-modal--container {
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  color: var(--et-text-2);
}

.v-enter-active,
.v-leave-active {
  transition: opacity 0.25s ease-in-out;
}

.v-enter-from,
.v-leave-to {
  opacity: 0;
}
</style>
