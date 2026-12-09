import { Netmask } from 'netmask';

export { IPV4_CIDR_REGEX, getIPClass, getNetworkInfo, getAdjacentBlock, canSwitchToBlock };

const IPV4_OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const IPV4_REGEX = new RegExp(`^(${IPV4_OCTET}\\.){3}${IPV4_OCTET}$`);
const IPV4_CIDR_REGEX = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\/(3[0-2]|[12]?\d))?$/;

const MAX_IPV4_INT = 0xFFFFFFFF;

function ipv4BaseToUint32(ip: string): number {
  return ip
    .split('.')
    .reduce((acc, part) => acc * 256 + Number(part), 0);
}

function uint32ToIpv4(ipInt: number): string {
  return [
    Math.floor(ipInt / 16777216) & 255,
    Math.floor(ipInt / 65536) & 255,
    Math.floor(ipInt / 256) & 255,
    ipInt & 255,
  ].join('.');
}

function getNetworkInfo(address: string): Netmask {
  const trimmed = address.trim();
  if (!IPV4_CIDR_REGEX.test(trimmed)) {
    throw new Error('Invalid IPv4 address or CIDR mask');
  }
  return new Netmask(trimmed);
}

function canSwitchToBlock(block: Netmask, count = 1): boolean {
  if (!Number.isFinite(count) || count === 0) {
    return false;
  }
  const baseInt = ipv4BaseToUint32(block.base);
  const nextBase = baseInt + count * block.size;
  const nextLast = nextBase + block.size - 1;
  return nextBase >= 0 && nextLast <= MAX_IPV4_INT;
}

function getAdjacentBlock(block: Netmask, count = 1): string | undefined {
  if (!canSwitchToBlock(block, count)) {
    return undefined;
  }
  const baseInt = ipv4BaseToUint32(block.base);
  const nextBase = baseInt + count * block.size;
  return `${uint32ToIpv4(nextBase)}/${block.bitmask}`;
}

function getIPClass({ ip }: { ip: string }) {
  const trimmed = ip.trim();
  if (!IPV4_REGEX.test(trimmed)) {
    return undefined;
  }

  const [firstOctet] = trimmed.split('.').map(Number);

  if (firstOctet === 0) {
    return 'Reserved';
  }
  if (firstOctet >= 1 && firstOctet <= 126) {
    return 'A';
  }
  if (firstOctet === 127) {
    return 'Loopback';
  }
  if (firstOctet >= 128 && firstOctet <= 191) {
    return 'B';
  }
  if (firstOctet >= 192 && firstOctet <= 223) {
    return 'C';
  }
  if (firstOctet >= 224 && firstOctet <= 239) {
    return 'D';
  }
  if (firstOctet >= 240 && firstOctet <= 255) {
    return 'E';
  }

  return undefined;
}
