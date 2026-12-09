import { describe, expect, it } from 'vitest';
import { computeHmac } from './hmac-generator.service';

describe('hmac-generator.service', () => {
  it('computes RFC 4231 HMAC-SHA256 with hex key and NIST HMAC-SHA3-256 vectors', () => {
    // RFC 4231 Test Case 1: Key = 20 bytes of 0x0b, Data = "Hi There"
    expect(
      computeHmac({
        plainText: 'Hi There',
        secret: '0b'.repeat(20),
        keyEncoding: 'Hex',
        algo: 'SHA256',
        encoding: 'Hex',
      }),
    ).toBe('b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');

    // NIST CSD HMAC-SHA3-256 Sample #1: Key = 000102..1f (32 bytes), Msg = "Sample message for keylen<blocklen"
    const nistKeyHex = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0')).join('');
    expect(
      computeHmac({
        plainText: 'Sample message for keylen<blocklen',
        secret: nistKeyHex,
        keyEncoding: 'Hex',
        algo: 'SHA3-256',
        encoding: 'Hex',
      }),
    ).toBe('4fe8e202c4f058e8dddc23d8c34e467343e23555e24fc2f025d598f558f67205');
  });

  it('rejects invalid hex or base64 keys cleanly', () => {
    expect(() =>
      computeHmac({
        plainText: 'hello',
        secret: 'abc',
        keyEncoding: 'Hex',
      }),
    ).toThrow(/hexadecimal/);

    expect(() =>
      computeHmac({
        plainText: 'hello',
        secret: 'not-valid-b64!',
        keyEncoding: 'Base64',
      }),
    ).toThrow(/Base64/);
  });
});
