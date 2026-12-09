import { type MaybeRef, get } from '@vueuse/core';
import QRCode, { type QRCodeToDataURLOptions } from 'qrcode';
import { isRef, ref, watch } from 'vue';

export const wifiEncryptions = ['WEP', 'WPA', 'nopass', 'WPA2-EAP'] as const;
export type WifiEncryption = typeof wifiEncryptions[number];

// @see https://en.wikipedia.org/wiki/Extensible_Authentication_Protocol
// for a list of available EAP methods. There are a lot (40!) of them.
export const EAPMethods = [
  'MD5',
  'POTP',
  'GTC',
  'TLS',
  'IKEv2',
  'SIM',
  'AKA',
  'AKA\'',
  'TTLS',
  'PWD',
  'LEAP',
  'PSK',
  'FAST',
  'TEAP',
  'EKE',
  'NOOB',
  'PEAP',
] as const;
export type EAPMethod = typeof EAPMethods[number];

export const EAPPhase2Methods = [
  'None',
  'MSCHAPV2',
] as const;
export type EAPPhase2Method = typeof EAPPhase2Methods[number];

interface IWifiQRCodeOptions {
  ssid: MaybeRef<string | undefined>
  password: MaybeRef<string | undefined>
  eapMethod: MaybeRef<EAPMethod | undefined>
  isHiddenSSID: MaybeRef<boolean>
  eapAnonymous: MaybeRef<boolean>
  eapIdentity: MaybeRef<string | undefined>
  eapPhase2Method: MaybeRef<EAPPhase2Method | undefined>
  color: { foreground: MaybeRef<string>; background: MaybeRef<string> }
  options?: QRCodeToDataURLOptions
}

export interface GetQrCodeTextOptions {
  ssid?: string
  password?: string
  encryption: WifiEncryption
  eapMethod?: EAPMethod
  isHiddenSSID?: boolean
  eapAnonymous?: boolean
  eapIdentity?: string
  eapPhase2Method?: EAPPhase2Method
}

export function escapeWifiString(str: string) {
  // replaces \, ;, ,, " and : with the same character preceded by a backslash
  return str.replace(/([\\;,:"])/g, '\\$1');
}

export function getQrCodeText(options: GetQrCodeTextOptions): string | null {
  const {
    ssid,
    password,
    encryption,
    eapMethod,
    isHiddenSSID = false,
    eapAnonymous = false,
    eapIdentity,
    eapPhase2Method,
  } = options;

  if (!ssid) {
    return null;
  }

  const hiddenPart = isHiddenSSID ? 'H:true;' : '';

  if (encryption === 'nopass') {
    return `WIFI:S:${escapeWifiString(ssid)};${hiddenPart};`;
  }

  if (encryption !== 'WPA2-EAP' && password) {
    return `WIFI:S:${escapeWifiString(ssid)};T:${encryption};P:${escapeWifiString(password)};${hiddenPart};`;
  }

  if (encryption === 'WPA2-EAP' && eapMethod && (Boolean(password) || eapMethod === 'TLS')) {
    if (!eapIdentity && !eapAnonymous) {
      return null;
    }
    if (eapMethod === 'PEAP' && !eapPhase2Method) {
      return null;
    }

    const passwordPart = password ? `P:${escapeWifiString(password)};` : '';
    const phase2Part = eapPhase2Method && eapPhase2Method !== 'None' ? `PH2:${eapPhase2Method};` : '';
    const identityPart = eapIdentity ? `I:${escapeWifiString(eapIdentity)};` : '';
    const anonPart = eapAnonymous ? 'A:anon;' : '';

    return `WIFI:S:${escapeWifiString(ssid)};T:WPA2-EAP;${passwordPart}E:${eapMethod};${phase2Part}${identityPart}${anonPart}${hiddenPart};`;
  }

  return null;
}

export function useWifiQRCode({
  ssid,
  password,
  eapMethod,
  isHiddenSSID,
  eapAnonymous,
  eapIdentity,
  eapPhase2Method,
  color: { background, foreground },
  options,
}: IWifiQRCodeOptions) {
  const qrcode = ref('');
  const error = ref('');
  const encryption = ref<WifiEncryption>('WPA');

  let generationId = 0;

  watch(
    [ssid, password, encryption, eapMethod, isHiddenSSID, eapAnonymous, eapIdentity, eapPhase2Method, background, foreground].filter(isRef),
    async () => {
      const currentId = ++generationId;
      // @see https://github.com/zxing/zxing/wiki/Barcode-Contents#wi-fi-network-config-android-ios-11
      const text = getQrCodeText({
        ssid: get(ssid),
        password: get(password),
        encryption: get(encryption),
        eapMethod: get(eapMethod),
        isHiddenSSID: get(isHiddenSSID),
        eapAnonymous: get(eapAnonymous),
        eapIdentity: get(eapIdentity),
        eapPhase2Method: get(eapPhase2Method),
      });

      if (!text) {
        qrcode.value = '';
        error.value = '';
        return;
      }

      try {
        const dataUrl = await QRCode.toDataURL(text, {
          color: {
            dark: get(foreground),
            light: get(background),
            ...options?.color,
          },
          errorCorrectionLevel: 'M',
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
          error.value = err instanceof Error ? err.message : 'Failed to generate WiFi QR code.';
        }
      }
    },
    { immediate: true },
  );

  return { qrcode, error, encryption };
}
