import { describe, expect, it } from 'vitest';
import {
  formatUlaSections,
  generateRandomGlobalIdHex,
  generateRfc4193GlobalIdHex,
  macToModifiedEui64Hex,
  timestampToNtp64Hex,
} from './ipv6-ula-generator.models';

describe('ipv6-ula-generator models', () => {
  it('converts MAC address to Modified EUI-64 (flipping U/L bit and inserting fffe)', () => {
    expect(macToModifiedEui64Hex('20:37:06:12:34:56')).toBe('223706fffe123456');
    expect(macToModifiedEui64Hex('2037.0612.3456')).toBe('223706fffe123456');
    expect(() => macToModifiedEui64Hex('invalid')).toThrow();
  });

  it('produces 64-bit NTP hex and deterministic 40-bit SHA-1 Global ID per RFC 4193', () => {
    expect(timestampToNtp64Hex(0)).toBe('83aa7e8000000000');
    const globalId = generateRfc4193GlobalIdHex({ macAddress: '20:37:06:12:34:56', nowMs: 1700000000000 });
    expect(globalId).toMatch(/^[0-9a-f]{10}$/);
    expect(generateRandomGlobalIdHex()).toMatch(/^[0-9a-f]{10}$/);
  });

  it('formats canonical RFC 5952 ULA and expanded /64 blocks', () => {
    const sections = formatUlaSections('123456789a');
    expect(sections).toEqual([
      { label: 'IPv6 ULA:', value: 'fd12:3456:789a::/48' },
      { label: 'First routable block:', value: 'fd12:3456:789a::/64' },
      { label: 'First routable block (expanded):', value: 'fd12:3456:789a:0:0:0:0/64' },
      { label: 'Last routable block:', value: 'fd12:3456:789a:ffff::/64' },
    ]);
  });
});
