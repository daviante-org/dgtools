import { describe, expect, it } from 'vitest';
import { normalizeEmailList, normalizeSingleEmail } from './email-normalizer.service';

describe('email-normalizer service', () => {
  it('skips blank and whitespace-only lines', () => {
    expect(normalizeEmailList('')).toBe('');
    expect(normalizeEmailList('   \n  \t  ')).toBe('');
    expect(normalizeEmailList('User@Example.com\n\n   \nTest@Example.com')).toBe('user@example.com\ntest@example.com');
  });

  it('preserves dots on Microsoft accounts (@live.com, @hotmail.com, @outlook.com) while stripping dots on Gmail', () => {
    expect(normalizeSingleEmail('John.Doe+news@gmail.com')).toBe('johndoe@gmail.com');
    expect(normalizeSingleEmail('John.Doe+news@live.com')).toBe('john.doe@live.com');
    expect(normalizeSingleEmail('John.Doe+news@hotmail.com')).toBe('john.doe@hotmail.com');
    expect(normalizeSingleEmail('John.Doe+news@outlook.com')).toBe('john.doe@outlook.com');
  });
});
