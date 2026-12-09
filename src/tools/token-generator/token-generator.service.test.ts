import { describe, expect, it } from 'vitest';
import { createToken } from './token-generator.service';

describe('token-generator', () => {
  describe('createToken', () => {
    it('should generate an empty string when all params are false or length <= 0', () => {
      expect(
        createToken({
          withLowercase: false,
          withUppercase: false,
          withNumbers: false,
          withSymbols: false,
          length: 10,
        }),
      ).toBe('');

      expect(createToken({ length: 0 })).toBe('');
      expect(createToken({ length: -5 })).toBe('');
      expect(createToken({ alphabet: '', length: 16 })).toBe('');
    });

    it('should generate a random string with the specified length', () => {
      const createTokenWithLength = (length: number) =>
        createToken({
          withLowercase: true,
          withUppercase: true,
          withNumbers: true,
          withSymbols: true,
          length,
        });

      expect(createTokenWithLength(5)).toHaveLength(5);
      expect(createTokenWithLength(10)).toHaveLength(10);
      expect(createTokenWithLength(100)).toHaveLength(100);
    });

    it('should generate a random string with all 26 uppercase letters including N', () => {
      const token = createToken({
        withLowercase: false,
        withUppercase: true,
        withNumbers: false,
        withSymbols: false,
        length: 2000,
      });

      expect(token).toHaveLength(2000);
      expect(token).toMatch(/^[A-Z]+$/);
      expect(token).toContain('N');
    });

    it('should generate a random string with all 26 lowercase letters including n', () => {
      const token = createToken({
        withLowercase: true,
        withUppercase: false,
        withNumbers: false,
        withSymbols: false,
        length: 2000,
      });

      expect(token).toHaveLength(2000);
      expect(token).toMatch(/^[a-z]+$/);
      expect(token).toContain('n');
    });

    it('should generate a random string with just numbers if only withNumbers is set', () => {
      const token = createToken({
        withLowercase: false,
        withUppercase: false,
        withNumbers: true,
        withSymbols: false,
        length: 256,
      });

      expect(token).toHaveLength(256);
      expect(token).toMatch(/^[0-9]+$/);
    });

    it('should generate a random string with just symbols if only withSymbols is set', () => {
      const token = createToken({
        withLowercase: false,
        withUppercase: false,
        withNumbers: false,
        withSymbols: true,
        length: 256,
      });

      expect(token).toHaveLength(256);
      expect(token).toMatch(/^[.,;:!?/\-"'#{([-|\\@)\]=}*+]+$/);
    });

    it('should generate a random string with just letters (case insensitive) with withLowercase and withUppercase', () => {
      const token = createToken({
        withLowercase: true,
        withUppercase: true,
        withNumbers: false,
        withSymbols: false,
        length: 256,
      });

      expect(token).toHaveLength(256);
      expect(token).toMatch(/^[a-zA-Z]+$/);
    });
  });
});
