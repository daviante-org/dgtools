import { AES, RC4, Rabbit, TripleDES, enc } from 'crypto-js';

export type EncryptionAlgo = 'AES-256-GCM' | 'AES' | 'TripleDES' | 'Rabbit' | 'RC4';

export const ENCRYPTION_ALGO_OPTIONS: { label: string; value: EncryptionAlgo }[] = [
  { label: 'AES-256-GCM (Authenticated — Recommended)', value: 'AES-256-GCM' },
  { label: 'AES-CBC (Legacy CryptoJS — Unauthenticated)', value: 'AES' },
  { label: 'TripleDES (Legacy — Deprecated)', value: 'TripleDES' },
  { label: 'Rabbit (Legacy)', value: 'Rabbit' },
  { label: 'RC4 (Legacy — Insecure)', value: 'RC4' },
];

const PBKDF2_ITERATIONS = 600_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const GCM_TAG_BYTES = 16;

const legacyCiphers = {
  AES,
  TripleDES,
  Rabbit,
  RC4,
} as const;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return globalThis.btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const cleaned = b64.trim();
  if (!cleaned || cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    throw new Error('Invalid Base64 ciphertext payload');
  }
  const binary = globalThis.atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesGcmKey(
  passphrase: string,
  salt: Uint8Array,
  usage: KeyUsage[],
  iterations = PBKDF2_ITERATIONS,
): Promise<CryptoKey> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is not available in this environment');
  }

  const keyMaterial = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

export async function encryptAesGcm(
  plaintext: string,
  passphrase: string,
  { iterations = PBKDF2_ITERATIONS }: { iterations?: number } = {},
): Promise<string> {
  if (!passphrase) {
    throw new Error('Passphrase is required');
  }

  const salt = new Uint8Array(SALT_BYTES);
  const iv = new Uint8Array(IV_BYTES);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesGcmKey(passphrase, salt, ['encrypt'], iterations);
  const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    new TextEncoder().encode(plaintext),
  );

  const ciphertextWithTag = new Uint8Array(encryptedBuffer);
  const combined = new Uint8Array(SALT_BYTES + IV_BYTES + ciphertextWithTag.length);
  combined.set(salt, 0);
  combined.set(iv, SALT_BYTES);
  combined.set(ciphertextWithTag, SALT_BYTES + IV_BYTES);

  return `v1:${bytesToBase64(combined)}`;
}

export async function decryptAesGcm(
  payload: string,
  passphrase: string,
  { iterations = PBKDF2_ITERATIONS }: { iterations?: number } = {},
): Promise<string> {
  if (!passphrase) {
    throw new Error('Passphrase is required');
  }

  const trimmed = payload.trim();
  if (!trimmed.startsWith('v1:')) {
    throw new Error('Invalid AES-256-GCM format: expected ciphertext starting with "v1:"');
  }

  const combined = base64ToBytes(trimmed.slice(3));
  if (combined.length < SALT_BYTES + IV_BYTES + GCM_TAG_BYTES) {
    throw new Error('Ciphertext is truncated or malformed');
  }

  const salt = combined.slice(0, SALT_BYTES);
  const iv = combined.slice(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const ciphertextWithTag = combined.slice(SALT_BYTES + IV_BYTES);

  const key = await deriveAesGcmKey(passphrase, salt, ['decrypt'], iterations);

  try {
    const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertextWithTag as BufferSource,
    );
    return new TextDecoder('utf-8', { fatal: true }).decode(decryptedBuffer);
  }
  catch (_) {
    throw new Error('Authentication failed: wrong passphrase or tampered ciphertext');
  }
}

export async function encryptText({
  text,
  passphrase,
  algo,
}: {
  text: string
  passphrase: string
  algo: EncryptionAlgo
}): Promise<string> {
  if (!passphrase) {
    throw new Error('Passphrase is required');
  }

  if (algo === 'AES-256-GCM') {
    return encryptAesGcm(text, passphrase);
  }

  return legacyCiphers[algo].encrypt(text, passphrase).toString();
}

export async function decryptText({
  ciphertext,
  passphrase,
  algo,
}: {
  ciphertext: string
  passphrase: string
  algo: EncryptionAlgo
}): Promise<string> {
  const trimmedCiphertext = ciphertext.trim();
  if (!trimmedCiphertext) {
    return '';
  }
  if (!passphrase) {
    throw new Error('Passphrase is required');
  }

  if (algo === 'AES-256-GCM') {
    return decryptAesGcm(trimmedCiphertext, passphrase);
  }

  let decrypted: string;
  try {
    decrypted = legacyCiphers[algo].decrypt(trimmedCiphertext, passphrase).toString(enc.Utf8);
  }
  catch (_) {
    throw new Error('Unable to decrypt your text: wrong passphrase or malformed ciphertext');
  }

  if (decrypted === '') {
    throw new Error('Unable to decrypt your text: wrong passphrase, wrong algorithm, or corrupted ciphertext');
  }

  return decrypted;
}
