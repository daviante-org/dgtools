import { HmacSHA1, enc } from 'crypto-js';
import _ from 'lodash';
import { createToken } from '../token-generator/token-generator.service';

export {
  generateHOTP,
  hexToBytes,
  verifyHOTP,
  generateTOTP,
  verifyTOTP,
  buildKeyUri,
  generateSecret,
  base32toHex,
  getCounterFromTime,
};

function hexToBytes(hex: string) {
  const trimmed = hex.trim();
  if (trimmed.length === 0) {
    return [];
  }
  const normalized = trimmed.length % 2 === 1 ? `0${trimmed}` : trimmed;
  return (normalized.match(/.{2}/g) ?? []).map(char => Number.parseInt(char, 16));
}

function computeHMACSha1(message: string, key: string) {
  return HmacSHA1(enc.Hex.parse(message), enc.Hex.parse(base32toHex(key))).toString(enc.Hex);
}

function base32toHex(base32: string) {
  const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = base32
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .replace(/=+$/, '');

  if (cleaned.length === 0 || !/^[A-Z2-7]+$/.test(cleaned)) {
    throw new Error('Invalid Base32 secret');
  }

  const bits = cleaned
    .split('')
    .map(value => base32Chars.indexOf(value).toString(2).padStart(5, '0'))
    .join('');

  return (bits.match(/.{8}/g) ?? [])
    .map(chunk => Number.parseInt(chunk, 2).toString(16).padStart(2, '0'))
    .join('');
}

function generateHOTP({ key, counter = 0 }: { key: string; counter?: number }) {
  const digest = computeHMACSha1(counter.toString(16).padStart(16, '0'), key);
  const bytes = hexToBytes(digest);

  const offset = bytes[19] & 0xF;
  const v
    = ((bytes[offset] & 0x7F) << 24)
    | ((bytes[offset + 1] & 0xFF) << 16)
    | ((bytes[offset + 2] & 0xFF) << 8)
    | (bytes[offset + 3] & 0xFF);

  return String(v % 1000000).padStart(6, '0');
}

function verifyHOTP({
  token,
  key,
  window = 0,
  counter = 0,
}: {
  token: string
  key: string
  window?: number
  counter?: number
}) {
  const cleanToken = token.trim();
  if (!/^\d{6}$/.test(cleanToken)) {
    return false;
  }

  const safeWindow = Math.max(0, Math.floor(window));
  const minCounter = Math.max(0, counter - safeWindow);
  const maxCounter = counter + safeWindow;

  for (let i = minCounter; i <= maxCounter; i++) {
    if (generateHOTP({ key, counter: i }) === cleanToken) {
      return true;
    }
  }

  return false;
}

function getCounterFromTime({ now, timeStep }: { now: number; timeStep: number }) {
  return Math.floor(now / 1000 / timeStep);
}

function generateTOTP({ key, now = Date.now(), timeStep = 30 }: { key: string; now?: number; timeStep?: number }) {
  const counter = getCounterFromTime({ now, timeStep });

  return generateHOTP({ key, counter });
}

function verifyTOTP({
  key,
  token,
  window = 0,
  now = Date.now(),
  timeStep = 30,
}: {
  token: string
  key: string
  window?: number
  now?: number
  timeStep?: number
}) {
  const counter = getCounterFromTime({ now, timeStep });

  return verifyHOTP({ token, key, window, counter });
}

function buildKeyUri({
  secret,
  app = 'DGTools',
  account = 'demo-user',
  algorithm = 'SHA1',
  digits = 6,
  period = 30,
}: {
  secret: string
  app?: string
  account?: string
  algorithm?: string
  digits?: number
  period?: number
}) {
  const normalizedSecret = secret.replace(/[\s-]+/g, '').replace(/=+$/, '').toUpperCase();
  const params = {
    issuer: app,
    secret: normalizedSecret,
    algorithm,
    digits,
    period,
  };

  const paramsString = _(params)
    .map((value, key) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');

  return `otpauth://totp/${encodeURIComponent(app)}:${encodeURIComponent(account)}?${paramsString}`;
}

function generateSecret(length = 32) {
  return createToken({ length, alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567' });
}
