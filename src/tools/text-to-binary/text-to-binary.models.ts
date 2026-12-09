export { convertTextToAsciiBinary, convertAsciiBinaryToText };

function convertTextToAsciiBinary(text: string, { separator = ' ' }: { separator?: string } = {}): string {
  if (text === '') {
    return '';
  }

  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes, byte => byte.toString(2).padStart(8, '0')).join(separator);
}

function convertAsciiBinaryToText(binary: string): string {
  if (!/^[01\s]*$/.test(binary)) {
    throw new Error('Invalid binary string');
  }

  const cleanBinary = binary.replace(/\s+/g, '');
  if (cleanBinary.length === 0) {
    return '';
  }

  if (cleanBinary.length % 8 !== 0) {
    throw new Error('Invalid binary string');
  }

  const bytes = new Uint8Array(cleanBinary.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(cleanBinary.slice(i * 8, i * 8 + 8), 2);
  }

  return new TextDecoder('utf-8').decode(bytes);
}
