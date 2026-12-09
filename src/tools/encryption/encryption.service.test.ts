import { describe, expect, it } from 'vitest';
import {
  decryptAesGcm,
  decryptText,
  encryptAesGcm,
  encryptText,
} from './encryption.service';

describe('encryption.service', () => {
  it('encrypts and decrypts UTF-8 text with authenticated AES-256-GCM (v1 format)', async () => {
    const plaintext = 'Confidential message 🔐 café';
    const passphrase = 'correct-horse-battery-staple';

    const ciphertext = await encryptAesGcm(plaintext, passphrase);
    expect(ciphertext.startsWith('v1:')).toBe(true);

    // Random salt & IV produce distinct ciphertexts each run
    const ciphertext2 = await encryptAesGcm(plaintext, passphrase);
    expect(ciphertext2).not.toBe(ciphertext);

    const decrypted = await decryptAesGcm(ciphertext, passphrase);
    expect(decrypted).toBe(plaintext);
  });

  it('detects wrong passphrase and tampered ciphertext in AES-256-GCM', async () => {
    const ciphertext = await encryptAesGcm('secret payload', 'pass-1', { iterations: 1000 });

    await expect(decryptAesGcm(ciphertext, 'wrong-pass', { iterations: 1000 })).rejects.toThrow(/Authentication failed/);

    // Flip last byte of base64 decoded bytes to tamper with GCM auth tag
    const rawB64 = ciphertext.slice(3);
    const bytes = Uint8Array.from(atob(rawB64), c => c.charCodeAt(0));
    bytes[bytes.length - 1] ^= 0xFF;
    const tampered = `v1:${btoa(String.fromCharCode(...bytes))}`;

    await expect(decryptAesGcm(tampered, 'pass-1', { iterations: 1000 })).rejects.toThrow(/Authentication failed/);
  });

  it('supports legacy CryptoJS ciphers and rejects wrong passphrase instead of returning empty string', async () => {
    const encrypted = await encryptText({
      text: 'Legacy payload',
      passphrase: 'secret-password',
      algo: 'AES',
    });

    expect(await decryptText({ ciphertext: encrypted, passphrase: 'secret-password', algo: 'AES' })).toBe('Legacy payload');
    await expect(decryptText({ ciphertext: encrypted, passphrase: 'wrong-password', algo: 'AES' })).rejects.toThrow(/Unable to decrypt/);
  });
});
