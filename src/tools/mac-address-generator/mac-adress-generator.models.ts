import _ from 'lodash';
import { randIntFromInterval } from '@/utils/random';

export { splitPrefix, generateRandomMacAddress };

function splitPrefix(prefix: string): string[] {
  const base = prefix.match(/[^0-9a-f]/i) === null
    ? prefix.match(/.{1,2}/g) ?? []
    : prefix.split(/[^0-9a-f]/i).flatMap(part => part.length > 2 ? (part.match(/.{1,2}/g) ?? []) : [part]);

  return base.filter(Boolean).map(byte => byte.padStart(2, '0'));
}

function generateRandomMacAddress({
  prefix: rawPrefix = '',
  separator = ':',
  getRandomByte = () => randIntFromInterval(0, 255).toString(16).padStart(2, '0'),
}: {
  prefix?: string
  separator?: string
  getRandomByte?: () => string
} = {}) {
  const prefix = splitPrefix(rawPrefix).slice(0, 6);

  const randomBytes = _.times(Math.max(0, 6 - prefix.length), getRandomByte);
  const bytes = [...prefix, ...randomBytes];

  if (separator === '.') {
    return _.chunk(bytes, 2)
      .map(group => group.join(''))
      .join('.');
  }

  return bytes.join(separator);
}
