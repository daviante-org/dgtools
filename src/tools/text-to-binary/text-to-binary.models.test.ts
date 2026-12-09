import { describe, expect, it } from 'vitest';
import { convertAsciiBinaryToText, convertTextToAsciiBinary } from './text-to-binary.models';

describe('text-to-binary', () => {
  describe('convertTextToAsciiBinary', () => {
    it('a text string is converted to its ascii binary representation', () => {
      expect(convertTextToAsciiBinary('A')).toBe('01000001');
      expect(convertTextToAsciiBinary('hello')).toBe('01101000 01100101 01101100 01101100 01101111');
      expect(convertTextToAsciiBinary('')).toBe('');
    });

    it('the separator between octets can be changed', () => {
      expect(convertTextToAsciiBinary('hello', { separator: '' })).toBe('0110100001100101011011000110110001101111');
    });

    it('encodes multi-byte UTF-8 characters into 8-bit octets and round-trips losslessly', () => {
      const euro = '\u20AC';
      const euroBin = convertTextToAsciiBinary(euro);
      expect(euroBin).toBe('11100010 10000010 10101100');
      expect(convertAsciiBinaryToText(euroBin)).toBe(euro);

      const emoji = '\u{1F600}';
      const emojiBin = convertTextToAsciiBinary(emoji);
      expect(emojiBin).toBe('11110000 10011111 10011000 10000000');
      expect(convertAsciiBinaryToText(emojiBin)).toBe(emoji);
    });
  });

  describe('convertAsciiBinaryToText', () => {
    it('an ascii binary string is converted to its text representation', () => {
      expect(convertAsciiBinaryToText('01101000 01100101 01101100 01101100 01101111')).toBe('hello');
      expect(convertAsciiBinaryToText('01000001')).toBe('A');
      expect(convertAsciiBinaryToText('')).toBe('');
    });

    it('ignores whitespace while rejecting non-binary characters', () => {
      expect(convertAsciiBinaryToText('  01000 001 \n ')).toBe('A');
      expect(() => convertAsciiBinaryToText('  01000 001garbage')).toThrow('Invalid binary string');
      expect(() => convertAsciiBinaryToText('01000002')).toThrow('Invalid binary string');
    });

    it('throws an error if the given binary string has no complete octet', () => {
      expect(() => convertAsciiBinaryToText('010000011')).toThrow('Invalid binary string');
      expect(() => convertAsciiBinaryToText('1')).toThrow('Invalid binary string');
    });
  });
});
