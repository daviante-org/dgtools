import { randFromArray, randIntFromInterval } from '@/utils/random';

const vocabulary = [
  'a',
  'ac',
  'accumsan',
  'ad',
  'adipiscing',
  'aenean',
  'aliquam',
  'aliquet',
  'amet',
  'ante',
  'aptent',
  'arcu',
  'at',
  'auctor',
  'bibendum',
  'blandit',
  'class',
  'commodo',
  'condimentum',
  'congue',
  'consectetur',
  'consequat',
  'conubia',
  'convallis',
  'cras',
  'cubilia',
  'cum',
  'curabitur',
  'curae',
  'dapibus',
  'diam',
  'dictum',
  'dictumst',
  'dignissim',
  'dolor',
  'donec',
  'dui',
  'duis',
  'egestas',
  'eget',
  'eleifend',
  'elementum',
  'elit',
  'enim',
  'erat',
  'eros',
  'est',
  'et',
  'etiam',
  'eu',
  'euismod',
  'facilisi',
  'faucibus',
  'felis',
  'fermentum',
  'feugiat',
  'fringilla',
  'fusce',
  'gravida',
  'habitant',
  'habitasse',
  'hac',
  'hendrerit',
  'himenaeos',
  'iaculis',
  'id',
  'imperdiet',
  'in',
  'inceptos',
  'integer',
  'interdum',
  'ipsum',
  'justo',
  'lacinia',
  'lacus',
  'laoreet',
  'lectus',
  'leo',
  'ligula',
  'litora',
  'lobortis',
  'lorem',
  'luctus',
  'maecenas',
  'magna',
  'magnis',
  'malesuada',
  'massa',
  'mattis',
  'mauris',
  'metus',
  'mi',
  'molestie',
  'mollis',
  'montes',
  'morbi',
  'mus',
  'nam',
  'nascetur',
  'natoque',
  'nec',
  'neque',
  'netus',
  'nisi',
  'nisl',
  'non',
  'nostra',
  'nulla',
  'nullam',
  'nunc',
  'odio',
  'orci',
  'ornare',
  'parturient',
  'pellentesque',
  'penatibus',
  'per',
  'pharetra',
  'phasellus',
  'placerat',
  'platea',
  'porta',
  'porttitor',
  'posuere',
  'potenti',
  'praesent',
  'pretium',
  'primis',
  'proin',
  'pulvinar',
  'purus',
  'quam',
  'quis',
  'quisque',
  'rhoncus',
  'ridiculus',
  'risus',
  'rutrum',
  'sagittis',
  'sapien',
  'scelerisque',
  'sed',
  'sem',
  'semper',
  'senectus',
  'sit',
  'sociis',
  'sociosqu',
  'sodales',
  'sollicitudin',
  'suscipit',
  'suspendisse',
  'taciti',
  'tellus',
  'tempor',
  'tempus',
  'tincidunt',
  'torquent',
  'tortor',
  'turpis',
  'ullamcorper',
  'ultrices',
  'ultricies',
  'urna',
  'varius',
  'vehicula',
  'vel',
  'velit',
  'venenatis',
  'vestibulum',
  'vitae',
  'vivamus',
  'viverra',
  'volutpat',
  'vulputate',
];
const firstSentence = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

function generateSentence(length: number) {
  const sentence = Array.from({ length })
    .map(() => randFromArray(vocabulary))
    .join(' ');

  return `${sentence.charAt(0).toUpperCase() + sentence.slice(1)}.`;
}

function resolveRangeOrCount(value: number | [number, number]): number {
  if (Array.isArray(value)) {
    const low = Math.max(1, Math.floor(Math.min(value[0], value[1])));
    const high = Math.max(low, Math.floor(Math.max(value[0], value[1])));
    return randIntFromInterval(low, high);
  }
  return Math.max(1, Math.floor(value));
}

export function generateLoremIpsum({
  paragraphCount = 1,
  sentencePerParagraph = 3,
  wordCount = 10,
  startWithLoremIpsum = true,
  asHTML = false,
}: {
  paragraphCount?: number
  sentencePerParagraph?: number | [number, number]
  wordCount?: number | [number, number]
  startWithLoremIpsum?: boolean
  asHTML?: boolean
}) {
  if (!Number.isFinite(paragraphCount) || paragraphCount <= 0) {
    return '';
  }

  const safeParagraphCount = Math.floor(paragraphCount);
  const paragraphs = Array.from({ length: safeParagraphCount }, () => {
    const sentenceCount = resolveRangeOrCount(sentencePerParagraph);
    return Array.from({ length: sentenceCount }, () => generateSentence(resolveRangeOrCount(wordCount)));
  });

  if (startWithLoremIpsum && paragraphs.length > 0 && paragraphs[0].length > 0) {
    paragraphs[0][0] = firstSentence;
  }

  if (asHTML) {
    return `<p>${paragraphs.map(s => s.join(' ')).join('</p>\n\n<p>')}</p>`;
  }

  return paragraphs.map(s => s.join(' ')).join('\n\n');
}
