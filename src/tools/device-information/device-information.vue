<script setup lang="ts">
import { useEventListener, useWindowSize } from '@vueuse/core';

const { width, height } = useWindowSize();

function readScreenSnapshot() {
  return {
    width: window.screen.width,
    height: window.screen.height,
    availWidth: window.screen.availWidth,
    availHeight: window.screen.availHeight,
    orientationType: window.screen.orientation?.type,
    orientationAngle: window.screen.orientation?.angle,
    colorDepth: window.screen.colorDepth,
    pixelRatio: window.devicePixelRatio,
  };
}

const screenSnapshot = ref(readScreenSnapshot());

function triggerScreenUpdate() {
  screenSnapshot.value = readScreenSnapshot();
}

useEventListener(window, 'orientationchange', triggerScreenUpdate);
useEventListener(window, 'resize', triggerScreenUpdate);
if (typeof window !== 'undefined' && window.screen?.orientation) {
  useEventListener(window.screen.orientation, 'change', triggerScreenUpdate);
}

const sections = [
  {
    name: 'Screen',
    information: [
      {
        label: 'Screen size',
        value: computed(() => `${screenSnapshot.value.width} x ${screenSnapshot.value.height}`),
      },
      {
        label: 'Available screen size',
        value: computed(() => `${screenSnapshot.value.availWidth} x ${screenSnapshot.value.availHeight}`),
      },
      {
        label: 'Orientation',
        value: computed(() => screenSnapshot.value.orientationType),
      },
      {
        label: 'Orientation angle',
        value: computed(() =>
          screenSnapshot.value.orientationAngle !== undefined
            ? `${screenSnapshot.value.orientationAngle}°`
            : undefined,
        ),
      },
      {
        label: 'Color depth',
        value: computed(() => `${screenSnapshot.value.colorDepth} bits`),
      },
      {
        label: 'Pixel ratio',
        value: computed(() => `${screenSnapshot.value.pixelRatio} dppx`),
      },
      {
        label: 'Window size',
        value: computed(() => `${width.value} x ${height.value}`),
      },
    ],
  },
  {
    name: 'Device',
    information: [
      {
        label: 'Browser vendor',
        value: computed(() => navigator.vendor),
      },
      {
        label: 'Languages',
        value: computed(() => navigator.languages.join(', ')),
      },
      {
        label: 'Platform',
        value: computed(() => navigator.platform),
      },
      {
        label: 'User agent',
        value: computed(() => navigator.userAgent),
      },
    ],
  },
];
</script>

<template>
  <c-card v-for="{ name, information } in sections" :key="name" :title="name">
    <n-grid cols="1 400:2" x-gap="12" y-gap="12">
      <n-gi v-for="{ label, value: { value } } in information" :key="label" class="information">
        <div class="label">
          {{ label }}
        </div>

        <div class="value">
          <n-ellipsis v-if="value">
            {{ value }}
          </n-ellipsis>
          <div v-else class="undefined-value">
            unknown
          </div>
        </div>
      </n-gi>
    </n-grid>
  </c-card>
</template>

<style lang="less" scoped>
.information {
  padding: 14px 16px;
  border-radius: 4px;
  background-color: #aaaaaa11;

  .label {
    font-size: 14px;
    opacity: 0.8;
    line-height: 1;
    margin-bottom: 5px;
  }
  .value {
    font-size: 20px;
    font-weight: 400;
  }

  .undefined-value {
    opacity: 0.8;
  }
}
</style>
