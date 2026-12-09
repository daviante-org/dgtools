import { Base64 } from 'js-base64';

export { textToBase64, base64ToText, isValidBase64, removePotentialDataAndMimePrefix };

function textToBase64(str: string, { makeUrlSafe = false }: { makeUrlSafe?: boolean } = {}) {
  const encoded = Base64.encode(str);
  return makeUrlSafe ? makeUriSafe(encoded) : encoded;
}

function base64ToText(str: string, { makeUrlSafe = false }: { makeUrlSafe?: boolean } = {}) {
  if (!isValidBase64(str, { makeUrlSafe })) {
    throw new Error('Incorrect base64 string');
  }

  let cleanStr = removePotentialDataAndMimePrefix(str).trim();
  if (makeUrlSafe) {
    cleanStr = unURI(cleanStr);
  }

  try {
    return Base64.decode(cleanStr);
  }
  catch (_) {
    throw new Error('Incorrect base64 string');
  }
}

function removePotentialDataAndMimePrefix(str: string) {
  return str.replace(/^data:[^;,]*;base64,/i, '');
}

function isValidBase64(str: string, { makeUrlSafe = false }: { makeUrlSafe?: boolean } = {}) {
  const stripped = removePotentialDataAndMimePrefix(str).replace(/\s/g, '');
  if (stripped === '') {
    return true;
  }

  if (makeUrlSafe) {
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(stripped)) {
      return false;
    }
    const cleanStr = removePotentialPadding(unURI(stripped));
    try {
      const reEncodedBase64 = Base64.fromUint8Array(Base64.toUint8Array(cleanStr));
      return removePotentialPadding(reEncodedBase64) === cleanStr;
    }
    catch (_) {
      return false;
    }
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(stripped) || stripped.length % 4 !== 0) {
    return false;
  }

  try {
    const reEncodedBase64 = Base64.fromUint8Array(Base64.toUint8Array(stripped));
    return reEncodedBase64 === stripped;
  }
  catch (_) {
    return false;
  }
}

function makeUriSafe(encoded: string) {
  return encoded.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function unURI(encoded: string): string {
  return encoded
    .replace(/-/g, '+')
    .replace(/_/g, '/');
}

function removePotentialPadding(str: string) {
  return str.replace(/=/g, '');
}
