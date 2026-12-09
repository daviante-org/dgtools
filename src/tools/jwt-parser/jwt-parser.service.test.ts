import { describe, expect, it } from 'vitest';
import { decodeJwt } from './jwt-parser.service';

function toB64Url(json: unknown): string {
  return btoa(JSON.stringify(json)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('jwt-parser.service', () => {
  it('enforces 3-part JWT format and plain JSON object header/payload', () => {
    expect(() => decodeJwt({ jwt: 'only.two' })).toThrow(/3 dot-separated parts/);
    expect(() => decodeJwt({ jwt: `${toB64Url(['array'])}.${toB64Url({ sub: '1' })}.sig` })).toThrow(/JSON objects/);
    expect(() => decodeJwt({ jwt: `${toB64Url({ alg: 'HS256' })}.${toB64Url('string')}.sig` })).toThrow(/JSON objects/);
  });

  it('flags case-insensitive alg: "none", expired exp, not-yet-valid nbf, and invalid dates safely', () => {
    const token = `${toB64Url({ alg: 'NoNe', typ: 'JWT' })}.${toB64Url({ sub: '123', exp: 1000, nbf: 5000, iat: 'not-a-date' })}.`;
    const decoded = decodeJwt({ jwt: token, nowSeconds: 2000 });

    expect(decoded.meta.isAlgNone).toBe(true);
    expect(decoded.meta.hasEmptySignature).toBe(true);
    expect(decoded.meta.isExpired).toBe(true);
    expect(decoded.meta.isNotYetValid).toBe(true);

    const iatClaim = decoded.payload.find(c => c.claim === 'iat');
    expect(iatClaim?.friendlyValue).toBeUndefined();
  });
});
