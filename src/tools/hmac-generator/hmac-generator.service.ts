import type { lib } from 'crypto-js';
import {
  HmacMD5,
  HmacRIPEMD160,
  HmacSHA1,
  HmacSHA224,
  HmacSHA256,
  HmacSHA384,
  HmacSHA512,
  enc,
} from 'crypto-js';
import { hmac as nobleHmac } from '@noble/hashes/hmac';
import { keccak_512, sha3_256, sha3_384, sha3_512 } from '@noble/hashes/sha3';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import { type DigestEncoding, formatWithEncoding } from '../hash-text/hash-text.service';
import { isValidBase64 } from '@/utils/base64';

export type KeyEncoding = 'Utf8' | 'Hex' | 'Base64';

export function isValidKeyForEncoding(secret: string, keyEncoding: KeyEncoding): boolean {
  if (keyEncoding === 'Utf8') {
    return true;
  }
  const trimmed = secret.trim();
  if (trimmed === '') {
    return true;
  }
  if (keyEncoding === 'Hex') {
    return trimmed.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(trimmed);
  }
  return isValidBase64(trimmed);
}

export function decodeSecretKeyBytes(secret: string, keyEncoding: KeyEncoding): Uint8Array {
  if (keyEncoding === 'Utf8') {
    return utf8ToBytes(secret);
  }

  const trimmed = secret.trim();
  if (trimmed === '') {
    return new Uint8Array(0);
  }

  if (keyEncoding === 'Hex') {
    if (trimmed.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(trimmed)) {
      throw new Error('Secret key must be an even-length hexadecimal string');
    }
    const pairs = trimmed.match(/.{2}/g) ?? [];
    return Uint8Array.from(pairs, byte => Number.parseInt(byte, 16));
  }

  if (!isValidBase64(trimmed)) {
    throw new Error('Secret key must be a valid Base64 string');
  }
  const binary = globalThis.atob(trimmed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

type HmacRunner = (message: string, keyBytes: Uint8Array) => lib.WordArray;

function cryptoJsRunner(fn: (msg: lib.WordArray | string, key: lib.WordArray) => lib.WordArray): HmacRunner {
  return (message, keyBytes) => fn(message, enc.Hex.parse(bytesToHex(keyBytes)));
}

function nobleHmacRunner(hashFn: typeof sha3_256): HmacRunner {
  return (message, keyBytes) => enc.Hex.parse(bytesToHex(nobleHmac(hashFn, keyBytes, utf8ToBytes(message))));
}

export const hmacAlgos = {
  'MD5': cryptoJsRunner(HmacMD5),
  'RIPEMD160': cryptoJsRunner(HmacRIPEMD160),
  'SHA1': cryptoJsRunner(HmacSHA1),
  'SHA224': cryptoJsRunner(HmacSHA224),
  'SHA256': cryptoJsRunner(HmacSHA256),
  'SHA384': cryptoJsRunner(HmacSHA384),
  'SHA512': cryptoJsRunner(HmacSHA512),
  'SHA3-256': nobleHmacRunner(sha3_256),
  'SHA3-384': nobleHmacRunner(sha3_384),
  'SHA3-512': nobleHmacRunner(sha3_512),
  'Keccak-512 (Legacy)': nobleHmacRunner(keccak_512),
} as const;

export type HmacAlgoName = keyof typeof hmacAlgos;

export function computeHmac({
  plainText,
  secret,
  keyEncoding = 'Utf8',
  algo = 'SHA256',
  encoding = 'Hex',
}: {
  plainText: string
  secret: string
  keyEncoding?: KeyEncoding
  algo?: HmacAlgoName
  encoding?: DigestEncoding
}): string {
  const keyBytes = decodeSecretKeyBytes(secret, keyEncoding);
  const words = hmacAlgos[algo](plainText, keyBytes);
  return formatWithEncoding(words, encoding);
}
