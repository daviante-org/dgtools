import { SHA1, enc } from 'crypto-js';
import { randIntFromInterval } from '@/utils/random';
import { isValidFullMacAddress } from '@/utils/macAddress';

export type UlaGenerationMode = 'rfc4193' | 'csprng';

const NTP_UNIX_EPOCH_OFFSET_SECONDS = 2208988800;

export function macToModifiedEui64Hex(macAddress: string): string {
  if (!isValidFullMacAddress(macAddress)) {
    throw new Error('Invalid MAC address');
  }

  const cleanHex = macAddress.trim().replace(/[:.\-\s]/g, '').toLowerCase();
  const bytes: number[] = [];
  for (let i = 0; i < 12; i += 2) {
    bytes.push(Number.parseInt(cleanHex.slice(i, i + 2), 16));
  }

  const eui64 = [
    bytes[0] ^ 0x02,
    bytes[1],
    bytes[2],
    0xFF,
    0xFE,
    bytes[3],
    bytes[4],
    bytes[5],
  ];

  return eui64.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function timestampToNtp64Hex(nowMs: number): string {
  const unixSeconds = Math.floor(nowMs / 1000);
  const ntpSeconds = (unixSeconds + NTP_UNIX_EPOCH_OFFSET_SECONDS) >>> 0;
  const fractionalMs = ((nowMs % 1000) + 1000) % 1000;
  const ntpFraction = Math.floor((fractionalMs / 1000) * 0x100000000) >>> 0;

  return ntpSeconds.toString(16).padStart(8, '0') + ntpFraction.toString(16).padStart(8, '0');
}

export function generateRfc4193GlobalIdHex({
  macAddress,
  nowMs = typeof performance !== 'undefined' && typeof performance.timeOrigin === 'number'
    ? performance.timeOrigin + performance.now()
    : Date.now(),
}: {
  macAddress: string
  nowMs?: number
}): string {
  const ntpHex = timestampToNtp64Hex(nowMs);
  const eui64Hex = macToModifiedEui64Hex(macAddress);
  const digest = SHA1(enc.Hex.parse(ntpHex + eui64Hex)).toString(enc.Hex);

  return digest.slice(-10).toLowerCase();
}

export function generateRandomGlobalIdHex(): string {
  return Array.from({ length: 5 }, () => randIntFromInterval(0, 255).toString(16).padStart(2, '0')).join('');
}

export function formatUlaSections(hex40bit: string) {
  const normalized = hex40bit.toLowerCase().padStart(10, '0').slice(-10);
  const ula = `fd${normalized.slice(0, 2)}:${normalized.slice(2, 6)}:${normalized.slice(6, 10)}`;

  return [
    {
      label: 'IPv6 ULA:',
      value: `${ula}::/48`,
    },
    {
      label: 'First routable block:',
      value: `${ula}::/64`,
    },
    {
      label: 'First routable block (expanded):',
      value: `${ula}:0:0:0:0/64`,
    },
    {
      label: 'Last routable block:',
      value: `${ula}:ffff::/64`,
    },
  ];
}
