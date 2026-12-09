import { type MaybeRef, get } from '@vueuse/core';
import QRCode, { type QRCodeErrorCorrectionLevel, type QRCodeToDataURLOptions } from 'qrcode';
import { isRef, ref, watch } from 'vue';

export function useQRCode({
  text,
  color: { background, foreground },
  errorCorrectionLevel,
  options,
}: {
  text: MaybeRef<string>
  color: { foreground: MaybeRef<string>; background: MaybeRef<string> }
  errorCorrectionLevel?: MaybeRef<QRCodeErrorCorrectionLevel>
  options?: QRCodeToDataURLOptions
}) {
  const qrcode = ref('');
  const error = ref('');

  let generationId = 0;

  watch(
    [text, background, foreground, errorCorrectionLevel].filter(isRef),
    async () => {
      const currentId = ++generationId;
      const rawText = get(text) ?? '';

      if (rawText.length === 0) {
        qrcode.value = '';
        error.value = '';
        return;
      }

      try {
        const dataUrl = await QRCode.toDataURL(rawText, {
          color: {
            dark: get(foreground),
            light: get(background),
            ...options?.color,
          },
          errorCorrectionLevel: get(errorCorrectionLevel) ?? 'M',
          ...options,
        });

        if (currentId === generationId) {
          qrcode.value = dataUrl;
          error.value = '';
        }
      }
      catch (err) {
        if (currentId === generationId) {
          qrcode.value = '';
          error.value = err instanceof Error ? err.message : 'Failed to generate QR code.';
        }
      }
    },
    { immediate: true },
  );

  return { qrcode, error };
}
