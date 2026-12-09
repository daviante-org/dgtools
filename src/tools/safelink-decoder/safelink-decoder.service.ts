const SAFELINKS_HOST_SUFFIXES = [
  '.safelinks.protection.outlook.com',
  '.safelinks.protection.office365.us',
  '.safelinks.protection.partner.outlook.cn',
] as const;

export function decodeSafeLinksURL(safeLinksUrl: string): string {
  const unescaped = safeLinksUrl.trim().replace(/&amp;/gi, '&');
  if (!unescaped) {
    throw new Error('Invalid SafeLinks URL provided');
  }

  let parsed: URL;
  try {
    parsed = new URL(unescaped);
  }
  catch (_) {
    throw new Error('Invalid SafeLinks URL provided');
  }

  const hostname = parsed.hostname.toLowerCase();
  const isSafeLinksHost = SAFELINKS_HOST_SUFFIXES.some(
    suffix => hostname === suffix.slice(1) || hostname.endsWith(suffix),
  );

  if (parsed.protocol !== 'https:' || !isSafeLinksHost) {
    throw new Error('Invalid SafeLinks URL provided');
  }

  const targetUrl = parsed.searchParams.get('url');
  if (!targetUrl || !targetUrl.trim()) {
    throw new Error('Invalid SafeLinks URL provided: missing url parameter');
  }

  return targetUrl;
}
