import { randIntFromInterval } from '@/utils/random';

export function createToken({
  withUppercase = true,
  withLowercase = true,
  withNumbers = true,
  withSymbols = false,
  length = 64,
  alphabet,
}: {
  withUppercase?: boolean
  withLowercase?: boolean
  withNumbers?: boolean
  withSymbols?: boolean
  length?: number
  alphabet?: string
}) {
  const allAlphabet = alphabet ?? [
    withUppercase ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '',
    withLowercase ? 'abcdefghijklmnopqrstuvwxyz' : '',
    withNumbers ? '0123456789' : '',
    withSymbols ? '.,;:!?/-"\'#{([-|\\@)]=}*+' : '',
  ].join('');

  const safeLen = Number.isFinite(length) ? Math.max(0, Math.floor(length)) : 0;
  if (allAlphabet.length === 0 || safeLen <= 0) {
    return '';
  }

  return Array.from({ length: safeLen }, () => allAlphabet[randIntFromInterval(0, allAlphabet.length - 1)]).join('');
}
