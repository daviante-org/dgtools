import { SHA256, enc } from 'crypto-js';
import { japaneseWordList } from '@it-tools/bip39';

export type Bip39StrengthBits = 128 | 160 | 192 | 224 | 256;

export type Bip39WordListInput =
  | string[]
  | {
    language?: string
    spacer?: string
    words: string[]
  };

export const VALID_ENTROPY_HEX_LENGTHS = [32, 40, 48, 56, 64] as const;
export const VALID_WORD_COUNTS = [12, 15, 18, 21, 24] as const;

const normalizedWordlistCache = new WeakMap<string[], Map<string, number>>();

function extractWordsAndSeparator(wordlist: Bip39WordListInput): { words: string[]; separator: string } {
  const words = Array.isArray(wordlist) ? wordlist : wordlist?.words;
  if (!Array.isArray(words) || words.length !== 2048) {
    throw new Error('Invalid BIP-0039 wordlist: must contain 2048 words');
  }

  const isJapanese
    = wordlist === japaneseWordList
    || (!Array.isArray(wordlist) && (wordlist.language?.toLowerCase() === 'japanese' || wordlist.spacer === '\u3000'))
    || /[\u3040-\u309F]/.test(words[0] ?? '');

  const separator = isJapanese
    ? '\u3000'
    : (!Array.isArray(wordlist) && wordlist.spacer ? wordlist.spacer : ' ');

  return { words, separator };
}

function getNormalizedWordMap(words: string[]): Map<string, number> {
  let map = normalizedWordlistCache.get(words);
  if (!map) {
    map = new Map<string, number>();
    words.forEach((word, index) => {
      map!.set(word.normalize('NFKD'), index);
    });
    normalizedWordlistCache.set(words, map);
  }
  return map;
}

function computeChecksumBits(entropyHex: string, checksumBitLength: number): string {
  const hashHex = SHA256(enc.Hex.parse(entropyHex.toLowerCase())).toString(enc.Hex);
  const firstByte = Number.parseInt(hashHex.slice(0, 2), 16);
  return firstByte.toString(2).padStart(8, '0').slice(0, checksumBitLength);
}

export function generateBip39Entropy(bits: Bip39StrengthBits = 128): string {
  if (![128, 160, 192, 224, 256].includes(bits)) {
    throw new Error('Invalid BIP-0039 strength: must be 128, 160, 192, 224, or 256 bits');
  }
  const bytes = new Uint8Array(bits / 8);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export function isValidEntropyHex(entropyHex: string): boolean {
  const cleaned = entropyHex.trim();
  return (
    (VALID_ENTROPY_HEX_LENGTHS as readonly number[]).includes(cleaned.length)
    && /^[0-9a-fA-F]+$/.test(cleaned)
  );
}

export function entropyToMnemonic(entropyHex: string, wordlist: Bip39WordListInput): string {
  const cleaned = entropyHex.trim().toLowerCase();
  if (!isValidEntropyHex(cleaned)) {
    throw new Error('Entropy must be 32, 40, 48, 56, or 64 hexadecimal characters (128–256 bits)');
  }
  const { words: wordArray, separator } = extractWordsAndSeparator(wordlist);

  const entropyBytes = cleaned.match(/.{2}/g) ?? [];
  const entropyBits = entropyBytes
    .map(byte => Number.parseInt(byte, 16).toString(2).padStart(8, '0'))
    .join('');

  const checksumBitLength = (cleaned.length * 4) / 32;
  const checksumBits = computeChecksumBits(cleaned, checksumBitLength);
  const fullBits = entropyBits + checksumBits;

  const chunks = fullBits.match(/.{11}/g) ?? [];
  const words = chunks.map(chunk => wordArray[Number.parseInt(chunk, 2)]);

  return words.join(separator);
}

export function mnemonicToEntropy(mnemonic: string, wordlist: Bip39WordListInput): string {
  const { words: wordArray } = extractWordsAndSeparator(wordlist);

  const normalized = mnemonic.normalize('NFKD').trim();
  if (!normalized) {
    throw new Error('Mnemonic cannot be empty');
  }

  const words = normalized.split(/[\s\u3000]+/);
  if (!(VALID_WORD_COUNTS as readonly number[]).includes(words.length)) {
    throw new Error('Mnemonic must contain 12, 15, 18, 21, or 24 words');
  }

  const wordMap = getNormalizedWordMap(wordArray);
  const bits = words
    .map((word) => {
      const index = wordMap.get(word);
      if (index === undefined) {
        throw new Error(`Unknown word in mnemonic: "${word}"`);
      }
      return index.toString(2).padStart(11, '0');
    })
    .join('');

  const dividerIndex = Math.floor(bits.length / 33) * 32;
  const entropyBits = bits.slice(0, dividerIndex);
  const checksumBits = bits.slice(dividerIndex);

  const entropyHex = (entropyBits.match(/.{8}/g) ?? [])
    .map(byteBits => Number.parseInt(byteBits, 2).toString(16).padStart(2, '0'))
    .join('');

  const expectedChecksumBits = computeChecksumBits(entropyHex, checksumBits.length);
  if (checksumBits !== expectedChecksumBits) {
    throw new Error('Invalid mnemonic checksum');
  }

  return entropyHex;
}
