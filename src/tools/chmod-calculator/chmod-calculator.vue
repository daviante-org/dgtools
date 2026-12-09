<script setup lang="ts">
import { useThemeVars } from 'naive-ui';

import InputCopyable from '../../components/InputCopyable.vue';
import {
  computeChmodOctalRepresentation,
  computeChmodSymbolicRepresentation,
  computePermissionsFromChmodOctal,
  isValidChmodOctal,
} from './chmod-calculator.service';

import type { Group, Permissions, Scope, SpecialPermissions } from './chmod-calculator.types';
import { useValidation } from '@/composable/validation';

const themeVars = useThemeVars();

const scopes: { scope: Scope; title: string }[] = [
  { scope: 'read', title: 'Read (4)' },
  { scope: 'write', title: 'Write (2)' },
  { scope: 'execute', title: 'Execute (1)' },
];
const groups: Group[] = ['owner', 'group', 'public'];

const permissions = ref<Permissions>({
  owner: { read: false, write: false, execute: false },
  group: { read: false, write: false, execute: false },
  public: { read: false, write: false, execute: false },
});

const flags = ref<SpecialPermissions>({
  setuid: false,
  setgid: false,
  sticky: false,
});

const octal = computed(() => computeChmodOctalRepresentation({ permissions: permissions.value, flags: flags.value }));
const symbolic = computed(() => computeChmodSymbolicRepresentation({ permissions: permissions.value, flags: flags.value }));

const octalInput = ref('000');

const octalValidation = useValidation({
  source: octalInput,
  rules: [
    {
      message: 'Invalid octal permission (use 3 or 4 octal digits 0-7, e.g. 755 or 4755)',
      validator: value => isValidChmodOctal(value),
    },
  ],
});

watch(octal, (newOctal) => {
  if (!isValidChmodOctal(octalInput.value) || computeChmodOctalRepresentation(computePermissionsFromChmodOctal(octalInput.value)) !== newOctal) {
    octalInput.value = newOctal;
  }
});

function onOctalInputUpdated(value: string) {
  if (!isValidChmodOctal(value)) {
    return;
  }
  const parsed = computePermissionsFromChmodOctal(value);
  permissions.value = parsed.permissions;
  flags.value = parsed.flags;
}
</script>

<template>
  <c-card>
    <c-input-text
      v-model:value="octalInput"
      label="Octal permissions"
      placeholder="e.g. 755 or 4755"
      label-position="left"
      label-width="140px"
      :validation="octalValidation"
      mb-4
      @update:value="onOctalInputUpdated"
    />

    <div class="table-scroll">
      <n-table :bordered="false" :bottom-bordered="false" single-column class="permission-table">
        <thead>
          <tr>
            <th class="text-center" scope="col" />
            <th class="text-center" scope="col">
              Owner (u)
            </th>
            <th class="text-center" scope="col">
              Group (g)
            </th>
            <th class="text-center" scope="col">
              Public (o)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="{ scope, title } of scopes" :key="scope">
            <td class="line-header">
              {{ title }}
            </td>
            <td v-for="group of groups" :key="group" class="text-center">
              <n-checkbox v-model:checked="permissions[group][scope]" size="large" />
            </td>
          </tr>
          <tr>
            <td class="line-header">
              Special
            </td>
            <td class="text-center">
              <n-checkbox v-model:checked="flags.setuid" size="large">
                Setuid (4)
              </n-checkbox>
            </td>
            <td class="text-center">
              <n-checkbox v-model:checked="flags.setgid" size="large">
                Setgid (2)
              </n-checkbox>
            </td>
            <td class="text-center">
              <n-checkbox v-model:checked="flags.sticky" size="large">
                Sticky (1)
              </n-checkbox>
            </td>
          </tr>
        </tbody>
      </n-table>
    </div>

    <div class="octal-result">
      {{ octal }}
    </div>
    <div class="octal-result">
      {{ symbolic }}
    </div>

    <InputCopyable :value="`chmod ${octal} path`" readonly />
  </c-card>
</template>

<style lang="less" scoped>
.octal-result {
  text-align: center;
  font-size: 50px;
  font-family: monospace;
  color: v-bind('themeVars.primaryColor');
  margin: 20px 0;
}
.table-scroll {
  width: 100%;
  overflow-x: auto;
}
.permission-table {
  width: 100%;
  td,
  th {
    padding: 12px 14px;
    white-space: nowrap;

    @media screen and (max-width: 600px) {
      padding: 8px 6px;
    }
  }
}
.line-header {
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
}
.text-center {
  text-align: center;
}
</style>
