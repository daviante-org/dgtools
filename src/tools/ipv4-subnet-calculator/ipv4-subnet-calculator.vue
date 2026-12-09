<script setup lang="ts">
import type { Netmask } from 'netmask';
import { useStorage } from '@vueuse/core';
import { ArrowLeft, ArrowRight } from '@vicons/tabler';
import { canSwitchToBlock, getAdjacentBlock, getIPClass, getNetworkInfo } from './ipv4-subnet-calculator.models';
import { withDefaultOnError } from '@/utils/defaults';
import { isNotThrowing } from '@/utils/boolean';
import SpanCopyable from '@/components/SpanCopyable.vue';

const ip = useStorage('ipv4-subnet-calculator:ip', '192.168.0.1/24');

const networkInfo = computed(() => withDefaultOnError(() => getNetworkInfo(ip.value), undefined));

const ipValidationRules = [
  {
    message: 'We cannot parse this address, check the format',
    validator: (value: string) => isNotThrowing(() => getNetworkInfo(value)),
  },
];

const sections: {
  label: string
  getValue: (blocks: Netmask) => string | undefined
  undefinedFallback?: string
}[] = [
  {
    label: 'Netmask',
    getValue: block => block.toString(),
  },
  {
    label: 'Network address',
    getValue: ({ base }) => base,
  },
  {
    label: 'Network mask',
    getValue: ({ mask }) => mask,
  },
  {
    label: 'Network mask in binary',
    getValue: ({ bitmask }) => {
      const clampedBitmask = Math.min(32, Math.max(0, Math.trunc(bitmask)));
      return ('1'.repeat(clampedBitmask) + '0'.repeat(32 - clampedBitmask)).match(/.{8}/g)?.join('.') ?? '';
    },
  },
  {
    label: 'CIDR notation',
    getValue: ({ bitmask }) => `/${bitmask}`,
  },
  {
    label: 'Wildcard mask',
    getValue: ({ hostmask }) => hostmask,
  },
  {
    label: 'Network size',
    getValue: ({ size }) => String(size),
  },
  {
    label: 'Usable hosts',
    getValue: ({ bitmask, size }) => String(bitmask === 32 ? 1 : bitmask === 31 ? 2 : Math.max(0, size - 2)),
  },
  {
    label: 'First address',
    getValue: ({ first }) => first,
  },
  {
    label: 'Last address',
    getValue: ({ last }) => last,
  },
  {
    label: 'Broadcast address',
    getValue: ({ broadcast }) => broadcast,
    undefinedFallback: 'No broadcast address with this mask',
  },
  {
    label: 'IP class',
    getValue: ({ base: ip }) => getIPClass({ ip }),
    undefinedFallback: 'Unknown class type',
  },
];

function switchToBlock({ count = 1 }: { count?: number }) {
  if (!networkInfo.value) {
    return;
  }
  const next = getAdjacentBlock(networkInfo.value, count);

  if (next) {
    ip.value = next;
  }
}
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="ip"
      label="An IPv4 address with or without mask"
      placeholder="The ipv4 address..."
      :validation-rules="ipValidationRules"
      mb-4
    />

    <div v-if="networkInfo">
      <div class="w-full overflow-x-auto">
        <n-table>
          <tbody>
            <tr v-for="{ getValue, label, undefinedFallback } in sections" :key="label">
              <td font-bold>
                {{ label }}
              </td>
              <td>
                <SpanCopyable v-if="getValue(networkInfo)" :value="getValue(networkInfo)" />
                <span v-else op-70>
                  {{ undefinedFallback }}
                </span>
              </td>
            </tr>
          </tbody>
        </n-table>
      </div>

      <div mt-3 flex items-center justify-between>
        <c-button :disabled="!canSwitchToBlock(networkInfo, -1)" @click="switchToBlock({ count: -1 })">
          <n-icon :component="ArrowLeft" />
          Previous block
        </c-button>
        <c-button :disabled="!canSwitchToBlock(networkInfo, 1)" @click="switchToBlock({ count: 1 })">
          Next block
          <n-icon :component="ArrowRight" />
        </c-button>
      </div>
    </div>
  </c-card>
</template>
