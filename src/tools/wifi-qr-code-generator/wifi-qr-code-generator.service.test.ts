import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { type EAPMethod, type EAPPhase2Method, getQrCodeText, useWifiQRCode } from './useQRCode';

describe('wifi-qr-code-generator', () => {
  it('formats nopass networks with hidden SSID support and exact ;; terminator', () => {
    expect(getQrCodeText({ ssid: 'OpenCafe', encryption: 'nopass', isHiddenSSID: false }))
      .toBe('WIFI:S:OpenCafe;;');

    expect(getQrCodeText({ ssid: 'HiddenOpen', encryption: 'nopass', isHiddenSSID: true }))
      .toBe('WIFI:S:HiddenOpen;H:true;;');
  });

  it('formats WPA/WEP networks with escaped characters and exact ;; terminator', () => {
    expect(getQrCodeText({
      ssid: 'Home;Net:1',
      password: 'p"a\\s,s',
      encryption: 'WPA',
      isHiddenSSID: false,
    })).toBe('WIFI:S:Home\\;Net\\:1;T:WPA;P:p\\"a\\\\s\\,s;;');

    expect(getQrCodeText({
      ssid: 'SecretHome',
      password: 'secret',
      encryption: 'WPA',
      isHiddenSSID: true,
    })).toBe('WIFI:S:SecretHome;T:WPA;P:secret;H:true;;');
  });

  it('omits PH2 when None/undefined and emits both I: and A:anon; when both identity and anonymous are set', () => {
    expect(getQrCodeText({
      ssid: 'CorpWiFi',
      password: 'corp-password',
      encryption: 'WPA2-EAP',
      eapMethod: 'TTLS',
      eapIdentity: 'alice@corp.local',
      eapAnonymous: true,
      eapPhase2Method: undefined,
      isHiddenSSID: false,
    })).toBe('WIFI:S:CorpWiFi;T:WPA2-EAP;P:corp-password;E:TTLS;I:alice@corp.local;A:anon;;');

    expect(getQrCodeText({
      ssid: 'CorpPEAP',
      password: 'corp-password',
      encryption: 'WPA2-EAP',
      eapMethod: 'PEAP',
      eapIdentity: 'bob',
      eapAnonymous: false,
      eapPhase2Method: 'MSCHAPV2',
      isHiddenSSID: true,
    })).toBe('WIFI:S:CorpPEAP;T:WPA2-EAP;P:corp-password;E:PEAP;PH2:MSCHAPV2;I:bob;H:true;;');
  });

  it('allows empty password on WPA2-EAP when eapMethod is TLS', () => {
    expect(getQrCodeText({
      ssid: 'CertNet',
      password: '',
      encryption: 'WPA2-EAP',
      eapMethod: 'TLS',
      eapIdentity: 'cert-user',
      eapPhase2Method: 'None',
      isHiddenSSID: false,
    })).toBe('WIFI:S:CertNet;T:WPA2-EAP;E:TLS;I:cert-user;;');

    expect(getQrCodeText({
      ssid: 'NonTlsNet',
      password: '',
      encryption: 'WPA2-EAP',
      eapMethod: 'PEAP',
      eapIdentity: 'user',
      eapPhase2Method: 'MSCHAPV2',
    })).toBeNull();
  });

  it('clears qrcode ref immediately when inputs become incomplete', async () => {
    const ssid = ref('Office');
    const password = ref('supersecret');
    const eapMethod = ref<EAPMethod>();
    const isHiddenSSID = ref(false);
    const eapAnonymous = ref(false);
    const eapIdentity = ref('');
    const eapPhase2Method = ref<EAPPhase2Method>('None');

    const { qrcode } = useWifiQRCode({
      ssid,
      password,
      eapMethod,
      isHiddenSSID,
      eapAnonymous,
      eapIdentity,
      eapPhase2Method,
      color: {
        foreground: ref('#000000ff'),
        background: ref('#ffffffff'),
      },
    });

    await viWaitFor(() => expect(qrcode.value).toMatch(/^data:image\/png;base64,/));

    password.value = '';
    await nextTick();
    expect(qrcode.value).toBe('');
  });
});

async function viWaitFor(assertion: () => void, timeoutMs = 2000) {
  const start = Date.now();
  while (true) {
    try {
      assertion();
      return;
    }
    catch (err) {
      if (Date.now() - start >= timeoutMs) {
        throw err;
      }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }
}
