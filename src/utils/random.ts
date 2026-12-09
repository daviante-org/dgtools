function getRandomUint32(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0];
}

const random = (): number => getRandomUint32() / 0x100000000;

function randIntFromInterval(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const range = hi - lo + 1;
  if (!Number.isFinite(range) || range <= 1) {
    return lo;
  }

  const maxUnbiased = Math.floor(0x100000000 / range) * range;
  let value = 0;
  do {
    value = getRandomUint32();
  } while (value >= maxUnbiased);

  return lo + (value % range);
}

function randFromArray<T>(array: readonly T[]): T {
  return array[randIntFromInterval(0, array.length - 1)];
}

// Cryptographically secure Durstenfeld / Fisher-Yates shuffle
function shuffleArrayMutate<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = randIntFromInterval(0, i);
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

const shuffleArray = <T>(array: readonly T[]): T[] => shuffleArrayMutate([...array]);

function shuffleString(str: string, delimiter = ''): string {
  return (delimiter === '' ? shuffleArrayMutate(Array.from(str)) : shuffleArrayMutate(str.split(delimiter))).join(delimiter);
}

function generateRandomId(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return `id-${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`;
}

export {
  randFromArray,
  randIntFromInterval,
  random,
  shuffleArray,
  shuffleArrayMutate,
  shuffleString,
  generateRandomId,
};
