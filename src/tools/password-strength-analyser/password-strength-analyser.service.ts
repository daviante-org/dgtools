import _ from 'lodash';

export { getPasswordCrackTimeEstimation, getCharsetLength };

const KEYBOARD_ROWS = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '1234567890',
  '!@#$%^&*()',
  '1qaz2wsx3edc4rfv',
];

const COMMON_DICTIONARY_STEMS = [
  'password',
  'admin',
  'welcome',
  'letmein',
  'monkey',
  'dragon',
  'master',
  'iloveyou',
  'trustno1',
  'football',
  'baseball',
  'shadow',
  'superman',
  'sunshine',
  'princess',
  'qwerty',
];

function prettifyExponentialNotation(exponentialNotation: number) {
  const [base, exponent] = exponentialNotation.toString().split('e');
  const baseAsNumber = Number.parseFloat(base);
  const prettyBase = baseAsNumber % 1 === 0 ? baseAsNumber.toLocaleString() : baseAsNumber.toFixed(2);
  return exponent ? `${prettyBase}e${exponent}` : prettyBase;
}

function getHumanFriendlyDuration({ seconds }: { seconds: number }) {
  if (!Number.isFinite(seconds) || seconds > 1e30) {
    return 'Centuries+ (> 10^22 years)';
  }

  if (seconds <= 0.001) {
    return 'Instantly';
  }

  if (seconds <= 1) {
    return 'Less than a second';
  }

  const timeUnits = [
    { unit: 'millenium', secondsInUnit: 31536000000, format: prettifyExponentialNotation, plural: 'millennia' },
    { unit: 'century', secondsInUnit: 3153600000, plural: 'centuries' },
    { unit: 'decade', secondsInUnit: 315360000, plural: 'decades' },
    { unit: 'year', secondsInUnit: 31536000, plural: 'years' },
    { unit: 'month', secondsInUnit: 2592000, plural: 'months' },
    { unit: 'week', secondsInUnit: 604800, plural: 'weeks' },
    { unit: 'day', secondsInUnit: 86400, plural: 'days' },
    { unit: 'hour', secondsInUnit: 3600, plural: 'hours' },
    { unit: 'minute', secondsInUnit: 60, plural: 'minutes' },
    { unit: 'second', secondsInUnit: 1, plural: 'seconds' },
  ];

  let remaining = seconds;

  return _.chain(timeUnits)
    .map(({ unit, secondsInUnit, plural, format = _.identity }) => {
      const quantity = Math.floor(remaining / secondsInUnit);
      remaining %= secondsInUnit;

      if (quantity <= 0) {
        return undefined;
      }

      const formattedQuantity = format(quantity);
      return `${formattedQuantity} ${quantity > 1 ? plural : unit}`;
    })
    .compact()
    .take(2)
    .join(', ')
    .value();
}

function normalizeLeet(str: string): string {
  return str
    .toLowerCase()
    .replace(/@/g, 'a')
    .replace(/0/g, 'o')
    .replace(/[!1]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/\$/g, 's')
    .replace(/7/g, 't');
}

