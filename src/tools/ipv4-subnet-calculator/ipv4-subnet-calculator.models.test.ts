import { describe, expect, it } from 'vitest';
import { canSwitchToBlock, getAdjacentBlock, getIPClass, getNetworkInfo } from './ipv4-subnet-calculator.models';

describe('ipv4-subnet-calculator models', () => {
  it('enforces strict dotted-decimal IPv4 and /0../32 CIDR before Netmask', () => {
    expect(getNetworkInfo('192.168.0.1/24').base).toBe('192.168.0.0');
    expect(getNetworkInfo('10.0.0.1').bitmask).toBe(32);
    expect(() => getNetworkInfo('192.168.0.1/-1')).toThrow();
    expect(() => getNetworkInfo('192.168.0.1/33')).toThrow();
    expect(() => getNetworkInfo('010.0.0.1/24')).toThrow();
    expect(() => getNetworkInfo('192.168.0.1/24abc')).toThrow();
  });

  it('guards 32-bit wraparound in getAdjacentBlock', () => {
    const first = getNetworkInfo('0.0.0.0/24');
    expect(canSwitchToBlock(first, -1)).toBe(false);
    expect(getAdjacentBlock(first, -1)).toBeUndefined();
    expect(getAdjacentBlock(first, 1)).toBe('0.0.1.0/24');

    const last = getNetworkInfo('255.255.255.0/24');
    expect(canSwitchToBlock(last, 1)).toBe(false);
    expect(getAdjacentBlock(last, 1)).toBeUndefined();
    expect(getAdjacentBlock(last, -1)).toBe('255.255.254.0/24');
  });

  it('classifies IPv4 classes including 0.x.x.x, 127.x.x.x, and invalid octets', () => {
    expect(getIPClass({ ip: '0.0.0.0' })).toBe('Reserved');
    expect(getIPClass({ ip: '10.0.0.1' })).toBe('A');
    expect(getIPClass({ ip: '127.0.0.1' })).toBe('Loopback');
    expect(getIPClass({ ip: '172.16.0.1' })).toBe('B');
    expect(getIPClass({ ip: '192.168.0.1' })).toBe('C');
    expect(getIPClass({ ip: '224.0.0.1' })).toBe('D');
    expect(getIPClass({ ip: '240.0.0.1' })).toBe('E');
    expect(getIPClass({ ip: 'invalid' })).toBeUndefined();
    expect(getIPClass({ ip: '-1.0.0.0' })).toBeUndefined();
  });
});
