import { describe, expect, it } from 'vitest';
import { MAX_REGEX_MATCHES, matchRegex } from './regex-tester.service';

const regexesData = [
  {
    regex: '',
    text: '',
    flags: '',
    result: [],
  },
  {
    regex: '.*',
    text: '',
    flags: '',
    result: [
      {
        captures: [],
        groups: [],
        index: 0,
        value: '',
      },
    ],
  },
  {
    regex: '',
    text: 'aaa',
    flags: '',
    result: [],
  },
  {
    regex: 'a',
    text: 'baaa',
    flags: '',
    result: [
      {
        captures: [],
        groups: [],
        index: 1,
        value: 'a',
      },
    ],
  },
  {
    regex: '(.)(?<g>r)',
    text: 'azertyr',
    flags: 'g',
    result: [
      {
        captures: [
          {
            end: 3,
            name: '1',
            start: 2,
            value: 'e',
          },
          {
            end: 4,
            name: '2',
            start: 3,
            value: 'r',
          },
        ],
        groups: [
          {
            end: 4,
            name: 'g',
            start: 3,
            value: 'r',
          },
        ],
        index: 2,
        value: 'er',
      },
      {
        captures: [
          {
            end: 6,
            name: '1',
            start: 5,
            value: 'y',
          },
          {
            end: 7,
            name: '2',
            start: 6,
            value: 'r',
          },
        ],
        groups: [
          {
            end: 7,
            name: 'g',
            start: 6,
            value: 'r',
          },
        ],
        index: 5,
        value: 'yr',
      },
    ],
  },
];

describe('regex-tester', () => {
  for (const reg of regexesData) {
    const { regex, text, flags, result: expectedResult } = reg;
    it(`Should matchRegex("${regex}","${text}","${flags}") return correct result`, () => {
      const result = matchRegex(regex, text, `${flags}d`);

      expect(result).to.deep.equal(expectedResult);
    });
  }

  it('handles optional unmatched positional and named capturing groups without throwing', () => {
    const result = matchRegex('(?<first>a)|(?<second>b)', 'ab', 'gd');

    expect(result).toEqual([
      {
        index: 0,
        value: 'a',
        captures: [{ name: '1', value: 'a', start: 0, end: 1 }],
        groups: [{ name: 'first', value: 'a', start: 0, end: 1 }],
      },
      {
        index: 1,
        value: 'b',
        captures: [{ name: '2', value: 'b', start: 1, end: 2 }],
        groups: [{ name: 'second', value: 'b', start: 1, end: 2 }],
      },
    ]);
  });

  it('records zero-length matches and advances across Unicode code points', () => {
    const lineStarts = matchRegex('^', 'a\nb', 'gmd');
    expect(lineStarts).toEqual([
      { index: 0, value: '', captures: [], groups: [] },
      { index: 2, value: '', captures: [], groups: [] },
    ]);

    const emojiBoundaries = matchRegex('(?:)', '😀x', 'gud');
    expect(emojiBoundaries.map(m => m.index)).toEqual([0, 2, 3]);
  });

  it('caps maximum returned matches to prevent runaway loops', () => {
    const longText = 'a'.repeat(MAX_REGEX_MATCHES + 250);
    const result = matchRegex('(?:)', longText, 'gd');

    expect(result).toHaveLength(MAX_REGEX_MATCHES);
  });
});