function computeEffectiveLength(codePoints: string[]): number {
  const len = codePoints.length;
  if (len === 0) {
    return 0;
  }

  const weights = Array.from({ length: len }, () => 1);
  const lowerPoints = codePoints.map(ch => ch.toLowerCase());

  // 1. Penalize adjacent repeated characters ("aaaa...")
  let repeatRun = 1;
  for (let i = 1; i < len; i++) {
    if (lowerPoints[i] === lowerPoints[i - 1]) {
      repeatRun++;
      weights[i] = Math.min(weights[i], repeatRun >= 3 ? 0.05 : 0.2);
    }
    else {
      repeatRun = 1;
    }
  }

  // 2. Penalize ascending/descending sequential runs ("123456", "abcdef", "654321")
  for (let i = 2; i < len; i++) {
    const c0 = lowerPoints[i - 2].codePointAt(0) ?? 0;
    const c1 = lowerPoints[i - 1].codePointAt(0) ?? 0;
    const c2 = lowerPoints[i].codePointAt(0) ?? 0;
    const diff1 = c1 - c0;
    const diff2 = c2 - c1;
    if (Math.abs(diff1) === 1 && diff1 === diff2 && /[a-z0-9]/.test(lowerPoints[i])) {
      weights[i - 1] = Math.min(weights[i - 1], 0.35);
      weights[i] = Math.min(weights[i], 0.2);
    }
  }

  // 3. Penalize keyboard walks of length >= 4 ("qwerty", "asdf", "!@#$")
  const joinedLower = lowerPoints.join('');
  if (joinedLower.length === len) {
    for (const row of KEYBOARD_ROWS) {
      const reversedRow = row.split('').reverse().join('');
      for (const candidate of [row, reversedRow]) {
        for (let span = 4; span <= candidate.length; span++) {
          for (let start = 0; start <= candidate.length - span; start++) {
            const sub = candidate.slice(start, start + span);
            let idx = joinedLower.indexOf(sub);
            while (idx !== -1) {
              for (let k = idx + 1; k < idx + span; k++) {
                weights[k] = Math.min(weights[k], 0.2);
              }
              idx = joinedLower.indexOf(sub, idx + 1);
            }
          }
        }
      }
    }

    // 4. Penalize common dictionary stems (including basic leetspeak)
    const leetNormalized = normalizeLeet(joinedLower);
    for (const stem of COMMON_DICTIONARY_STEMS) {
      for (const target of [joinedLower, leetNormalized]) {
        let idx = target.indexOf(stem);
        while (idx !== -1) {
          for (let k = idx + 1; k < Math.min(len, idx + stem.length); k++) {
            weights[k] = Math.min(weights[k], 0.2);
          }
          idx = target.indexOf(stem, idx + 1);
        }
      }
    }
  }

  return weights.reduce((sum, w) => sum + w, 0);
}

function getPasswordCrackTimeEstimation({ password, guessesPerSecond = 1e9 }: { password: string; guessesPerSecond?: number }) {
  const codePoints = Array.from(password);
  const passwordLength = codePoints.length;
  const charsetLength = getCharsetLength({ password });

  const effectiveLength = computeEffectiveLength(codePoints);
  const entropy = passwordLength === 0 || charsetLength <= 1
    ? 0
    : Math.log2(charsetLength) * effectiveLength;

  // Average brute-force guesses across keyspace is half the keyspace: 2^(entropy - 1)
  const averageGuesses = entropy <= 0 ? 0 : 2 ** Math.max(0, entropy - 1);
  const secondsToCrack = averageGuesses / guessesPerSecond;

  const crackDurationFormatted = getHumanFriendlyDuration({ seconds: secondsToCrack });

  const score = Math.min(entropy / 128, 1);

  return {
    entropy,
    charsetLength,
    passwordLength,
    crackDurationFormatted,
    secondsToCrack,
    score,
  };
}

function getCharsetLength({ password }: { password: string }) {
  if (!password) {
    return 0;
  }

  const hasAsciiLowercase = /[a-z]/.test(password);
  const hasAsciiUppercase = /[A-Z]/.test(password);
  const hasAsciiDigits = /[0-9]/.test(password);
  const hasAsciiSpecial = /[\x20-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(password);

  let hasUnicodeCjk = false;
  let hasUnicodeOtherLetters = false;
  let hasUnicodeDigits = false;
  let hasUnicodeSymbols = false;

  for (const ch of Array.from(password)) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp <= 0x7F) {
      continue;
    }
    if (/[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ch)) {
      hasUnicodeCjk = true;
    }
    else if (/\p{L}/u.test(ch)) {
      hasUnicodeOtherLetters = true;
    }
    else if (/\p{Nd}/u.test(ch)) {
      hasUnicodeDigits = true;
    }
    else {
      hasUnicodeSymbols = true;
    }
  }

  let charsetLength = 0;

  if (hasAsciiLowercase) {
    charsetLength += 26;
  }
  if (hasAsciiUppercase) {
    charsetLength += 26;
  }
  if (hasAsciiDigits) {
    charsetLength += 10;
  }
  if (hasAsciiSpecial) {
    charsetLength += 32;
  }
  if (hasUnicodeOtherLetters) {
    charsetLength += 64;
  }
  if (hasUnicodeCjk) {
    charsetLength += 500;
  }
  if (hasUnicodeDigits) {
    charsetLength += 10;
  }
  if (hasUnicodeSymbols) {
    charsetLength += 100;
  }

  return charsetLength;
}
