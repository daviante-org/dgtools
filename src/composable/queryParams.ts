import { useRouteQuery } from '@vueuse/router';
import { type Ref, computed, ref, watch } from 'vue';
import { useStorage } from '@vueuse/core';

export { useQueryParam, useQueryParamOrStorage };

export interface UseQueryParamOptions<T> {
  name: string
  defaultValue: T
  min?: number
  max?: number
  integer?: boolean
  allowedValues?: readonly T[]
}

function normalizeQueryString(raw: unknown): string | undefined {
  if (Array.isArray(raw)) {
    const first = raw.find(item => typeof item === 'string');
    return typeof first === 'string' ? first : undefined;
  }
  return typeof raw === 'string' ? raw : undefined;
}

function stripDangerousKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      clean[k] = stripDangerousKeys(v);
    }
    return clean;
  }
  return value;
}

function createTransformer<T>(options: {
  defaultValue: T
  min?: number
  max?: number
  integer?: boolean
  allowedValues?: readonly T[]
}) {
  const { defaultValue, min, max, integer, allowedValues } = options;
  const type = typeof defaultValue;

  const applyAllowlist = (parsed: T): T => {
    if (allowedValues && allowedValues.length > 0 && !allowedValues.includes(parsed)) {
      return defaultValue;
    }
    return parsed;
  };

  if (type === 'number') {
    return {
      fromQuery(raw: unknown): T {
        const str = normalizeQueryString(raw);
        if (str === undefined || str.trim() === '') {
          return defaultValue;
        }
        let num = Number(str);
        if (!Number.isFinite(num)) {
          return defaultValue;
        }
        if (integer) {
          num = Math.trunc(num);
        }
        if (min !== undefined && num < min) {
          num = min;
        }
        if (max !== undefined && num > max) {
          num = max;
        }
        return applyAllowlist(num as unknown as T);
      },
      toQuery: (value: T) => String(value),
    };
  }

  if (type === 'boolean') {
    return {
      fromQuery(raw: unknown): T {
        const str = normalizeQueryString(raw);
        if (str === undefined) {
          return defaultValue;
        }
        const lower = str.toLowerCase();
        if (lower !== 'true' && lower !== 'false') {
          return defaultValue;
        }
        return applyAllowlist((lower === 'true') as unknown as T);
      },
      toQuery: (value: T) => (value ? 'true' : 'false'),
    };
  }

  if (type === 'object' && defaultValue !== null) {
    return {
      fromQuery(raw: unknown): T {
        const str = normalizeQueryString(raw);
        if (str === undefined || str.trim() === '') {
          return defaultValue;
        }
        try {
          return applyAllowlist(stripDangerousKeys(JSON.parse(str)) as T);
        }
        catch (_) {
          return defaultValue;
        }
      },
      toQuery: (value: T) => JSON.stringify(value),
    };
  }

  return {
    fromQuery(raw: unknown): T {
      const str = normalizeQueryString(raw);
      if (str === undefined) {
        return defaultValue;
      }
      return applyAllowlist(str as unknown as T);
    },
    toQuery: (value: T) => String(value ?? ''),
  };
}

function useQueryParam<T>(options: UseQueryParamOptions<T>) {
  const transformer = createTransformer(options);
  const proxy = useRouteQuery<string | string[] | null>(options.name, transformer.toQuery(options.defaultValue));

  return computed<T>({
    get() {
      return transformer.fromQuery(proxy.value);
    },
    set(value) {
      const sanitized = transformer.fromQuery(transformer.toQuery(value));
      proxy.value = transformer.toQuery(sanitized);
    },
  });
}

function useQueryParamOrStorage<T>({
  name,
  storageName,
  defaultValue,
  min,
  max,
  integer,
  allowedValues,
}: UseQueryParamOptions<T> & { storageName: string }) {
  const transformer = createTransformer({ defaultValue, min, max, integer, allowedValues });

  const storageRef = useStorage(storageName, defaultValue);
  const proxy = useRouteQuery<string | string[] | undefined>(name, undefined);

  const initialFromUrl = normalizeQueryString(proxy.value);
  const initialValue: T = initialFromUrl !== undefined
    ? transformer.fromQuery(initialFromUrl)
    : transformer.fromQuery(transformer.toQuery(storageRef.value as T));

  const r = ref(initialValue) as Ref<T>;

  let syncingFromRoute = false;

  watch(
    () => proxy.value,
    (newQuery) => {
      const normalized = normalizeQueryString(newQuery);
      if (normalized !== undefined) {
        const nextVal = transformer.fromQuery(normalized);
        if (nextVal !== r.value) {
          syncingFromRoute = true;
          r.value = nextVal;
          storageRef.value = nextVal as never;
          syncingFromRoute = false;
        }
      }
    },
  );

  watch(
    () => r.value,
    (value) => {
      if (syncingFromRoute) {
        return;
      }
      storageRef.value = value as never;
      proxy.value = transformer.toQuery(value);
    },
    { deep: true },
  );

  return r;
}
