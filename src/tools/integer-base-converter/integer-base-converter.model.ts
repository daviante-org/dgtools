const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/';

export function convertBase({ value, fromBase, toBase }: { value: string; fromBase: number; toBase: number }) {
  if (
    !Number.isInteger(fromBase)
    || fromBase < 2
    || fromBase > 64
    || !Number.isInteger(toBase)
    || toBase < 2
    || toBase > 64
  ) {
    throw new Error('Base must be between 2 and 64');
  }

  const trimmed = value.trim();
  if (trimmed === '') {
    return '0';
  }

  const isNegative = trimmed.startsWith('-');
  const rawDigits = isNegative ? trimmed.slice(1) : trimmed;

  if (isNegative && rawDigits.length === 0) {
    throw new Error(`Invalid digit "-" for base ${fromBase}.`);
  }

  const fromRange = DIGITS.slice(0, fromBase);
  const bigFromBase = BigInt(fromBase);

  let decValue = 0n;
  for (const ch of rawDigits) {
    const normalizedChar = fromBase <= 36 ? ch.toLowerCase() : ch;
    const digitIndex = fromRange.indexOf(normalizedChar);
    if (digitIndex === -1) {
      throw new Error(`Invalid digit "${ch}" for base ${fromBase}.`);
    }
    decValue = decValue * bigFromBase + BigInt(digitIndex);
  }

  if (decValue === 0n) {
    return '0';
  }

  const bigToBase = BigInt(toBase);
  const outChars: string[] = [];
  while (decValue > 0n) {
    outChars.push(DIGITS[Number(decValue % bigToBase)]);
    decValue /= bigToBase;
  }

  const converted = outChars.reverse().join('');
  return isNegative ? `-${converted}` : converted;
}
