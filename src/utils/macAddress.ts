import type { Ref } from 'vue';
import { useValidation } from '@/composable/validation';

export function isValidFullMacAddress(raw: string): boolean {
  const v = raw.trim();
  return (
    /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{2}-){5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4}$/.test(v)
    || /^[0-9A-Fa-f]{12}$/.test(v)
  );
}

export function isValidPartialMacPrefix(raw: string): boolean {
  const v = raw.trim();
  if (v === '') {
    return true;
  }
  return (
    /^([0-9A-Fa-f]{2}:){0,5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{2}-){0,5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{2}\.){0,5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{2}\s){0,5}[0-9A-Fa-f]{2}$/.test(v)
    || /^([0-9A-Fa-f]{4}\.){0,2}[0-9A-Fa-f]{2,4}$/.test(v)
    || (/^[0-9A-Fa-f]{2,12}$/.test(v) && v.length % 2 === 0)
  );
}

const macAddressValidationRules = [
  {
    message: 'Invalid MAC address',
    validator: (value: string) => isValidFullMacAddress(value),
  },
];

function macAddressValidation(value: Ref<string>) {
  return useValidation({
    source: value,
    rules: macAddressValidationRules,
  });
}

const partialMacAddressValidationRules = [
  {
    message: 'Invalid partial MAC address',
    validator: (value: string) => isValidPartialMacPrefix(value),
  },
];

function usePartialMacAddressValidation(value: Ref<string>) {
  return useValidation({
    source: value,
    rules: partialMacAddressValidationRules,
  });
}

export { macAddressValidation, macAddressValidationRules, usePartialMacAddressValidation, partialMacAddressValidationRules };
