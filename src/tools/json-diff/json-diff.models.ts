import _ from 'lodash';
import type { Difference, DifferenceStatus } from './json-diff.types';

export { diff };

function getOwnProperty(obj: Record<string, unknown> | undefined, key: string): unknown {
  return obj !== undefined && Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
}

function diff(
  obj: unknown,
  newObj: unknown,
  { onlyShowDifferences = false }: { onlyShowDifferences?: boolean } = {},
): Difference {
  if (getType(obj) === 'array' && getType(newObj) === 'array') {
    return {
      key: '',
      type: 'array',
      children: diffArrays(obj as unknown[], newObj as unknown[], { onlyShowDifferences }),
      oldValue: obj,
      value: newObj,
      status: getStatus(obj, newObj),
    };
  }

  if (getType(obj) === 'object' && getType(newObj) === 'object') {
    return {
      key: '',
      type: 'object',
      children: diffObjects(obj as Record<string, unknown>, newObj as Record<string, unknown>, { onlyShowDifferences }),
      oldValue: obj,
      value: newObj,
      status: getStatus(obj, newObj),
    };
  }

  return {
    key: '',
    type: 'value',
    oldValue: obj,
    value: newObj,
    status: getStatus(obj, newObj),
  };
}

function diffObjects(
  obj: Record<string, unknown> | undefined,
  newObj: Record<string, unknown> | undefined,
  { onlyShowDifferences = false }: { onlyShowDifferences?: boolean } = {},
): Difference[] {
  const keys = Array.from(new Set([...Object.keys(obj ?? {}), ...Object.keys(newObj ?? {})]));
  return keys
    .map(key => createDifference(getOwnProperty(obj, key), getOwnProperty(newObj, key), key, { onlyShowDifferences }))
    .filter(diff => !onlyShowDifferences || diff.status !== 'unchanged');
}

function createDifference(
  value: unknown,
  newValue: unknown,
  key: string | number,
  { onlyShowDifferences = false }: { onlyShowDifferences?: boolean } = {},
): Difference {
  const oldType = getType(value);
  const newType = getType(newValue);

  if (
    (oldType === 'object' && newType === 'object')
    || (value === undefined && newType === 'object')
    || (oldType === 'object' && newValue === undefined)
  ) {
    return {
      key,
      type: 'object',
      children: diffObjects(
        (value ?? {}) as Record<string, unknown>,
        (newValue ?? {}) as Record<string, unknown>,
        { onlyShowDifferences },
      ),
      oldValue: value,
      value: newValue,
      status: getStatus(value, newValue),
    };
  }

  if (
    (oldType === 'array' && newType === 'array')
    || (value === undefined && newType === 'array')
    || (oldType === 'array' && newValue === undefined)
  ) {
    return {
      key,
      type: 'array',
      children: diffArrays(
        (value ?? []) as unknown[],
        (newValue ?? []) as unknown[],
        { onlyShowDifferences },
      ),
      value: newValue,
      oldValue: value,
      status: getStatus(value, newValue),
    };
  }

  return {
    key,
    type: 'value',
    value: newValue,
    oldValue: value,
    status: getStatus(value, newValue),
  };
}

function diffArrays(
  arr: unknown[] | undefined,
  newArr: unknown[] | undefined,
  { onlyShowDifferences = false }: { onlyShowDifferences?: boolean } = {},
): Difference[] {
  const maxLength = Math.max(0, arr?.length ?? 0, newArr?.length ?? 0);
  return Array.from({ length: maxLength }, (_, i) =>
    createDifference(
      arr !== undefined && Object.prototype.hasOwnProperty.call(arr, i) ? arr[i] : undefined,
      newArr !== undefined && Object.prototype.hasOwnProperty.call(newArr, i) ? newArr[i] : undefined,
      i,
      { onlyShowDifferences },
    ),
  ).filter(diff => !onlyShowDifferences || diff.status !== 'unchanged');
}

function getType(value: unknown): 'object' | 'array' | 'value' {
  if (value === null) {
    return 'value';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  if (typeof value === 'object') {
    return 'object';
  }
  return 'value';
}

function getStatus(value: unknown, newValue: unknown): DifferenceStatus {
  if (value === undefined) {
    return 'added';
  }

  if (newValue === undefined) {
    return 'removed';
  }

  const bothAreObjects = getType(value) === 'object' && getType(newValue) === 'object';
  const bothAreArrays = getType(value) === 'array' && getType(newValue) === 'array';
  const bothAreDeepEqual = _.isEqual(value, newValue);

  if (bothAreDeepEqual) {
    return 'unchanged';
  }

  if (bothAreObjects || bothAreArrays) {
    return 'children-updated';
  }

  return 'updated';
}
