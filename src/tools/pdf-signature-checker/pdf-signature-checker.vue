<script setup lang="ts">
import verifyPDF from 'pdf-signature-reader';
import type { SignatureInfo } from './pdf-signature-checker.types';
import { formatBytes } from '@/utils/convert';

const MAX_PDF_BYTES = 50 * 1024 * 1024;

interface OverallSummary {
  verified: boolean
  authenticity?: boolean
  integrity?: boolean
  expired?: boolean
  message?: string
}

const signatures = ref<SignatureInfo[]>([]);
const overallSummary = ref<OverallSummary | null>(null);
const errorMessage = ref('');
const status = ref<'idle' | 'parsed' | 'error' | 'loading'>('idle');
const file = ref<File | null>(null);

function detectUnsupportedPdfSignatureFormat(buffer: ArrayBuffer): string | null {
  // Scan Latin-1 text markers in the PDF without allocating huge strings if large
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('latin1');
  const text = decoder.decode(bytes);

  if (!text.includes('/ByteRange')) {
    return null;
  }

  if (text.includes('/ETSI.CAdES.detached')) {
    return 'A PAdES signature (/SubFilter /ETSI.CAdES.detached) was detected in this PDF, which is not supported by the built-in PKCS#7 signature parser.';
  }
  if (text.includes('/ETSI.RFC3161')) {
    return 'A document timestamp signature (/SubFilter /ETSI.RFC3161) was detected in this PDF, which is not supported by the built-in PKCS#7 signature parser.';
  }
  if (text.includes('/adbe.x509.rsa_sha1')) {
    return 'An X.509 RSA-SHA1 signature (/SubFilter /adbe.x509.rsa_sha1) was detected in this PDF, which is not supported by the built-in PKCS#7 signature parser.';
  }

  return null;
}

async function onVerifyClicked(uploadedFile: File) {
  file.value = uploadedFile;
  signatures.value = [];
  overallSummary.value = null;
  errorMessage.value = '';

  if (uploadedFile.size > MAX_PDF_BYTES) {
    status.value = 'error';
    errorMessage.value = 'PDF file exceeds the 50 MB maximum size limit.';
    return;
  }

  status.value = 'loading';
  let fileBuffer: ArrayBuffer | null = null;

  try {
    fileBuffer = await uploadedFile.arrayBuffer();
    const result = verifyPDF(fileBuffer);
    const parsedSignatures = Array.isArray(result?.signatures) ? (result.signatures as SignatureInfo[]) : [];

    if (parsedSignatures.length === 0) {
      const unsupportedNote = detectUnsupportedPdfSignatureFormat(fileBuffer);
      status.value = 'error';
      errorMessage.value = unsupportedNote ?? result?.message ?? 'No signatures found in the provided file.';
      return;
    }

    signatures.value = parsedSignatures;
    overallSummary.value = {
      verified: Boolean(result.verified),
      authenticity: result.authenticity,
      integrity: result.integrity,
      expired: result.expired,
      message: result.message,
    };
    status.value = 'parsed';
  }
  catch (error) {
    signatures.value = [];
    overallSummary.value = null;
    status.value = 'error';
    const unsupportedNote = fileBuffer ? detectUnsupportedPdfSignatureFormat(fileBuffer) : null;
    if (unsupportedNote) {
      errorMessage.value = unsupportedNote;
    }
    else {
      const rawMessage = error instanceof Error ? error.message : '';
      if (/subfilter|cades|unsupported/i.test(rawMessage)) {
        errorMessage.value = `Unsupported PDF signature format: ${rawMessage}`;
      }
      else {
        errorMessage.value = 'No signatures found in the provided file.';
      }
    }
  }
}
</script>

<template>
  <div style="flex: 0 0 100%">
    <div>
      <c-file-upload
        title="Drag and drop a PDF file here, or click to select a file"
        accept=".pdf"
        :max-size="MAX_PDF_BYTES"
        @file-upload="onVerifyClicked"
      />

      <c-card v-if="file" mt-4 flex gap-2>
        <div font-bold>
          {{ file.name }}
        </div>

        <div>
          {{ formatBytes(file.size) }}
        </div>
      </c-card>

      <div v-if="status === 'loading'" mt-4 text-center op-70>
        Inspecting PDF signatures...
      </div>

      <div v-if="status === 'error'">
        <c-alert type="warning" mt-4>
          {{ errorMessage || 'No signatures found in the provided file.' }}
        </c-alert>
      </div>

      <c-alert
        v-if="status === 'parsed' && overallSummary"
        :type="overallSummary.verified ? 'success' : 'error'"
        mt-4
        :title="overallSummary.verified ? 'PDF Signature Verified' : 'PDF Signature Verification Failed'"
      >
        <div>
          {{
            overallSummary.verified
              ? 'All parsed signatures passed cryptographic integrity, trusted CA chain, and validity period checks.'
              : (overallSummary.message || 'One or more checks failed (untrusted/self-signed certificate, modified bytes, or expired certificate). Inspect individual signature statuses below.')
          }}
        </div>
      </c-alert>

      <c-alert v-if="status === 'parsed'" type="info" mt-3 title="Client-side verification limitations">
        Browser-side inspection does not perform live OCSP/CRL certificate revocation checks and cannot detect incremental-update Shadow/ByteRange visual overlay attacks outside signed byte ranges. For high-assurance legal validation, verify in a dedicated PDF validator with revocation checking enabled.
      </c-alert>
    </div>
  </div>

  <div v-if="status === 'parsed' && signatures.length" style="flex: 0 0 100%" mt-5 flex flex-col gap-4>
    <div v-for="(signature, index) of signatures" :key="index">
      <div mb-2 font-bold>
        Signature {{ index + 1 }} details &amp; certificates :
      </div>

      <pdf-signature-details :signature="signature" />
    </div>
  </div>
</template>
