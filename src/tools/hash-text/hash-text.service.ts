import type { lib } from 'crypto-js';
import { MD5, RIPEMD160, SHA1, SHA224, SHA256, SHA384, SHA512, enc } from 'crypto-js';
import { keccak_512, sha3_256, sha3_384, sha3_512 } from '@noble/hashes/sha3';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

export const DIGEST_ENCODINGS = ['Bin', 'Hex', 'Base64', 'Base64url'] as const;
export type DigestEncoding = (typeof DIGEST_ENCODINGS)[number];

export function convertHexToBin(hex: string) {
  return hex
    .trim()
    .split('')
    .map(byte => Number.parseInt(byte, 16).toString(2).padStart(4, '0'))
    .join('');
}

export function formatWithEncoding(words: lib.WordArray, encoding: DigestEncoding): string {
  if (encoding === 'Bin') {
    return convertHexToBin(words.toString(enc.Hex));
  }
  if (encoding === 'Base64') {
    return words.toString(enc.Base64);
  }
  if (encoding === 'Base64url') {
    return words.toString(enc.Base64url);
  }
  return words.toString(enc.Hex);
}

function nobleToWordArray(fn: (msg: Uint8Array) => Uint8Array) {
  return (value: string) =>
    enc.Hex.parse(bytesToHex(fn(utf8ToBytes(value))));
}

export const hashAlgos = {
  'MD5': (value: string) => MD5(value),
  'SHA1': (value: string) => SHA1(value),
  'SHA256': (value: string) => SHA256(value),
  'SHA224': (value: string) => SHA224(value),
  'SHA512': (value: string) => SHA512(value),
  'SHA384': (value: string) => SHA384(value),
  'SHA3-256': nobleToWordArray(sha3_256),
  'SHA3-384': nobleToWordArray(sha3_384),
  'SHA3-512': nobleToWordArray(sha3_512),
  'Keccak-512': nobleToWordArray(keccak_512),
  'RIPEMD160': (value: string) => RIPEMD160(value),
} as const;

export type HashAlgoName = keyof typeof hashAlgos;
export const HASH_ALGO_NAMES = Object.keys(hashAlgos) as HashAlgoName[];

export function hashTextWithAlgo(algo: HashAlgoName, value: string, encoding: DigestEncoding = 'Hex'): string {
  return formatWithEncoding(hashAlgos[algo](value), encoding);
}
