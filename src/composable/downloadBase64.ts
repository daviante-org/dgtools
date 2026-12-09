import { extension as getExtensionFromMimeType, lookup as getMimeTypeFromExtension } from 'mime-types';
import type { Ref } from 'vue';
import _ from 'lodash';

export {
  getMimeTypeFromBase64,
  getMimeTypeFromExtension,
  getExtensionFromMimeType,
  sanitizeDownloadFileName,
  useDownloadFileFromBase64,
  useDownloadFileFromBase64Refs,
  previewImageFromBase64,
};

const commonMimeTypesSignatures: Record<string, string> = {
  'JVBERi0': 'application/pdf',
  'R0lGODdh': 'image/gif',
  'R0lGODlh': 'image/gif',
  'iVBORw0KGgo': 'image/png',
  '/9j/': 'image/jpg',
  'UklGR': 'image/webp',
  'PHN2Zy': 'image/svg+xml',
};

const DATA_URI_BASE64_RE = /^data:([a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+);base64,/i;
const SAFE_BASE64_PAYLOAD_RE = /^[A-Za-z0-9+/_-\s]*={0,2}$/;

function getMimeTypeFromBase64({ base64String }: { base64String: string }) {
  const trimmed = base64String.trim();
  const [, mimeTypeFromBase64] = trimmed.match(DATA_URI_BASE64_RE) ?? [];

  if (mimeTypeFromBase64) {
    return { mimeType: mimeTypeFromBase64.toLowerCase() };
  }

  const inferredMimeType = _.find(commonMimeTypesSignatures, (_mimeType, signature) => trimmed.startsWith(signature));

  if (inferredMimeType) {
    return { mimeType: inferredMimeType };
  }

  return { mimeType: undefined };
}

function getFileExtensionFromMimeType({
  mimeType,
  defaultExtension = 'txt',
}: {
  mimeType: string | undefined
  defaultExtension?: string
}) {
  if (mimeType) {
    const ext = getExtensionFromMimeType(mimeType);
    return ext || defaultExtension;
  }

  return defaultExtension;
}

function sanitizeSegment(raw: string): string {
  return raw
    // Strip control chars, bidi overrides (RTLO), and path/Windows-reserved chars
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069/\\:*?"<>|]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .trim();
}

function sanitizeDownloadFileName(filename?: string, extension?: string): string {
  const cleanExt = sanitizeSegment(extension ?? '').replace(/^\./, '') || 'txt';
  const rawBase = sanitizeSegment(filename ?? '') || 'file';

  if (rawBase.toLowerCase().endsWith(`.${cleanExt.toLowerCase()}`)) {
    return rawBase;
  }

  return `${rawBase}.${cleanExt}`;
}

function buildSafeBase64DataUri({
  sourceValue,
  defaultExtension,
  fileMimeType,
}: {
  sourceValue: string
  defaultExtension: string
  fileMimeType?: string
}): { dataUri: string; mimeType: string } {
  const trimmed = sourceValue.trim();
  if (trimmed === '') {
    throw new Error('Base64 string is empty');
  }

  const { mimeType: detectedMime } = getMimeTypeFromBase64({ base64String: trimmed });

  if (DATA_URI_BASE64_RE.test(trimmed)) {
    const payload = trimmed.replace(DATA_URI_BASE64_RE, '').replace(/\s/g, '');
    if (!SAFE_BASE64_PAYLOAD_RE.test(payload)) {
      throw new Error('Invalid Base64 payload');
    }
    const resolvedMime = detectedMime ?? 'application/octet-stream';
    return {
      dataUri: `data:${resolvedMime};base64,${payload}`,
      mimeType: resolvedMime,
    };
  }

  // Reject any non-data URI scheme (e.g. javascript:, data: without base64, http:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    throw new Error('Unsupported or unsafe URI scheme');
  }

  const cleanPayload = trimmed.replace(/\s/g, '');
  if (!SAFE_BASE64_PAYLOAD_RE.test(cleanPayload)) {
    throw new Error('Invalid Base64 payload');
  }

  const lookupMime = getMimeTypeFromExtension(defaultExtension);
  const resolvedMime = detectedMime ?? fileMimeType ?? (typeof lookupMime === 'string' ? lookupMime : 'application/octet-stream');

  return {
    dataUri: `data:${resolvedMime};base64,${cleanPayload}`,
    mimeType: resolvedMime,
  };
}

function downloadFromBase64({
  sourceValue,
  filename,
  extension,
  fileMimeType,
}: {
  sourceValue: string
  filename?: string
  extension?: string
  fileMimeType?: string
}) {
  const nonEmptyExt = extension && extension.trim() !== '' ? extension.trim() : undefined;
  const defaultExtension = nonEmptyExt ?? 'txt';
  const { dataUri, mimeType } = buildSafeBase64DataUri({
    sourceValue,
    defaultExtension,
    fileMimeType,
  });

  const cleanExtension = nonEmptyExt ?? getFileExtensionFromMimeType({ mimeType, defaultExtension });
  const cleanFileName = sanitizeDownloadFileName(filename, cleanExtension);

  const a = document.createElement('a');
  a.href = dataUri;
  a.download = cleanFileName;
  a.rel = 'noopener noreferrer';
  a.click();
}

function useDownloadFileFromBase64({
  source,
  filename,
  extension,
  fileMimeType,
}: {
  source: Ref<string>
  filename?: string
  extension?: string
  fileMimeType?: string
}) {
  return {
    download() {
      downloadFromBase64({ sourceValue: source.value, filename, extension, fileMimeType });
    },
  };
}

function useDownloadFileFromBase64Refs({
  source,
  filename,
  extension,
}: {
  source: Ref<string>
  filename?: Ref<string>
  extension?: Ref<string>
}) {
  return {
    download() {
      downloadFromBase64({ sourceValue: source.value, filename: filename?.value, extension: extension?.value });
    },
  };
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

function previewImageFromBase64(base64String: string): HTMLImageElement {
  const { dataUri, mimeType } = buildSafeBase64DataUri({
    sourceValue: base64String,
    defaultExtension: 'png',
    fileMimeType: 'image/png',
  });

  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new Error('Provided Base64 content is not a supported image format');
  }

  const img = document.createElement('img');
  img.src = dataUri;

  const container = document.createElement('div');
  container.appendChild(img);

  const previewContainer = document.getElementById('previewContainer');
  if (previewContainer) {
    previewContainer.replaceChildren(container);
  }
  else {
    throw new Error('Preview container element not found');
  }

  return img;
}
