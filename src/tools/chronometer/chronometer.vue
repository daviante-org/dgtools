<script setup lang="ts">
import { useRafFn } from '@vueuse/core';

import { formatMs } from './chronometer.service';

const isRunning = ref(false);
const counter = ref(0);

let previousRafDate = performance.now();
const { pause: pauseRaf, resume: resumeRaf } = useRafFn(
  () => {
    const now = performance.now();
    const deltaMs = now - previousRafDate;
    previousRafDate = now;
    counter.value += deltaMs;
  },
  { immediate: false },
);

function resume() {
  previousRafDate = performance.now();
  resumeRaf();
  isRunning.value = true;
}

function pause() {
  pauseRaf();
  isRunning.value = false;
}

function reset() {
  counter.value = 0;
  previousRafDate = performance.now();
}
</script>

<template>
  <div>
    <c-card>
      <div class="duration">
        {{ formatMs(counter) }}
      </div>
    </c-card>
    <div mt-5 flex justify-center gap-3>
      <c-button v-if="!isRunning" type="primary" @click="resume">
        <icon-mdi-play text-16px />
        Start
      </c-button>
      <c-button v-else type="warning" @click="pause">
        <icon-mdi-pause text-16px />
        Stop
      </c-button>

      <c-button @click="reset">
        <icon-mdi-restart text-16px />
        Reset
      </c-button>
    </div>
  </div>
</template>

<style lang="less" scoped>
.duration {
  text-align: center;
  font-size: 40px;
  font-family: monospace;
  margin: 20px 0;
}
</style>
