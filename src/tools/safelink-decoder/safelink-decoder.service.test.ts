import { describe, expect, it } from 'vitest';
import { decodeSafeLinksURL } from './safelink-decoder.service';

describe('safelink-decoder', () => {
  describe('decodeSafeLinksURL', () => {
    it('decodes standard commercial, GCC High, and China Outlook SafeLinks URLs', () => {
      expect(
        decodeSafeLinksURL(
          'https://aus01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fwww.google.com%2Fsearch%3Fq%3Dsafelink%26rlz%3D1&data=05&sdata=test&reserved=0',
        ),
      ).toBe('https://www.google.com/search?q=safelink&rlz=1');

      expect(
        decodeSafeLinksURL(
          'https://gcc02.safelinks.protection.office365.us/?url=https%3A%2F%2Fexample.gov%2Fpath&reserved=0',
        ),
      ).toBe('https://example.gov/path');

      expect(
        decodeSafeLinksURL(
          'https://chn01.safelinks.protection.partner.outlook.cn/?url=https%3A%2F%2Fexample.cn%2F&reserved=0',
        ),
      ).toBe('https://example.cn/');
    });

    it('decodes HTML-entity escaped (&amp;) SafeLinks URLs including &amp;url=', () => {
      expect(
        decodeSafeLinksURL(
          'https://aus01.safelinks.protection.outlook.com/?reserved=0&amp;url=https%3A%2F%2Fwww.google.com%2Fsearch%3Fq%3Dsafelink%26rlz%3D1&amp;data=05',
        ),
      ).toBe('https://www.google.com/search?q=safelink&rlz=1');
    });

    it('rejects non-SafeLinks hosts, spoofed query strings, non-HTTPS protocols, and missing url param', () => {
      expect(() => decodeSafeLinksURL('https://google.com')).toThrow('Invalid SafeLinks URL provided');
      expect(() =>
        decodeSafeLinksURL('https://evil.example.com/?d=.safelinks.protection.outlook.com&url=https://phish.test'),
      ).toThrow('Invalid SafeLinks URL provided');
      expect(() =>
        decodeSafeLinksURL('http://aus01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com'),
      ).toThrow('Invalid SafeLinks URL provided');
      expect(() =>
        decodeSafeLinksURL('https://aus01.safelinks.protection.outlook.com/?data=05'),
      ).toThrow('Invalid SafeLinks URL provided');
    });
  });
});
