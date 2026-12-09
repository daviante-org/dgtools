export { generateNumeronym };

interface GraphemeSegmenter {
  segment(input: string): Iterable<{ segment: string }>
}

const IntlWithSegmenter = Intl as typeof Intl & {
  Segmenter?: new (locales?: string | string[], options?: { granularity?: 'grapheme' | 'word' | 'sentence' }) => GraphemeSegmenter
};

const graphemeSegmenter = typeof Intl !== 'undefined' && typeof IntlWithSegmenter.Segmenter === 'function'
  ? new IntlWithSegmenter.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined;

function splitGraphemes(text: string): string[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), item => item.segment);
  }
  return Array.from(text);
}

function numeronymSingleWord(token: string): string {
  const graphemes = splitGraphemes(token);
  const wordLength = graphemes.length;

  if (wordLength <= 3) {
    return token;
  }

  return `${graphemes[0]}${wordLength - 2}${graphemes[wordLength - 1]}`;
}

function generateNumeronym(word: string): string {
  const trimmed = word.trim();
  if (trimmed === '') {
    return '';
  }

  return trimmed
    .split(/\s+/)
    .map(numeronymSingleWord)
    .join(' ');
}
