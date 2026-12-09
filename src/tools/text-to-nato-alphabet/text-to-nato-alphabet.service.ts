import { natoAlphabet, natoDigits } from './text-to-nato-alphabet.constants';

export { textToNatoAlphabet };

function textToNatoAlphabet({ text }: { text: string }) {
  return Array.from(text)
    .map((character) => {
      const lower = character.toLowerCase();
      if (lower >= 'a' && lower <= 'z') {
        const alphabetIndex = lower.charCodeAt(0) - 'a'.charCodeAt(0);
        return natoAlphabet[alphabetIndex] ?? character;
      }

      if (character >= '0' && character <= '9') {
        const digitIndex = character.charCodeAt(0) - '0'.charCodeAt(0);
        return natoDigits[digitIndex] ?? character;
      }

      return character;
    })
    .join(' ');
}
