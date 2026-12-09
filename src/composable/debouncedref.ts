import { tryOnScopeDispose } from '@vueuse/core';
import _ from 'lodash';
import { customRef, ref } from 'vue';

function useDebouncedRef<T>(initialValue: T, delay: number, immediate: boolean = false) {
  const state = ref(initialValue);
  let cancelPending: (() => void) | undefined;

  const debouncedRef = customRef<T>((track, trigger) => {
    const debouncedSet = _.debounce(
      (value: T) => {
        state.value = value as never;
        trigger();
      },
      delay,
      { leading: immediate },
    );
    cancelPending = () => debouncedSet.cancel();

    return {
      get() {
        track();
        return state.value as T;
      },
      set: debouncedSet,
    };
  });

  tryOnScopeDispose(() => cancelPending?.());

  return debouncedRef;
}

export default useDebouncedRef;
