import { describe, expect, it } from 'vitest';
import { generateRandomId, randFromArray, randIntFromInterval, random, shuffleString } from './random';

describe('CSPRNG random utils', () => {
  it('generates floats in [0, 1)', () => {
    for (let i = 0; i < 100; i++) {
      const val = random();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });

  it('randIntFromInterval is inclusive of both min and max', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const val = randIntFromInterval(1, 3);
      expect(val).toBeGreaterThanOrEqual(1);
      expect(val).toBeLessThanOrEqual(3);
      seen.add(val);
    }
    expect(seen.has(1)).toBe(true);
    expect(seen.has(2)).toBe(true);
    expect(seen.has(3)).toBe(true);
  });

  it('preserves astral UTF-16 surrogate pairs when shuffling strings', () => {
    const input = '🚀🔥🌟🎯';
    const shuffled = shuffleString(input);
    expect(Array.from(shuffled).sort()).toEqual(Array.from(input).sort());
  });

  it('generates deterministic-length hex random IDs and picks from arrays', () => {
    const id = generateRandomId();
    expect(id).toMatch(/^id-[0-9a-f]{12}$/);
    expect(['a', 'b']).toContain(randFromArray(['a', 'b']));
  });
});
