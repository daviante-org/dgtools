<script setup lang="ts">
import jwtDecode from 'jwt-decode';
import { useTimestamp } from '@vueuse/core';
import { decodeJwt } from './jwt-parser.service';
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';

const rawJwt = ref('');

const now = useTimestamp({ interval: 5000 });
const { copy } = useCopy();

const emptyDecoded = {
  header: [],
  payload: [],
  meta: {
    alg: '',
    isAlgNone: false,
    hasEmptySignature: false,
    isExpired: false,
    isNotYetValid: false,
    expFormatted: undefined,
    nbfFormatted: undefined,
  },
};

const decodedJWT = computed(() =>
  withDefaultOnError(
    () => decodeJwt({ jwt: rawJwt.value, nowSeconds: Math.floor(now.value / 1000) }),
    emptyDecoded,
  ),
);

const headerJson = computed(() =>
  withDefaultOnError(
    () => JSON.stringify(jwtDecode(rawJwt.value.trim(), { header: true }), null, 2),
    '',
  ),
);

const payloadJson = computed(() =>
  withDefaultOnError(
    () => JSON.stringify(jwtDecode(rawJwt.value.trim()), null, 2),
    '',
  ),
);

const sections = computed(() => [
  { key: 'header' as const, title: 'Header', json: headerJson.value, copyMessage: 'Header JSON copied to clipboard' },
  { key: 'payload' as const, title: 'Payload', json: payloadJson.value, copyMessage: 'Payload JSON copied to clipboard' },
]);

const validation = useValidation({
  source: rawJwt,
  rules: [
    {
      validator: value => value.trim().length === 0 || isNotThrowing(() => decodeJwt({ jwt: value })),
      message: 'Invalid JWT (expected Base64url header.payload.signature with JSON object claims)',
    },
  ],
});
</script>

<template>
  <div class="jwt-parser">
    <c-card>
      <c-alert type="warning" mb-4 title="Signature not cryptographically verified">
        This parser decodes Base64url JWT claims only and does <strong>not</strong> verify the cryptographic signature. Never trust decoded claims without verifying the signature against the issuer's key.
      </c-alert>

      <c-input-text
        v-model:value="rawJwt"
        label="JWT to decode"
        :validation="validation"
        placeholder="Paste a JWT token..."
        rows="3"
        multiline
        raw-text
        monospace
      />

      <template v-if="validation.isValid">
        <c-alert
          v-if="decodedJWT.meta.isAlgNone || decodedJWT.meta.hasEmptySignature"
          type="error"
          mt-4
          title="Unsecured JWT detected (alg: none / empty signature)"
        >
          This token specifies <code>alg: "{{ decodedJWT.meta.alg || 'none' }}"</code> or has an empty signature segment, meaning no cryptographic signature or MAC protects its claims.
        </c-alert>

        <div v-if="decodedJWT.meta.isExpired || decodedJWT.meta.isNotYetValid" mt-4 flex flex-wrap gap-2>
          <n-tag v-if="decodedJWT.meta.isExpired" type="error" round>
            Expired (exp: {{ decodedJWT.meta.expFormatted }})
          </n-tag>
          <n-tag v-if="decodedJWT.meta.isNotYetValid" type="warning" round>
            Not Yet Valid (nbf: {{ decodedJWT.meta.nbfFormatted }})
          </n-tag>
        </div>
      </template>
    </c-card>

    <div v-if="validation.isValid" class="jwt-sections">
      <c-card v-for="section of sections" :key="section.key">
        <div class="section-header">
          <h2 class="section-title">
            {{ section.title }}
          </h2>
          <c-button
            size="small"
            :disabled="!section.json"
            @click="copy(section.json, { notificationMessage: section.copyMessage })"
          >
            <icon-mdi-content-copy text-14px />
            Copy JSON
          </c-button>
        </div>

        <div class="claims-table-wrap">
          <table class="claims-table">
            <tbody>
              <tr
                v-for="{ claim, claimDescription, friendlyValue, value } in decodedJWT[section.key]"
                :key="claim + value"
              >
                <th scope="row" class="claim-key">
                  <span class="claim-name">{{ claim }}</span>
                  <span v-if="claimDescription" class="claim-desc">{{ claimDescription }}</span>
                </th>
                <td class="claim-value">
                  <span class="claim-raw">{{ value }}</span>
                  <span v-if="friendlyValue" class="claim-friendly">({{ friendlyValue }})</span>
                  <n-tag v-if="claim === 'exp' && decodedJWT.meta.isExpired" type="error" size="small" round ml-2>
                    Expired
                  </n-tag>
                  <n-tag v-if="claim === 'nbf' && decodedJWT.meta.isNotYetValid" type="warning" size="small" round ml-2>
                    Not Yet Valid
                  </n-tag>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </c-card>
    </div>
  </div>
</template>

<style lang="less" scoped>
.jwt-parser {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.jwt-sections {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--et-text-1);
}

.claims-table-wrap {
  width: 100%;
  overflow-x: auto;
}

.claims-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13.5px;

  tr {
    border-top: 1px solid var(--et-border-subtle);

    &:first-child {
      border-top: none;
    }
  }

  .claim-key,
  .claim-value {
    padding: 10px 0;
    vertical-align: top;
    text-align: left;
  }

  .claim-key {
    width: 38%;
    min-width: 150px;
    padding-right: 16px;
    font-weight: 500;
  }

  .claim-name {
    font-family: var(--font-mono);
    font-weight: 600;
    color: var(--et-text-1);
  }

  .claim-desc {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    font-weight: 400;
    color: var(--et-text-3);
  }

  .claim-value {
    color: var(--et-text-2);
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  .claim-raw {
    font-family: var(--font-mono);
    white-space: pre-wrap;
  }

  .claim-friendly {
    margin-left: 8px;
    font-size: 12.5px;
    color: var(--et-text-3);
  }
}
</style>
