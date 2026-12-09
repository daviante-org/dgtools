import { get } from '@vueuse/core';
import { type MaybeRef, computed } from 'vue';

export { obfuscateString, useObfuscateString };

function obfuscateString(
  str: string,
  {
    replacementChar = '*',
    keepFirst = 4,
    keepLast = 0,
    keepSpace = true,
  }: {
    replacementChar?: string
    keepFirst?: number | null
    keepLast?: number | null
    keepSpace?: boolean
  } = {},
): string {
  const chars = Array.from(str);
  if (chars.length === 0) {
    return '';
  }

  const safeKeepFirst = Number.isFinite(keepFirst) ? Math.max(0, Math.floor(keepFirst as number)) : 0;
  const safeKeepLast = Number.isFinite(keepLast) ? Math.max(0, Math.floor(keepLast as number)) : 0;

  // Never expose 100% of a short string in plaintext when keepFirst + keepLast covers the entire length
  const maskAll = chars.length <= safeKeepFirst + safeKeepLast;

  return chars
    .map((char, index) => {
      if (keepSpace && char === ' ') {
        return char;
      }
      if (maskAll) {
        return replacementChar;
      }
      return index < safeKeepFirst || index >= chars.length - safeKeepLast ? char : replacementChar;
    })
    .join('');
}

function useObfuscateString(
  str: MaybeRef<string>,
  config: {
    replacementChar?: MaybeRef<string>
    keepFirst?: MaybeRef<number | null>
    keepLast?: MaybeRef<number | null>
    keepSpace?: MaybeRef<boolean>
  } = {},
) {
  return computed(() =>
    obfuscateString(get(str), {
      replacementChar: get(config.replacementChar),
      keepFirst: get(config.keepFirst),
      keepLast: get(config.keepLast),
      keepSpace: get(config.keepSpace),
    }),
  );
}
