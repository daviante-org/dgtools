import { escapeHtml } from '@/utils/dom';

export interface GenerateMetaTagsOptions {
  generateTwitterCompatibleMeta?: boolean
}

const OG_ROOT_KEYS = [
  'type',
  'title',
  'description',
  'url',
  'site_name',
  'locale',
  'image',
  'image:alt',
  'image:width',
  'image:height',
] as const;

const OG_NAMESPACE_PREFIXES = ['article:', 'book:', 'profile:', 'music:', 'video:'] as const;

function toNonEmptyStrings(value: unknown): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap(item => toNonEmptyStrings(item));
  }
  if (typeof value === 'string') {
    return value.trim().length > 0 ? [value] : [];
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)];
  }
  return [];
}

function formatMetaName(name: string, content: string): string {
  return `<meta name="${escapeHtml(name)}" content="${escapeHtml(content)}" />`;
}

function formatMetaProperty(property: string, content: string): string {
  return `<meta property="${escapeHtml(property)}" content="${escapeHtml(content)}" />`;
}

export function generateMetaTags(
  metadata: Record<string, unknown>,
  options: GenerateMetaTagsOptions = {},
): string {
  const { generateTwitterCompatibleMeta = true } = options;
  const lines: string[] = [];

  const titleValues = toNonEmptyStrings(metadata.title);
  if (titleValues.length > 0) {
    lines.push(`<title>${escapeHtml(titleValues[0])}</title>`);
  }

  const descriptionValues = toNonEmptyStrings(metadata.description);
  if (descriptionValues.length > 0) {
    lines.push(formatMetaName('description', descriptionValues[0]));
  }

  const handledKeys = new Set<string>(['twitter']);

  for (const key of OG_ROOT_KEYS) {
    handledKeys.add(key);
    for (const val of toNonEmptyStrings(metadata[key])) {
      lines.push(formatMetaProperty(`og:${key}`, val));
    }
  }

  for (const [key, rawVal] of Object.entries(metadata)) {
    if (handledKeys.has(key) || key.startsWith('twitter:')) {
      continue;
    }

    if (key.startsWith('og:')) {
      handledKeys.add(key);
      for (const val of toNonEmptyStrings(rawVal)) {
        lines.push(formatMetaProperty(key, val));
      }
      continue;
    }

    if (OG_NAMESPACE_PREFIXES.some(prefix => key.startsWith(prefix))) {
      handledKeys.add(key);
      for (const val of toNonEmptyStrings(rawVal)) {
        lines.push(formatMetaProperty(key, val));
      }
    }
  }

  const twitterEntries = new Map<string, string[]>();

  if (metadata.twitter && typeof metadata.twitter === 'object' && !Array.isArray(metadata.twitter)) {
    for (const [subKey, rawVal] of Object.entries(metadata.twitter as Record<string, unknown>)) {
      const normalized = subKey.startsWith('twitter:') ? subKey : `twitter:${subKey}`;
      const vals = toNonEmptyStrings(rawVal);
      if (vals.length > 0) {
        twitterEntries.set(normalized, vals);
      }
    }
  }

  for (const [key, rawVal] of Object.entries(metadata)) {
    if (key.startsWith('twitter:')) {
      const vals = toNonEmptyStrings(rawVal);
      if (vals.length > 0) {
        twitterEntries.set(key, vals);
      }
    }
  }

  if (generateTwitterCompatibleMeta) {
    const fallbacks: Array<[string, unknown]> = [
      ['twitter:title', metadata.title],
      ['twitter:description', metadata.description],
      ['twitter:image', metadata.image],
      ['twitter:image:alt', metadata['image:alt']],
    ];
    for (const [twitterKey, fallbackSource] of fallbacks) {
      if (!twitterEntries.has(twitterKey)) {
        const vals = toNonEmptyStrings(fallbackSource);
        if (vals.length > 0) {
          twitterEntries.set(twitterKey, vals);
        }
      }
    }
  }

  const orderedTwitterKeys = [
    'twitter:card',
    'twitter:site',
    'twitter:creator',
    'twitter:title',
    'twitter:description',
    'twitter:image',
    'twitter:image:alt',
  ];

  for (const key of orderedTwitterKeys) {
    const vals = twitterEntries.get(key);
    if (vals) {
      for (const val of vals) {
        lines.push(formatMetaName(key, val));
      }
      twitterEntries.delete(key);
    }
  }

  for (const [key, vals] of twitterEntries.entries()) {
    for (const val of vals) {
      lines.push(formatMetaName(key, val));
    }
  }

  return lines.join('\n');
}
