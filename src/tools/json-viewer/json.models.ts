import { type MaybeRef, get } from '@vueuse/core';
import JSON5 from 'json5';

export { sortObjectKeys, formatJson };

function sortObjectKeys<T>(obj: T): T {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sortObjectKeys) as unknown as T;
  }

  return Object.keys(obj)
    .sort((a, b) => a.localeCompare(b))
    .reduce((sortedObj, key) => {
      Object.defineProperty(sortedObj, key, {
        value: sortObjectKeys((obj as Record<string, unknown>)[key]),
        enumerable: true,
        configurable: true,
        writable: true,
      });
      return sortedObj;
    }, {} as Record<string, unknown>) as T;
}

function clampIndentSize(value: number | null | undefined, fallback = 3): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
  return Math.min(10, Math.max(0, num));
}

function formatJson({
  rawJson,
  sortKeys = true,
  indentSize = 3,
}: {
  rawJson: MaybeRef<string>
  sortKeys?: MaybeRef<boolean>
  indentSize?: MaybeRef<number | null | undefined>
}) {
  const parsedObject = JSON5.parse(get(rawJson));

  return JSON.stringify(
    get(sortKeys) ? sortObjectKeys(parsedObject) : parsedObject,
    null,
    clampIndentSize(get(indentSize)),
  );
}
