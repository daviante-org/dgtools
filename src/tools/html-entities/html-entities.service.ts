const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;',
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: '\'',
  nbsp: '\u00A0',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  sect: '§',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  larr: '←',
  uarr: '↑',
  rarr: '→',
  darr: '↓',
  le: '≤',
  ge: '≥',
  ne: '≠',
  asymp: '≈',
  infin: '∞',
  micro: 'µ',
  para: '¶',
  middot: '·',
};

const domEntityCache = new Map<string, string>();

function decodeNamedEntityFallback(name: string): string | null {
  if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)) {
    return NAMED_ENTITIES[name];
  }
  const lower = name.toLowerCase();
  if (['amp', 'lt', 'gt', 'quot', 'apos', 'nbsp', 'copy', 'reg'].includes(lower)) {
    return NAMED_ENTITIES[lower];
  }

  const cached = domEntityCache.get(name);
  if (cached !== undefined) {
    return cached;
  }

  if (typeof DOMParser !== 'undefined') {
    const rawEntity = `&${name};`;
    const doc = new DOMParser().parseFromString(rawEntity, 'text/html');
    const decoded = doc.documentElement.textContent ?? rawEntity;
    if (decoded !== rawEntity) {
      domEntityCache.set(name, decoded);
      return decoded;
    }
  }

  return null;
}

function isValidUnicodeScalar(cp: number): boolean {
  return Number.isInteger(cp) && cp >= 1 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF);
}

export function escapeHtmlEntities(input: string, { escapeNonAscii = false }: { escapeNonAscii?: boolean } = {}): string {
  const baseEscaped = input.replace(/[&<>"']/g, ch => ESCAPE_MAP[ch]);
  if (!escapeNonAscii) {
    return baseEscaped;
  }

  return Array.from(baseEscaped)
    .map((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp > 0x7E ? `&#x${cp.toString(16).toUpperCase()};` : ch;
    })
    .join('');
}

export function unescapeHtmlEntities(input: string): string {
  return input.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z][a-zA-Z0-9]*));/g, (fullMatch, decDigits?: string, hexDigits?: string, named?: string) => {
    if (decDigits !== undefined) {
      const cp = Number.parseInt(decDigits, 10);
      return isValidUnicodeScalar(cp) ? String.fromCodePoint(cp) : fullMatch;
    }

    if (hexDigits !== undefined) {
      const cp = Number.parseInt(hexDigits, 16);
      return isValidUnicodeScalar(cp) ? String.fromCodePoint(cp) : fullMatch;
    }

    if (named !== undefined) {
      return decodeNamedEntityFallback(named) ?? fullMatch;
    }

    return fullMatch;
  });
}
