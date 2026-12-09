import { describe, expect, it } from 'vitest';
import {
  base32toHex,
  buildKeyUri,
  generateHOTP,
  generateSecret,
  generateTOTP,
  hexToBytes,
  verifyHOTP,
  verifyTOTP,
} from './otp.service';

describe('otp functions', () => {
  describe('hexToBytes', () => {
    it('converts a hex string to a byte array with proper left-padding on odd lengths', () => {
      expect(hexToBytes('')).toEqual([]);
      expect(hexToBytes('1')).toEqual([1]);
      expect(hexToBytes('ffffff')).toEqual([255, 255, 255]);
      expect(hexToBytes('000000000')).toEqual([0, 0, 0, 0, 0]);
      expect(hexToBytes('a3218bcef89')).toEqual([10, 50, 24, 188, 239, 137]);
      expect(hexToBytes('063679ca')).toEqual([6, 54, 121, 202]);
      expect(hexToBytes('0102030405060708090a0b0c0d0e0f')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    });
  });

  describe('base32toHex', () => {
    it('converts RFC 4648 base32 strings to hex discarding incomplete trailing padding bits', () => {
      expect(base32toHex('ABCDEF==')).toEqual('004432');
      expect(base32toHex('7777====')).toEqual('ffff');
      expect(base32toHex('JBSWY3DPEHPK3PXP')).toEqual('48656c6c6f21deadbeef');
      // 128-bit (16-byte / 26 Base32 char) secret: '1234567890123456'
      expect(base32toHex('GEZDGNBVGY3TQOJQGEZDGNBVGY======')).toEqual('31323334353637383930313233343536');
      expect(base32toHex('GEZD GNBV-GY3T QOJQ GEZD GNBV GY')).toEqual('31323334353637383930313233343536');
    });

    it('is case-insensitive', () => {
      expect(base32toHex('ABCDEF')).toEqual(base32toHex('abcdef'));
    });

    it('throws on empty or invalid base32 secrets', () => {
      expect(() => base32toHex('')).toThrow('Invalid Base32 secret');
      expect(() => base32toHex('====')).toThrow('Invalid Base32 secret');
      expect(() => base32toHex('INVALID189!')).toThrow('Invalid Base32 secret');
    });
  });

  describe('generateSecret', () => {
    it('generates a 32-character (160-bit) RFC 4226 Base32 secret by default', () => {
      const secret = generateSecret();
      expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    });
  });

  describe('generateHOTP', () => {
    it('generates HOTP codes for a given counter (RFC 4226 / test vectors)', () => {
      const key = 'JBSWY3DPEHPK3PXP';
      const hotpCodes = ['282760', '996554', '602287', '143627', '960129'];

      for (const [counter, code] of hotpCodes.entries()) {
        expect(generateHOTP({ key, counter })).toEqual(code);
      }

      // RFC 4226 Appendix D SHA-1 secret = "12345678901234567890"
      const rfcSecret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
      const rfcExpected = ['755224', '287082', '359152', '969429', '338314', '254676', '287922', '162583', '399871', '520489'];
      for (const [counter, code] of rfcExpected.entries()) {
        expect(generateHOTP({ key: rfcSecret, counter })).toEqual(code);
      }
    });
  });

  describe('verifyHOTP', () => {
    it('validates hotp for a given secret and clamps negative lower window bound at 0', () => {
      const key = 'JBSWY3DPEHPK3PXP';
      const hotpCodes = ['282760', '996554', '602287', '143627', '960129'];

      for (const [counter, token] of hotpCodes.entries()) {
        expect(verifyHOTP({ token, key, counter, window: 0 })).toEqual(true);
      }

      expect(verifyHOTP({ token: '282760', key, counter: 0, window: 2 })).toEqual(true);
      expect(verifyHOTP({ token: 'INVALID', key })).toEqual(false);
    });

    it('does not validate hotp out of sync', () => {
      const key = 'JBSWY3DPEHPK3PXP';
      const token = '282760';

      expect(verifyHOTP({ token, key, counter: 5, window: 2 })).toEqual(false);
      expect(verifyHOTP({ token, key, counter: 5, window: 5 })).toEqual(true);
    });
  });

  describe('generateTOTP', () => {
    it('generates TOTP codes including RFC 6238 SHA-1 vectors', () => {
      const key = 'JBSWY3DPEHPK3PXP';

      const codes = [
        { token: '282760', now: 0 },
        { token: '341128', now: 1465324707000 },
        { token: '089029', now: 1365324707000 },
      ];

      for (const { token, now } of codes) {
        expect(generateTOTP({ key, now })).toEqual(token);
      }

      // RFC 6238 Appendix B (6-digit SHA-1 = last 6 digits of 8-digit vector)
      const rfcKey = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
      expect(generateTOTP({ key: rfcKey, now: 59000 })).toEqual('287082');
      expect(generateTOTP({ key: rfcKey, now: 1111111109000 })).toEqual('081804');
      expect(generateTOTP({ key: rfcKey, now: 1234567890000 })).toEqual('005924');
    });
  });

  describe('verifyTOTP', () => {
    it('verifies TOTP in sync codes against a key', () => {
      const key = 'JBSWY3DPEHPK3PXP';

      const codes = [
        { token: '282760', now: 0 },
        { token: '341128', now: 1465324707000 },
        { token: '089029', now: 1365324707000 },
      ];

      for (const { token, now } of codes) {
        expect(verifyTOTP({ key, token, now })).toEqual(true);
      }
    });

    it('does not validate totp out of sync', () => {
      const key = 'JBSWY3DPEHPK3PXP';
      const token = '635183';
      const now = 1661266455000;

      expect(verifyTOTP({ key, token, now, window: 2 })).toEqual(true);
      expect(verifyTOTP({ key, token, now, window: 1 })).toEqual(false);
    });
  });

  describe('buildKeyUri', () => {
    it('builds a key uri string', () => {
      expect(buildKeyUri({ secret: 'JBSWY3DPEHPK3PXP' })).toEqual(
        'otpauth://totp/DGTools:demo-user?issuer=DGTools&secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30',
      );

      expect(
        buildKeyUri({
          secret: 'JBSWY3DPEHPK3PXP',
          app: 'app-name',
          account: 'account',
          algorithm: 'algo',
          digits: 7,
          period: 10,
        }),
      ).toEqual(
        'otpauth://totp/app-name:account?issuer=app-name&secret=JBSWY3DPEHPK3PXP&algorithm=algo&digits=7&period=10',
      );
    });
  });
});
