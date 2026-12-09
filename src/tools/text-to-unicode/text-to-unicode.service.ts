function convertTextToUnicode(text: string): string {
  const parts: string[] = [];
  for (const ch of text) {
    parts.push(`&#${ch.codePointAt(0)};`);
  }
  return parts.join('');
}

function convertUnicodeToText(unicodeStr: string): string {
  return unicodeStr.replace(/&#(\d+);|&#[xX]([0-9a-fA-F]+);/g, (_match, dec, hex) => {
    const codePoint = dec !== undefined ? Number.parseInt(dec, 10) : Number.parseInt(hex, 16);
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10FFFF || (codePoint >= 0xD800 && codePoint <= 0xDFFF)) {
      return '\uFFFD';
    }
    return String.fromCodePoint(codePoint);
  });
}

export { convertTextToUnicode, convertUnicodeToText };
