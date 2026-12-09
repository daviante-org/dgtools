import { pki } from 'node-forge';
import workerScript from 'node-forge/dist/prime.worker.min?url';

export { generateKeyPair, isValidRsaModulusBits };

function isValidRsaModulusBits(bits: number | null | undefined): bits is number {
  return typeof bits === 'number' && Number.isInteger(bits) && bits >= 1024 && bits <= 8192 && bits % 8 === 0;
}

function arrayBufferToPem(buffer: ArrayBuffer, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = globalThis.btoa(binary);
  const lines = base64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}

function generateRawPairsWithForge({ bits = 2048 }) {
  return new Promise<pki.rsa.KeyPair>((resolve, reject) =>
    pki.rsa.generateKeyPair({ bits, workerScript }, (err, keyPair) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(keyPair);
    }),
  );
}

async function generateKeyPair(config: { bits?: number } = {}) {
  const bits = config.bits ?? 2048;
  if (!isValidRsaModulusBits(bits)) {
    throw new Error('Bits must be an integer between 1024 and 8192 and a multiple of 8');
  }

  const subtle = globalThis.crypto?.subtle;
  if (subtle?.generateKey && subtle?.exportKey) {
    try {
      const keyPair = await subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: bits,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256',
        },
        true,
        ['sign', 'verify'],
      );

      const [spkiBuffer, pkcs8Buffer] = await Promise.all([
        subtle.exportKey('spki', keyPair.publicKey),
        subtle.exportKey('pkcs8', keyPair.privateKey),
      ]);

      return {
        publicKeyPem: arrayBufferToPem(spkiBuffer, 'PUBLIC KEY'),
        privateKeyPem: arrayBufferToPem(pkcs8Buffer, 'PRIVATE KEY'),
      };
    }
    catch (_) {
      // Fall back to node-forge worker if WebCrypto rejects a non-standard modulus size
    }
  }

  const { privateKey, publicKey } = await generateRawPairsWithForge({ bits });

  return {
    publicKeyPem: pki.publicKeyToPem(publicKey),
    privateKeyPem: pki.privateKeyToPem(privateKey),
  };
}
