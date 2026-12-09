import { describe, expect, it } from 'vitest';
import { getCharacterCount, getStringSizeInBytes, getWordCount } from './text-statistics.service';

describe('text-statistics', () => {
  describe('getStringSizeInBytes', () => {
    it('should return the size of a string in bytes', () => {
      expect(getStringSizeInBytes('')).toEqual(0);
      expect(getStringSizeInBytes('a')).toEqual(1);
      expect(getStringSizeInBytes('aa')).toEqual(2);
      expect(getStringSizeInBytes('\u{1F600}')).toEqual(4);
      expect(getStringSizeInBytes('aaaaaaaaaa')).toEqual(10);
    });
  });

  describe('getCharacterCount & getWordCount', () => {
    it('counts Unicode grapheme clusters properly', () => {
      expect(getCharacterCount('')).toEqual(0);
      expect(getCharacterCount('hello')).toEqual(5);
      expect(getCharacterCount('\u{1F600}')).toEqual(1);
    });

    it('counts words accurately on empty and whitespace-padded text', () => {
      expect(getWordCount('')).toEqual(0);
      expect(getWordCount('   \n\t  ')).toEqual(0);
      expect(getWordCount('  hello   world  ')).toEqual(2);
    });
  });
});
