import jwtDecode, { type JwtHeader, type JwtPayload } from 'jwt-decode';
import _ from 'lodash';
import { ALGORITHM_DESCRIPTIONS, CLAIM_DESCRIPTIONS } from './jwt-parser.constants';

export { decodeJwt };

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeJwt({ jwt, nowSeconds = Math.floor(Date.now() / 1000) }: { jwt: string; nowSeconds?: number }) {
  const trimmed = jwt.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    throw new Error('Invalid JWT: expected 3 dot-separated parts (header.payload.signature)');
  }
  if (!parts.every(part => /^[A-Za-z0-9_-]*={0,2}$/.test(part))) {
    throw new Error('Invalid JWT: parts must be Base64url encoded');
  }

  const rawHeader = jwtDecode<JwtHeader>(trimmed, { header: true });
  const rawPayload = jwtDecode<JwtPayload>(trimmed);

  if (!isPlainRecord(rawHeader) || !isPlainRecord(rawPayload)) {
    throw new Error('Invalid JWT: decoded header and payload must be JSON objects');
  }

  const header = _.map(rawHeader, (value, claim) => parseClaims({ claim, value }));
  const payload = _.map(rawPayload, (value, claim) => parseClaims({ claim, value }));

  const algValue = typeof rawHeader.alg === 'string' ? rawHeader.alg : '';
  const isAlgNone = algValue.trim().toLowerCase() === 'none';
  const hasEmptySignature = parts[2].replace(/=+$/, '') === '';

  const exp = typeof rawPayload.exp === 'number' && Number.isFinite(rawPayload.exp) ? rawPayload.exp : undefined;
  const nbf = typeof rawPayload.nbf === 'number' && Number.isFinite(rawPayload.nbf) ? rawPayload.nbf : undefined;

  const isExpired = exp !== undefined && exp <= nowSeconds;
  const isNotYetValid = nbf !== undefined && nbf > nowSeconds;

  return {
    header,
    payload,
    meta: {
      alg: algValue,
      isAlgNone,
      hasEmptySignature,
      isExpired,
      isNotYetValid,
      expFormatted: exp !== undefined ? dateFormatter(exp) : undefined,
      nbfFormatted: nbf !== undefined ? dateFormatter(nbf) : undefined,
    },
  };
}

function parseClaims({ claim, value }: { claim: string; value: unknown }) {
  const claimDescription = CLAIM_DESCRIPTIONS[claim];
  const formattedValue = isPlainRecord(value) || Array.isArray(value) ? JSON.stringify(value, null, 3) : _.toString(value);
  const friendlyValue = getFriendlyValue({ claim, value });

  return {
    value: formattedValue,
    friendlyValue,
    claim,
    claimDescription,
  };
}

function getFriendlyValue({ claim, value }: { claim: string; value: unknown }) {
  if (['exp', 'nbf', 'iat', 'auth_time', 'updated_at'].includes(claim)) {
    return dateFormatter(value);
  }

  if (claim === 'alg' && typeof value === 'string') {
    return ALGORITHM_DESCRIPTIONS[value] ?? (value.toLowerCase() === 'none' ? ALGORITHM_DESCRIPTIONS.none : undefined);
  }

  return undefined;
}

function dateFormatter(value: unknown) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return undefined;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }

  const seconds = Number(value);
  if (!Number.isFinite(seconds)) {
    return undefined;
  }

  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
}
