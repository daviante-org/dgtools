import { describe, expect, it } from 'vitest';
import { textToNatoAlphabet } from './text-to-nato-alphabet.service';

describe('text-to-nato-alphabet service', () => {
  it('uses ICAO Juliett spelling, converts digits 0-9, and preserves astral emojis without surrogate splitting', () => {
    expect(textToNatoAlphabet({ text: 'J' })).toBe('Juliett');
    expect(textToNatoAlphabet({ text: 'A109' })).toBe('Alpha One Zero Nine');
    expect(textToNatoAlphabet({ text: 'Hi\u{1F600}' })).toBe('Hotel India \u{1F600}');
  });
});
