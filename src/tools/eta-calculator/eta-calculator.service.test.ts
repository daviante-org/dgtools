import { describe, expect, it } from 'vitest';
import { formatMsDuration } from './eta-calculator.service';

describe('eta-calculator service', () => {
  it('formats 0 ms, sub-millisecond, sub-second, and multi-unit durations cleanly', () => {
    expect(formatMsDuration(0)).toBe('0 seconds');
    expect(formatMsDuration(0.4)).toBe('less than a second');
    expect(formatMsDuration(500)).toBe('500 ms');
    expect(formatMsDuration(1500)).toBe('1 second 500 ms');
    expect(formatMsDuration(18000000)).toBe('5 hours');
    expect(formatMsDuration(-1)).toBe('');
    expect(formatMsDuration(Number.NaN)).toBe('');
    expect(formatMsDuration(Number.POSITIVE_INFINITY)).toBe('');
  });
});
