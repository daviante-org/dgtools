<script setup lang="ts">
import type { SignatureInfo } from '../pdf-signature-checker.types';

const props = defineProps<{ signature: SignatureInfo }>();
const { signature } = toRefs(props);

const tableHeaders = {
  validityPeriod: 'Validity period',
  issuedBy: 'Issued by',
  issuedTo: 'Issued to',
  pemCertificate: 'PEM certificate',
};

function formatCertDate(raw: string | undefined) {
  if (!raw) {
    return 'N/A';
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? raw : parsed.toLocaleString();
}

const certs = computed(() =>
  (signature.value.meta?.certs ?? []).map((certificate, index) => ({
    ...certificate,
    validityPeriod: {
      notBefore: formatCertDate(certificate.validityPeriod?.notBefore),
      notAfter: formatCertDate(certificate.validityPeriod?.notAfter),
    },
    certificateName: `Certificate ${index + 1}`,
  })),
);

const signatureMetaItems = computed(() => {
  const meta = signature.value.meta?.signatureMeta;
  if (!meta) {
    return [];
  }
  return [
    meta.name ? { label: 'Signer name', value: meta.name } : null,
    meta.reason ? { label: 'Reason', value: meta.reason } : null,
    meta.location ? { label: 'Location', value: meta.location } : null,
    meta.contactInfo ? { label: 'Contact info', value: meta.contactInfo } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);
});
</script>

<template>
  <div flex flex-col gap-3>
    <c-card>
      <div flex flex-wrap gap-3>
        <n-tag :type="signature.verified ? 'success' : 'error'" round>
          Overall: {{ signature.verified ? 'Verified' : 'Unverified' }}
        </n-tag>
        <n-tag :type="signature.integrity ? 'success' : 'error'" round>
          Integrity (Document unmodified since signing): {{ signature.integrity ? 'Intact' : 'Failed / Modified' }}
        </n-tag>
        <n-tag :type="signature.authenticity ? 'success' : 'warning'" round>
          Authenticity (Trusted CA chain): {{ signature.authenticity ? 'Trusted' : 'Untrusted / Self-signed' }}
        </n-tag>
        <n-tag :type="signature.expired ? 'error' : 'success'" round>
          Expiration: {{ signature.expired ? 'Expired' : 'Within validity period' }}
        </n-tag>
      </div>

      <div v-if="signatureMetaItems.length" mt-3>
        <c-key-value-list :items="signatureMetaItems" />
      </div>
    </c-card>

    <c-table v-if="certs.length" :data="certs" :headers="tableHeaders">
      <template #validityPeriod="{ value }">
        <c-key-value-list
          :items="[{
            label: 'Not before',
            value: value.notBefore,
          }, {
            label: 'Not after',
            value: value.notAfter,
          }]"
        />
      </template>

      <template #issuedBy="{ value }">
        <c-key-value-list
          :items="[{
            label: 'Common name',
            value: value?.commonName,
          }, {
            label: 'Organization name',
            value: value?.organizationName,
          }, {
            label: 'Country name',
            value: value?.countryName,
          }, {
            label: 'Locality name',
            value: value?.localityName,
          }, {
            label: 'Organizational unit name',
            value: value?.organizationalUnitName,
          }, {
            label: 'State or province name',
            value: value?.stateOrProvinceName,
          }]"
        />
      </template>

      <template #issuedTo="{ value }">
        <c-key-value-list
          :items="[{
            label: 'Common name',
            value: value?.commonName,
          }, {
            label: 'Organization name',
            value: value?.organizationName,
          }, {
            label: 'Country name',
            value: value?.countryName,
          }, {
            label: 'Locality name',
            value: value?.localityName,
          }, {
            label: 'Organizational unit name',
            value: value?.organizationalUnitName,
          }, {
            label: 'State or province name',
            value: value?.stateOrProvinceName,
          }]"
        />
      </template>

      <template #pemCertificate="{ value }">
        <c-modal-value :value="value" label="View PEM cert">
          <template #value>
            <div break-all text-xs>
              {{ value }}
            </div>
          </template>
        </c-modal-value>
      </template>
    </c-table>
  </div>
</template>
