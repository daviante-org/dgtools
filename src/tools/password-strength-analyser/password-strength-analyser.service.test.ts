import { describe, expect, it } from 'vitest';
import { getCharsetLength, getPasswordCrackTimeEstimation } from './password-strength-analyser.service';

describe('password-strength-analyser-and-crack-time-estimation', () => {
  describe('getCharsetLength', () => {
    it('the charset length is 26 when the password is only lowercase characters', () => {
      expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyz' })).toBe(26);
    });
    it('the charset length is 26 when the password is only uppercase characters', () => {
      expect(getCharsetLength({ password: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' })).toBe(26);
    });
    it('the charset length is 10 when the password is only digits', () => {
      expect(getCharsetLength({ password: '0123456789' })).toBe(10);
    });
    it('the charset length is 32 when the password is only ASCII special characters', () => {
      expect(getCharsetLength({ password: '-_(' })).toBe(32);
    });
    it('the charset length is 0 when the password is empty', () => {
      expect(getCharsetLength({ password: '' })).toBe(0);
    });
    it('the charset length is 36 when the password is lowercase characters and digits', () => {
      expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyz0123456789' })).toBe(36);
    });
    it('the charset length is 94 when the password has ASCII lowercase, uppercase, digits and special characters', () => {
      expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_(' })).toBe(94);
    });
    it('classifies non-ASCII Unicode letters, CJK, and emojis properly instead of 32 ASCII symbols', () => {
      expect(getCharsetLength({ password: 'éàü' })).toBe(64);
      expect(getCharsetLength({ password: '密码' })).toBe(500);
      expect(getCharsetLength({ password: '🔐🎉' })).toBe(100);
    });
  });

  describe('getPasswordCrackTimeEstimation', () => {
    it('counts Unicode code points instead of UTF-16 surrogate halves', () => {
      const res = getPasswordCrackTimeEstimation({ password: '🔐🎉🚀' });
      expect(res.passwordLength).toBe(3);
    });

    it('penalizes repeated chars, sequential runs, keyboard walks, and common dictionary stems', () => {
      const random12 = getPasswordCrackTimeEstimation({ password: 'k9#Vm2$pQ7!x' });
      const repeated12 = getPasswordCrackTimeEstimation({ password: 'aaaaaaaaaaaa' });
      const sequence12 = getPasswordCrackTimeEstimation({ password: 'abcdef123456' });
      const keyboardWalk = getPasswordCrackTimeEstimation({ password: 'qwertyuiop12' });
      const commonStem = getPasswordCrackTimeEstimation({ password: 'P@ssw0rd123!' });

      expect(repeated12.entropy).toBeLessThan(random12.entropy / 3);
      expect(sequence12.entropy).toBeLessThan(random12.entropy / 2);
      expect(keyboardWalk.entropy).toBeLessThan(random12.entropy / 2);
      expect(commonStem.entropy).toBeLessThan(random12.entropy / 2);
    });

    it('guards extreme entropy overflow cleanly without returning Infinity millennia', () => {
      const huge = getPasswordCrackTimeEstimation({
        password: 'k9#Vm2$pQ7!xZ4@nL8%rT5^wB3&yF6*hJ1(uM0)cX9~vG2+dP7=sA4-qE8_oK5?i',
      });
      expect(huge.crackDurationFormatted).toBe('Centuries+ (> 10^22 years)');
      expect(huge.crackDurationFormatted).not.toContain('Infinity');
      expect(getPasswordCrackTimeEstimation({ password: 'ABCabc123!@#' }).crackDurationFormatted).toBe('1 week, 4 hours');
    });
  });
});
