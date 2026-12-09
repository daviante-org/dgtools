import { parse as parseToml } from 'smol-toml';
import { isNotThrowing } from '../../utils/boolean';

export { isValidToml, parseTomlSafe };

function parseTomlSafe(toml: string) {
  return parseToml(toml, { integersAsBigInt: 'asNeeded' });
}

function isValidToml(toml: string): boolean {
  return isNotThrowing(() => parseTomlSafe(toml));
}
