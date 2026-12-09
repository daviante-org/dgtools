import { describe, expect, it } from 'vitest';
import { convertHexToBin, hashTextWithAlgo } from './hash-text.service';

describe('hash text', () => {
  describe('convertHexToBin', () => {
    it('converts hex to bin', () => {
      expect(convertHexToBin('')).toEqual('');
      expect(convertHexToBin('FF')).toEqual('11111111');
      expect(convertHexToBin('F'.repeat(200))).toEqual('1111'.repeat(200));
      expect(convertHexToBin('2123006AD00F694CE120')).toEqual(
        '00100001001000110000000001101010110100000000111101101001010011001110000100100000',
      );
    });
  });

  describe('NIST FIPS 202 SHA-3 vs Keccak-512', () => {
    it('computes true NIST FIPS 202 SHA3-256, SHA3-384, SHA3-512 and distinct Keccak-512 digests', () => {
      expect(hashTextWithAlgo('SHA3-256', '')).toBe(
        'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a',
      );
      expect(hashTextWithAlgo('SHA3-384', '')).toBe(
        '0c63a75b845e4f7d01107d852e4c2485c51a50aaaa94fc61995e71bbee983a2ac3713831264adb47fb6bd1e058d5f004',
      );
      expect(hashTextWithAlgo('SHA3-512', '')).toBe(
        'a69f73cca23a9ac5c8b567dc185a756e97c982164fe25859e0d1dcc1475c80a615b2123af1f5f94c11e3e9402c3ac558f500199d95b6d3e301758586281dcd26',
      );
      expect(hashTextWithAlgo('Keccak-512', '')).toBe(
        '0eab42de4c3ceb9235fc91acffe746b29c29a8c366b7c60e4e67c466f36a4304c00fa9caf9d87976ba469bcbe06713b435f091ef2769fb160cdab33d3670680e',
      );
    });
  });
});
