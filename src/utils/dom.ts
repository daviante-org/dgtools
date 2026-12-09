import DomPurify from 'dompurify';

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeHttpOrRelativeHref(href: string | undefined | null): boolean {
  if (!href) {
    return false;
  }
  const trimmed = href.trim();
  if (trimmed === '' || trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, 'https://dgtools.local');
    return ['http:', 'https:', 'mailto:', 'tel:', 'otpauth:'].includes(parsed.protocol);
  }
  catch (_) {
    return false;
  }
}

/**
 * Sanitizes and inserts untrusted HTML into an Element, preferring the native
 * Sanitizer API (`Element.prototype.setHTML`) when available and falling back to DOMPurify.
 */
export function setSafeHTML(target: Element, untrustedHtml: string): void {
  const maybeSetHTML = (target as Element & { setHTML?: (input: string) => void }).setHTML;
  if (typeof maybeSetHTML === 'function') {
    maybeSetHTML.call(target, untrustedHtml);
    return;
  }

  const clean = DomPurify.sanitize(untrustedHtml, {
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
  target.innerHTML = clean;
}
