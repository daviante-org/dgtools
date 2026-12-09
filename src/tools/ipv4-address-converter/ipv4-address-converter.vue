<script setup lang="ts">
import { convertBase } from '../integer-base-converter/integer-base-converter.model';
import { ipv4ToInt, ipv4ToIpv6, isValidIpv4 } from './ipv4-address-converter.service';
import { useValidation } from '@/composable/validation';

const rawIpAddress = useStorage('ipv4-converter:ip', '192.168.1.1');

const convertedSections = computed(() => {
  const ipInDecimal = ipv4ToInt({ ip: rawIpAddress.value });

  return [
    {
      label: 'Decimal',
      value: String(ipInDecimal),
    },
    {
      label: 'Hexadecimal',
      value: convertBase({ fromBase: 10, toBase: 16, value: String(ipInDecimal) }).toUpperCase().padStart(8, '0'),
    },
    {
      label: 'Binary',
      value: convertBase({ fromBase: 10, toBase: 2, value: String(ipInDecimal) }).padStart(32, '0'),
    },
    {
      label: 'IPv6',
      value: ipv4ToIpv6({ ip: rawIpAddress.value }),
    },
    {
      label: 'IPv6 (short)',
      value: ipv4ToIpv6({ ip: rawIpAddress.value, prefix: '::ffff:' }),
    },
  ];
});

const ipValidation = useValidation({
  source: rawIpAddress,
  rules: [{ message: 'Invalid ipv4 address', validator: ip => isValidIpv4({ ip }) }],
});
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="rawIpAddress"
      label="The IPv4 address"
      placeholder="The ipv4 address..."
      :validation="ipValidation"
    />

    <n-divider />

    <input-copyable
      v-for="{ label, value } of convertedSections"
      :key="label"
      :label="label"
      label-position="left"
      label-width="100px"
      label-align="right"
      mb-2
      :value="ipValidation.attrs.validationStatus === 'error' ? '' : value"
      placeholder="Set a correct ipv4 address"
    />
  </c-card>
</template>
