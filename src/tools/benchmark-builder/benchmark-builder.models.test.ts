import { describe, expect, it } from 'vitest';
import { arrayToMarkdownTable, computeAverage, computeVariance } from './benchmark-builder.models';

describe('benchmark-builder models', () => {
  it('filters non-finite numbers and computes Bessel-corrected sample variance', () => {
    expect(computeAverage({ data: [5, Number.NaN, 10] })).toBe(7.5);
    expect(computeVariance({ data: [5, Number.NaN, 10] })).toBe(12.5);
    expect(computeVariance({ data: [42] })).toBe(0);
    expect(computeVariance({ data: [] })).toBe(0);
  });

  it('escapes pipes and newlines in markdown table cells and headers', () => {
    const markdown = arrayToMarkdownTable({
      data: [{ title: 'Suite A | B\nLine 2', mean: '10ms' }],
      headerMap: { title: 'Suite | Name', mean: 'Mean' },
    });

    expect(markdown).toBe(
      [
        '| Suite \\| Name | Mean |',
        '| --- | --- |',
        '| Suite A \\| B Line 2 | 10ms |',
      ].join('\n'),
    );
  });
});
