import { describe, expect, it } from 'vitest';
import { englishWordList, frenchWordList, japaneseWordList } from '@it-tools/bip39';
import {
  entropyToMnemonic,
  generateBip39Entropy,
  mnemonicToEntropy,
} from './bip39-generator.service';

describe('bip39-generator.service', () => {
  it('generates entropy of valid BIP-0039 hex lengths for 128..256 bits', () => {
    expect(generateBip39Entropy(128)).toMatch(/^[0-9a-f]{32}$/);
    expect(generateBip39Entropy(160)).toMatch(/^[0-9a-f]{40}$/);
    expect(generateBip39Entropy(192)).toMatch(/^[0-9a-f]{48}$/);
    expect(generateBip39Entropy(224)).toMatch(/^[0-9a-f]{56}$/);
    expect(generateBip39Entropy(256)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('matches official BIP-0039 English test vectors (12, 18, and 24 words)', () => {
    const vectors = [
      {
        entropy: '00000000000000000000000000000000',
        mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
      },
      {
        entropy: '7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f',
        mnemonic: 'legal winner thank year wave sausage worth useful legal winner thank yellow',
      },
      {
        entropy: '000000000000000000000000000000000000000000000000',
        mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon agent',
      },
      {
        entropy: '0000000000000000000000000000000000000000000000000000000000000000',
        mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art',
      },
    ];

    for (const { entropy, mnemonic } of vectors) {
      expect(entropyToMnemonic(entropy, englishWordList)).toBe(mnemonic);
      expect(mnemonicToEntropy(mnemonic, englishWordList)).toBe(entropy);
    }
  });

  it('rejects non-BIP-0039 entropy lengths such as 16 hex chars (64 bits)', () => {
    expect(() => entropyToMnemonic('0000000000000000', englishWordList)).toThrow();
    expect(() => entropyToMnemonic('abcd', englishWordList)).toThrow();
  });

  it('joins Japanese mnemonics with ideographic space (U+3000) and normalizes NFKD on decode', () => {
    const entropy = '00000000000000000000000000000000';
    const jpMnemonic = entropyToMnemonic(entropy, japaneseWordList);
    expect(jpMnemonic).toContain('\u3000');
    expect(jpMnemonic.split('\u3000')).toHaveLength(12);
    // Decode works with ideographic spaces, ASCII spaces, and NFC/NFKD forms
    expect(mnemonicToEntropy(jpMnemonic.normalize('NFC'), japaneseWordList)).toBe(entropy);
    expect(mnemonicToEntropy(jpMnemonic.replace(/\u3000/g, ' '), japaneseWordList)).toBe(entropy);
  });

  it('normalizes accented words via NFKD and rejects unknown words or bad checksums', () => {
    const entropy = generateBip39Entropy(128);
    const frMnemonic = entropyToMnemonic(entropy, frenchWordList);
    expect(mnemonicToEntropy(frMnemonic.normalize('NFC'), frenchWordList)).toBe(entropy);
    expect(mnemonicToEntropy(frMnemonic.normalize('NFKD'), frenchWordList)).toBe(entropy);

    expect(() =>
      mnemonicToEntropy(
        'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon notaword',
        englishWordList,
      ),
    ).toThrow(/Unknown word/);

    expect(() =>
      mnemonicToEntropy(
        'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon',
        englishWordList,
      ),
    ).toThrow(/checksum/);
  });
});
