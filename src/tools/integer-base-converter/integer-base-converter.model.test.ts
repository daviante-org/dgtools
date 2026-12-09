import { describe, expect, it } from 'vitest';
import { convertBase } from './integer-base-converter.model';

describe('integer-base-converter', () => {
  describe('convertBase', () => {
    describe('when the input and target bases are between 2 and 64', () => {
      it('should convert integer between different bases', () => {
        expect(convertBase({ value: '0', fromBase: 2, toBase: 11 })).toEqual('0');
        expect(convertBase({ value: '0', fromBase: 5, toBase: 2 })).toEqual('0');
        expect(convertBase({ value: '0', fromBase: 10, toBase: 16 })).toEqual('0');
        expect(convertBase({ value: '10100101', fromBase: 2, toBase: 16 })).toEqual('a5');
        expect(convertBase({ value: '192654', fromBase: 10, toBase: 8 })).toEqual('570216');
        expect(convertBase({ value: 'zz', fromBase: 64, toBase: 10 })).toEqual('2275');
        expect(convertBase({ value: '42540766411283223938465490632011909384', fromBase: 10, toBase: 10 })).toEqual('42540766411283223938465490632011909384');
        expect(convertBase({ value: '42540766411283223938465490632011909384', fromBase: 10, toBase: 16 })).toEqual('20010db8000085a300000000ac1f8908');
        expect(convertBase({ value: '20010db8000085a300000000ac1f8908', fromBase: 16, toBase: 10 })).toEqual('42540766411283223938465490632011909384');
      });

      it('should trim whitespace, handle negative integers, and accept uppercase A-Z when fromBase <= 36', () => {
        expect(convertBase({ value: '  42  ', fromBase: 10, toBase: 2 })).toEqual('101010');
        expect(convertBase({ value: '-42', fromBase: 10, toBase: 2 })).toEqual('-101010');
        expect(convertBase({ value: '-0', fromBase: 10, toBase: 16 })).toEqual('0');
        expect(convertBase({ value: 'DEADBEEF', fromBase: 16, toBase: 10 })).toEqual('3735928559');
        expect(convertBase({ value: '-FF', fromBase: 16, toBase: 10 })).toEqual('-255');
        expect(convertBase({ value: 'ZZ', fromBase: 36, toBase: 10 })).toEqual('1295');
        expect(convertBase({ value: 'ZZ', fromBase: 64, toBase: 10 })).toEqual('3965');
      });
    });

    describe('when bases or digits are out of bounds', () => {
      it('should throw immediately on invalid bases (preventing toBase=1 infinite loop)', () => {
        expect(() => convertBase({ value: '10', fromBase: 10, toBase: 1 })).toThrow('Base must be between 2 and 64');
        expect(() => convertBase({ value: '10', fromBase: 1, toBase: 10 })).toThrow('Base must be between 2 and 64');
        expect(() => convertBase({ value: '10', fromBase: 10, toBase: 65 })).toThrow('Base must be between 2 and 64');
        expect(() => convertBase({ value: '10', fromBase: 0, toBase: 10 })).toThrow('Base must be between 2 and 64');
        expect(() => convertBase({ value: '10', fromBase: -2, toBase: 10 })).toThrow('Base must be between 2 and 64');
      });

      it('should throw on invalid digits or standalone minus sign', () => {
        expect(() => convertBase({ value: '-', fromBase: 10, toBase: 2 })).toThrow('Invalid digit "-" for base 10.');
        expect(() => convertBase({ value: '102', fromBase: 2, toBase: 10 })).toThrow('Invalid digit "2" for base 2.');
      });
    });
  });
});
