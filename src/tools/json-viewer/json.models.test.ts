import { describe, expect, it } from 'vitest';
import { formatJson, sortObjectKeys } from './json.models';

describe('json models', () => {
  describe('sortObjectKeys', () => {
    it('the object keys are recursively sorted alphabetically', () => {
      expect(JSON.stringify(sortObjectKeys({ b: 2, a: 1 }))).to.deep.equal(JSON.stringify({ a: 1, b: 2 }));
      // To unsure that this way of testing is working
      expect(JSON.stringify(sortObjectKeys({ b: 2, a: 1 }))).to.not.deep.equal(JSON.stringify({ b: 2, a: 1 }));

      expect(JSON.stringify(sortObjectKeys({ b: 2, a: 1, d: { j: 7, a: [{ z: 9, y: 8 }] }, c: 3 }))).to.deep.equal(
        JSON.stringify({ a: 1, b: 2, c: 3, d: { a: [{ y: 8, z: 9 }], j: 7 } }),
      );
    });

    it('preserves own __proto__, constructor, and toString keys without prototype pollution', () => {
      const formatted = formatJson({
        rawJson: '{"z": 1, "__proto__": {"b": 2, "a": 1}, "constructor": "ok", "toString": "str"}',
        sortKeys: true,
        indentSize: 0,
      });

      expect(formatted).toBe('{"__proto__":{"a":1,"b":2},"constructor":"ok","toString":"str","z":1}');
      expect(({} as Record<string, unknown>).a).toBeUndefined();
    });

    it('formats falsy JSON root primitives and clamps indent size', () => {
      expect(formatJson({ rawJson: 'false' })).toBe('false');
      expect(formatJson({ rawJson: 'null' })).toBe('null');
      expect(formatJson({ rawJson: '0' })).toBe('0');
      expect(formatJson({ rawJson: '{"a":1}', indentSize: -5 })).toBe('{"a":1}');
      expect(formatJson({ rawJson: '{"a":1}', indentSize: 99 })).toBe(`{\n${' '.repeat(10)}"a": 1\n}`);
    });
  });
});
