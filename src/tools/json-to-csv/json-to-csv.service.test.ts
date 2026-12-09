import { describe, expect, it } from 'vitest';
import { convertArrayToCsv, getHeaders } from './json-to-csv.service';

describe('json-to-csv service', () => {
  describe('getHeaders', () => {
    it('extracts all the keys from the array of objects', () => {
      expect(getHeaders({ array: [{ a: 1, b: 2 }, { a: 3, c: 4 }] })).toEqual(['a', 'b', 'c']);
    });

    it('returns an empty array if the array is empty', () => {
      expect(getHeaders({ array: [] })).toEqual([]);
    });
  });

  describe('convertArrayToCsv', () => {
    it('converts an array of objects to a CSV string', () => {
      const array = [
        { a: 1, b: 2 },
        { a: 3, b: 4 },

      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        1,2
        3,4"
      `);
    });

    it('converts an array of objects with different keys to a CSV string', () => {
      const array = [
        { a: 1, b: 2 },
        { a: 3, c: 4 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b,c
        1,2,
        3,,4"
      `);
    });

    it('when a value is null, it is converted to the string "null"', () => {
      const array = [
        { a: null, b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        null,2"
      `);
    });

    it('when a value is undefined, it is converted to an empty string', () => {
      const array = [
        { a: undefined, b: 2 },
        { b: 3 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        ,2
        ,3"
      `);
    });

    it('when a value contains a comma, it is wrapped in double quotes', () => {
      const array = [
        { a: 'hello, world', b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        \\"hello, world\\",2"
      `);
    });

    it('when a value contains a double quote, it is escaped with another double quote and wrapped in quotes', () => {
      const array = [
        { a: 'hello "world"', b: 2 },
      ];

      expect(convertArrayToCsv({ array })).toMatchInlineSnapshot(`
        "a,b
        \\"hello \\"\\"world\\"\\"\\",2"
      `);
    });

    it('quotes headers and multiline values according to RFC 4180', () => {
      const array = [
        { 'col,1': 'line1\nline2', 'col"2': 'cr\rval' },
      ];

      expect(convertArrayToCsv({ array })).toBe('"col,1","col""2"\n"line1\nline2","cr\rval"');
    });

    it('does not leak Object.prototype properties for missing keys', () => {
      const array: Record<string, unknown>[] = [
        { toString: 'custom', constructor: 'ctor', a: 1 },
        { a: 2 },
      ];

      expect(convertArrayToCsv({ array })).toBe('toString,constructor,a\ncustom,ctor,1\n,,2');
    });

    it('prefixes dangerous spreadsheet formula cells when preventCsvInjection is true', () => {
      const array = [
        {
          eq: '=SUM(A1:A2)',
          plus: '+1+1',
          minus: '-1+1',
          at: '@SUM(A1)',
          tab: '\t=1',
          cr: '\r=1',
          negNum: -42,
        },
      ];

      expect(convertArrayToCsv({ array, preventCsvInjection: true })).toBe(
        'eq,plus,minus,at,tab,cr,negNum\n\'=SUM(A1:A2),\'+1+1,\'-1+1,\'@SUM(A1),\'\t=1,"\'\r=1",-42',
      );
    });
  });
});
