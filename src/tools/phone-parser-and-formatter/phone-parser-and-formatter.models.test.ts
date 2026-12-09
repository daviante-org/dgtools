import { describe, expect, it } from 'vitest';
import { getDefaultCountryCode, getFullCountryName } from './phone-parser-and-formatter.models';

describe('phone-parser-and-formatter models', () => {
  it('extracts valid ISO-3166 2-letter region codes without crashing on script subtags', () => {
    expect(getDefaultCountryCode({ locale: 'en-US' })).toBe('US');
    expect(getDefaultCountryCode({ locale: 'zh-Hans-CN' })).toBe('CN');
    expect(getDefaultCountryCode({ locale: 'sr-Latn-RS' })).toBe('RS');
    expect(getDefaultCountryCode({ locale: 'es-419', defaultCode: 'FR' })).toBe('FR');
    expect(getDefaultCountryCode({ locale: 'fr', defaultCode: 'FR' })).toBe('FR');
    expect(getDefaultCountryCode({ locale: 'invalid-locale-tag', defaultCode: 'US' })).toBe('US');
  });

  it('safely looks up country names', () => {
    expect(getFullCountryName('FR')).toBe('France');
    expect(getFullCountryName('INVALID')).toBeUndefined();
    expect(getFullCountryName(undefined)).toBeUndefined();
  });
});
