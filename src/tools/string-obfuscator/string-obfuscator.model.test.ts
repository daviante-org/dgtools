import { describe, expect, it } from 'vitest';
import { obfuscateString } from './string-obfuscator.model';

describe('string-obfuscator model', () => {
  describe('obfuscateString', () => {
    it('replaces characters in the middle of the string and masks completely when length <= keepFirst + keepLast', () => {
      expect(obfuscateString('1234567890')).toBe('1234******');
      expect(obfuscateString('1234567890', { replacementChar: 'x' })).toBe('1234xxxxxx');
      expect(obfuscateString('1234567890', { keepFirst: 5 })).toBe('12345*****');
      expect(obfuscateString('1234567890', { keepFirst: 0, keepLast: 5 })).toBe('*****67890');
      expect(obfuscateString('1234567890', { keepFirst: 5, keepLast: 5 })).toBe('**********');
      expect(obfuscateString('short', { keepFirst: 4, keepLast: 4 })).toBe('*****');
      expect(obfuscateString('1234567890', { keepFirst: 2, keepLast: 2, replacementChar: 'x' })).toBe('12xxxxxx90');
    });

    it('preserves full Unicode code points (astral emojis) without splitting surrogate pairs', () => {
      expect(obfuscateString('🔐🎉🚀🔥🌟', { keepFirst: 1, keepLast: 1 })).toBe('🔐***🌟');
    });

    it('by default, the spaces are kept, they can be removed with the keepSpace option', () => {
      expect(obfuscateString('12345 67890')).toBe('1234* *****');
      expect(obfuscateString('12345 67890', { keepSpace: false })).toBe('1234*******');
    });
  });
});
