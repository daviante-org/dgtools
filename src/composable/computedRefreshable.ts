import { computedAsync, useThrottleFn } from '@vueuse/core';
import { computed, ref } from 'vue';

export { computedRefreshable, computedRefreshableAsync };

function computedRefreshable<T>(getter: () => T, { throttle }: { throttle?: number } = {}) {
  const version = ref(0);

  const triggerRefresh = () => {
    version.value += 1;
  };

  const update = throttle ? useThrottleFn(triggerRefresh, throttle) : triggerRefresh;

  const computedValue = computed<T>(() => {
    // Track manual refresh counter alongside reactive deps inside getter() — executes getter() only ONCE per change!
    void version.value;
    return getter();
  });

  return [computedValue, update] as const;
}

function computedRefreshableAsync<T>(getter: () => Promise<T>, defaultValue?: T) {
  const version = ref(0);
  const update = () => {
    version.value += 1;
  };

  const computedValue = computedAsync(
    async () => {
      void version.value;
      return await getter();
    },
    defaultValue,
    {
      onError: () => {
        // Prevent unhandled promise rejections in background watchers
      },
    },
  );

  return [computedValue, update] as const;
}
