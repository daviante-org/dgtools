import { describe, expect, it } from 'vitest';
import { generateLoremIpsum } from './lorem-ipsum-generator.service';

describe('lorem-ipsum-generator service', () => {
  it('guards non-positive paragraphCount', () => {
    expect(generateLoremIpsum({ paragraphCount: 0 })).toBe('');
    expect(generateLoremIpsum({ paragraphCount: -3 })).toBe('');
  });

  it('generates paragraphs with tuple ranges for sentences and words', () => {
    const text = generateLoremIpsum({
      paragraphCount: 5,
      sentencePerParagraph: [2, 6],
      wordCount: [4, 10],
      startWithLoremIpsum: true,
    });
    const paragraphs = text.split('\n\n');
    expect(paragraphs).toHaveLength(5);
    expect(paragraphs[0].startsWith('Lorem ipsum dolor sit amet')).toBe(true);
  });
});
