import { describe, expect, it } from 'vitest';
import { diff } from './json-diff.models';

describe('json-diff models', () => {
  describe('diff', () => {
    it('list object differences', () => {
      const obj = { a: 1, b: 2 };
      const newObj = { a: 1, b: 2, c: 3 };
      const result = diff(obj, newObj);

      expect(result).toEqual({
        key: '',
        type: 'object',
        children: [
          {
            key: 'a',
            type: 'value',
            value: 1,
            oldValue: 1,
            status: 'unchanged',
          },
          {
            key: 'b',
            type: 'value',
            value: 2,
            oldValue: 2,
            status: 'unchanged',
          },
          {
            key: 'c',
            type: 'value',
            value: 3,
            oldValue: undefined,
            status: 'added',
          },
        ],
        oldValue: { a: 1, b: 2 },
        value: { a: 1, b: 2, c: 3 },
        status: 'children-updated',
      });
    });

    it('list array differences', () => {
      const obj = [1, 2];
      const newObj = [1, 2, 3];
      const result = diff(obj, newObj);

      expect(result).toEqual({
        key: '',
        type: 'array',
        children: [
          {
            key: 0,
            type: 'value',
            value: 1,
            oldValue: 1,
            status: 'unchanged',
          },
          {
            key: 1,
            type: 'value',
            value: 2,
            oldValue: 2,
            status: 'unchanged',
          },
          {
            key: 2,
            type: 'value',
            value: 3,
            oldValue: undefined,
            status: 'added',
          },
        ],
        oldValue: [1, 2],
        value: [1, 2, 3],
        status: 'children-updated',
      });
    });

    it('does not collide with Object.prototype keys like toString, valueOf, or constructor', () => {
      const result = diff({}, { toString: 'custom', valueOf: 42, constructor: 'ctor' });

      expect(result).toEqual({
        key: '',
        type: 'object',
        children: [
          {
            key: 'toString',
            type: 'value',
            oldValue: undefined,
            value: 'custom',
            status: 'added',
          },
          {
            key: 'valueOf',
            type: 'value',
            oldValue: undefined,
            value: 42,
            status: 'added',
          },
          {
            key: 'constructor',
            type: 'value',
            oldValue: undefined,
            value: 'ctor',
            status: 'added',
          },
        ],
        oldValue: {},
        value: { toString: 'custom', valueOf: 42, constructor: 'ctor' },
        status: 'children-updated',
      });
    });

    it('emits value updated diff when property changes from object/array to primitive instead of spreading chars', () => {
      const result = diff({ prop: { a: 1 }, list: [1, 2] }, { prop: 'abc', list: 'xyz' });

      expect(result).toEqual({
        key: '',
        type: 'object',
        children: [
          {
            key: 'prop',
            type: 'value',
            oldValue: { a: 1 },
            value: 'abc',
            status: 'updated',
          },
          {
            key: 'list',
            type: 'value',
            oldValue: [1, 2],
            value: 'xyz',
            status: 'updated',
          },
        ],
        oldValue: { prop: { a: 1 }, list: [1, 2] },
        value: { prop: 'abc', list: 'xyz' },
        status: 'children-updated',
      });
    });

    it('handles added and removed nested objects and arrays symmetrically', () => {
      const result = diff({ removedArr: [10], removedObj: { x: 1 } }, { addedArr: [20], addedObj: { y: 2 } });

      expect(result).toEqual({
        key: '',
        type: 'object',
        children: [
          {
            key: 'removedArr',
            type: 'array',
            children: [
              {
                key: 0,
                type: 'value',
                oldValue: 10,
                value: undefined,
                status: 'removed',
              },
            ],
            oldValue: [10],
            value: undefined,
            status: 'removed',
          },
          {
            key: 'removedObj',
            type: 'object',
            children: [
              {
                key: 'x',
                type: 'value',
                oldValue: 1,
                value: undefined,
                status: 'removed',
              },
            ],
            oldValue: { x: 1 },
            value: undefined,
            status: 'removed',
          },
          {
            key: 'addedArr',
            type: 'array',
            children: [
              {
                key: 0,
                type: 'value',
                oldValue: undefined,
                value: 20,
                status: 'added',
              },
            ],
            oldValue: undefined,
            value: [20],
            status: 'added',
          },
          {
            key: 'addedObj',
            type: 'object',
            children: [
              {
                key: 'y',
                type: 'value',
                oldValue: undefined,
                value: 2,
                status: 'added',
              },
            ],
            oldValue: undefined,
            value: { y: 2 },
            status: 'added',
          },
        ],
        oldValue: { removedArr: [10], removedObj: { x: 1 } },
        value: { addedArr: [20], addedObj: { y: 2 } },
        status: 'children-updated',
      });
    });
  });
});
