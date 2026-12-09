declare module '*.vue' {
  import type {  ComponentOptions } from 'vue';
  const Component: ComponentOptions;
  export default Component;
}

declare module '*.md' {
  import type {  ComponentOptions } from 'vue';
  const Component: ComponentOptions;
  export default Component;
}

declare module 'emojilib' {
  const lib: Record<string, string[]>;
  export default lib;
}

declare module 'unicode-emoji-json' {
  const emoji: Record<string, {
    name: string
    slug: string
    group: string
    emoji_version: string
    unicode_version: string
    skin_tone_support: boolean
    skin_tone_support_unicode_version: string
  }>;

  export default emoji;
}

declare module 'pdf-signature-reader' {
  import type { SignatureInfo } from './tools/pdf-signature-checker/pdf-signature-checker.types';

  export interface VerifyPdfResult {
    verified: boolean
    authenticity?: boolean
    integrity?: boolean
    expired?: boolean
    signatures?: SignatureInfo[]
    message?: string
    error?: unknown
  }

  const verifySignature: (pdf: ArrayBuffer | Buffer | string) => VerifyPdfResult;

  export default verifySignature;
}