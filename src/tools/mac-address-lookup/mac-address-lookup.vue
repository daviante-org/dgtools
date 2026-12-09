<script setup lang="ts">
import db from 'oui-data';
import { useCopy } from '@/composable/copy';

const MAC_OR_OUI_REGEX = /^([0-9A-Fa-f]{2}[:-]){2,5}[0-9A-Fa-f]{2}$|^([0-9A-Fa-f]{4}\.){1,2}[0-9A-Fa-f]{4}$|^[0-9A-Fa-f]{6,12}$/;

const isValidMacOrOui = (address: string) => MAC_OR_OUI_REGEX.test(address.trim());
const getVendorValue = (address: string) => address.trim().replace(/[.:-]/g, '').toUpperCase().substring(0, 6);

const macAddress = ref('20:37:06:12:34:56');

const macValidationRules = [
  {
    message: 'Invalid MAC address or OUI',
    validator: (value: string) => value.trim() === '' || isValidMacOrOui(value),
  },
];

const details = computed<string | undefined>(() => {
  if (!isValidMacOrOui(macAddress.value)) {
    return undefined;
  }

  const oui = getVendorValue(macAddress.value);
  const vendorDb = db as Record<string, string>;
  return Object.prototype.hasOwnProperty.call(vendorDb, oui) ? vendorDb[oui] : undefined;
});

const { copy } = useCopy({ source: () => details.value ?? '', text: 'Vendor info copied to the clipboard' });
</script>

<template>
  <div>
    <c-input-text
      v-model:value="macAddress"
      label="MAC address:"
      size="large"
      placeholder="Type a MAC address"
      clearable
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      :validation-rules="macValidationRules"
      mb-5
    />

    <div mb-5px>
      Vendor info:
    </div>
    <c-card mb-5>
      <div v-if="details">
        <div v-for="(detail, index) of details.split('\n')" :key="index">
          {{ detail }}
        </div>
      </div>

      <div v-else italic op-60>
        Unknown vendor for this address
      </div>
    </c-card>

    <div flex justify-center>
      <c-button type="primary" :disabled="!details" @click="copy()">
        <icon-mdi-content-copy text-15px />
        Copy vendor info
      </c-button>
    </div>
  </div>
</template>
