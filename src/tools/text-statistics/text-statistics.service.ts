interface GraphemeSegmenter {
  segment(input: string): Iterable<{ segment: string }>
}

const IntlWithSegmenter = Intl as typeof Intl & {
  Segmenter?: new (locales?: string | string[], options?: { granularity?: 'grapheme' | 'word' | 'sentence' }) => GraphemeSegmenter
};

const graphemeSegmenter = typeof Intl !== 'undefined' && typeof IntlWithSegmenter.Segmenter === 'function'
  ? new IntlWithSegmenter.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined;

export function getCharacterCount(text: string): number {
  if (text === '') {
    return 0;
  }

  if (graphemeSegmenter) {
    let count = 0;
    for (const _ of graphemeSegmenter.segment(text)) {
      count += 1;
    }
    return count;
  }

  return Array.from(text).length;
}

export function getWordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

export function getStringSizeInBytes(text: string) {
  return new TextEncoder().encode(text).buffer.byteLength;
}
