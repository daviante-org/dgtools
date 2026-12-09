import { describe, expect, it } from 'vitest';
import { escapeHtmlEntities, unescapeHtmlEntities } from './html-entities.service';

describe('html-entities.service', () => {
  it('escapes HTML special characters and optionally non-ASCII code points', () => {
    expect(escapeHtmlEntities('<title>IT Tool & "Friends"</title>')).toBe(
      '&lt;title&gt;IT Tool &amp; &quot;Friends&quot;&lt;/title&gt;',
    );
    expect(escapeHtmlEntities('Café 😀', { escapeNonAscii: true })).toBe('Caf&#xE9; &#x1F600;');
  });

  it('unescapes named HTML5 entities, decimal/hex numeric character references, and prevents double-unescaping', () => {
    expect(unescapeHtmlEntities('&lt;title&gt;IT Tool&lt;/title&gt;')).toBe('<title>IT Tool</title>');
    expect(unescapeHtmlEntities('&copy; 2026 &mdash; &#128512; &#x1F600; &hearts;')).toBe('© 2026 — 😀 😀 ♥');
    expect(unescapeHtmlEntities('&amp;lt;script&amp;gt;')).toBe('&lt;script&gt;');
    expect(unescapeHtmlEntities('&#x110000; &#55296; &#999999999;')).toBe('&#x110000; &#55296; &#999999999;');
    expect(unescapeHtmlEntities('<b>&copy;</b>')).toBe('<b>©</b>');
  });
});
