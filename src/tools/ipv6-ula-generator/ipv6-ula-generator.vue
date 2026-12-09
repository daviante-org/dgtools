<script setup lang="ts">
import {
  type UlaGenerationMode,
  formatUlaSections,
  generateRandomGlobalIdHex,
  generateRfc4193GlobalIdHex,
} from './ipv6-ula-generator.models';
import InputCopyable from '@/components/InputCopyable.vue';
import { computedRefreshable } from '@/composable/computedRefreshable';
import { isValidFullMacAddress, macAddressValidation } from '@/utils/macAddress';

const macAddress = ref('20:37:06:12:34:56');
const mode = ref<UlaGenerationMode>('rfc4193');

const modeOptions: { label: string; value: UlaGenerationMode }[] = [
  { label: 'RFC 4193 (Timestamp + MAC SHA-1)', value: 'rfc4193' },
  { label: 'CSPRNG (Random 40-bit)', value: 'csprng' },
];

const addressValidation = macAddressValidation(macAddress);

const canShowOutput = computed(() => mode.value === 'csprng' || (addressValidation.isValid && isValidFullMacAddress(macAddress.value)));

const [calculatedSections, refreshUla] = computedRefreshable(() => {
  if (!canShowOutput.value) {
    return [];
  }

  const hex40bit = mode.value === 'csprng'
    ? generateRandomGlobalIdHex()
    : generateRfc4193GlobalIdHex({ macAddress: macAddress.value });

  return formatUlaSections(hex40bit);
});
</script>

<template>
  <c-card>
    <n-alert title="Info" type="info" mb-4>
      Generates an IPv6 Unique Local Address (ULA) 40-bit Global ID per IETF RFC 4193 §3.2.2 (SHA-1 of 64-bit NTP
      timestamp + 64-bit Modified EUI-64 from MAC address) or via 40-bit CSPRNG randomness.
    </n-alert>

    <c-buttons-select
      v-model:value="mode"
      :options="modeOptions"
      label="Method"
      label-width="110px"
      label-align="right"
      mb-4
    />

    <c-input-text
      v-if="mode === 'rfc4193'"
      v-model:value="macAddress"
      placeholder="Type a MAC address"
      clearable
      label="MAC address"
      raw-text
      my-4
      :validation="addressValidation"
    />

    <div v-if="canShowOutput" mt-4>
      <InputCopyable
        v-for="{ label, value } in calculatedSections"
        :key="label"
        :value="value"
        :label="label"
        label-width="220px"
        label-align="right"
        label-position="left"
        readonly
        mb-2
      />

      <div mt-4 flex justify-center>
        <c-button type="primary" data-test-id="refresh" @click="refreshUla()">
          <icon-mdi-refresh text-16px />
          Refresh / Regenerate
        </c-button>
      </div>
    </div>
  </c-card>
</template>
