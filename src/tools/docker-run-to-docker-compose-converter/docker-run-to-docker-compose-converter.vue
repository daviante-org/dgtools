<script setup lang="ts">
import { type Message, MessageType, composerize } from 'composerize-ts';
import yaml from 'yaml';
import { useDownloadFileFromBase64 } from '@/composable/downloadBase64';
import { textToBase64 } from '@/utils/base64';
import TextareaCopyable from '@/components/TextareaCopyable.vue';

const MAX_DOCKER_RUN_LENGTH = 16_384;
const SQ_SENTINEL = 'xsqtoken9f3ax';
const DQ_SENTINEL = 'xdqtoken9f3ax';
const PROTO_SENTINEL = 'xprototoken9f3ax';
const UNSAFE_SERVICE_NAMES = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

function normalizeDockerRunCommand(raw: string): string {
  const joined = raw.replace(/\\\r?\n/g, ' ');
  const tokens: string[] = [];
  let current = '';
  let hasToken = false;
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < joined.length; i++) {
    const ch = joined[i];
    if (escaped) {
      current += ch;
      hasToken = true;
      escaped = false;
      continue;
    }
    if (ch === '\\' && !inSingle) {
      escaped = true;
      hasToken = true;
      continue;
    }
    if (ch === '\'' && !inDouble) {
      inSingle = !inSingle;
      hasToken = true;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      hasToken = true;
      continue;
    }
    if (!inSingle && !inDouble && /\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = '';
        hasToken = false;
      }
      continue;
    }
    current += ch;
    hasToken = true;
  }

  if (escaped || inSingle || inDouble) {
    throw new Error('Unclosed quote or trailing escape character in docker run command.');
  }
  if (hasToken) {
    tokens.push(current);
  }

  return tokens
    .map((tok) => {
      const safeTok = tok
        .replace(/__proto__/g, PROTO_SENTINEL)
        .replace(/'/g, SQ_SENTINEL)
        .replace(/"/g, DQ_SENTINEL);
      return /[\s;#&|<>()$`]/.test(safeTok) || safeTok === '' ? `"${safeTok}"` : safeTok;
    })
    .join(' ');
}

function postprocessComposeYaml(yamlStr: string): string {
  if (!yamlStr.trim()) {
    return '';
  }

  const doc = yaml.parseDocument(yamlStr);
  yaml.visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value === 'string') {
        const restored = node.value
          .split(SQ_SENTINEL).join('\'')
          .split(DQ_SENTINEL).join('"')
          .split(PROTO_SENTINEL).join('__proto__');
        if (restored !== node.value) {
          node.value = restored;
        }
      }
    },
  });

  const servicesNode = doc.get('services', true);
  if (yaml.isMap(servicesNode)) {
    for (const pair of servicesNode.items) {
      if (yaml.isScalar(pair.key) && yaml.isMap(pair.value)) {
        let desiredName = String(pair.key.value ?? '')
          .split(SQ_SENTINEL).join('\'')
          .split(DQ_SENTINEL).join('"')
          .split(PROTO_SENTINEL).join('__proto__');

        const imageVal = pair.value.get('image');
        if (typeof imageVal === 'string') {
          const withoutDigest = imageVal.split('@')[0];
          const segments = withoutDigest.split('/').filter(Boolean);
          const lastSegment = segments[segments.length - 1] || desiredName;
          const baseName = lastSegment.split(':')[0];
          if (baseName) {
            desiredName = baseName;
          }
        }

        desiredName = desiredName.replace(/[^a-zA-Z0-9._-]/g, '_');
        if (!desiredName || UNSAFE_SERVICE_NAMES.has(desiredName)) {
          desiredName = 'app';
        }
        pair.key.value = desiredName;
      }
    }
  }

  return doc.toString({ indent: 4 }).trim();
}

const dockerRun = ref(
  'docker run -p 80:80 -v /var/run/docker.sock:/tmp/docker.sock:ro --restart always --log-opt max-size=1g nginx',
);

const conversionResult = computed<{ yaml: string; messages: Message[]; fatalError: string }>(() => {
  const raw = dockerRun.value.trim();
  if (raw === '') {
    return { yaml: '', messages: [], fatalError: '' };
  }
  if (raw.length > MAX_DOCKER_RUN_LENGTH) {
    return {
      yaml: '',
      messages: [],
      fatalError: `Docker run command exceeds maximum length of ${MAX_DOCKER_RUN_LENGTH} characters.`,
    };
  }

  try {
    const normalized = normalizeDockerRunCommand(raw);
    const result = composerize(normalized);
    return {
      yaml: postprocessComposeYaml(result.yaml),
      messages: result.messages,
      fatalError: '',
    };
  }
  catch (err) {
    return {
      yaml: '',
      messages: [],
      fatalError: err instanceof Error ? err.message : String(err),
    };
  }
});

const dockerCompose = computed(() => conversionResult.value.yaml);
const notImplemented = computed(() =>
  conversionResult.value.messages.filter(msg => msg.type === MessageType.notImplemented).map(msg => msg.value),
);
const notComposable = computed(() =>
  conversionResult.value.messages.filter(msg => msg.type === MessageType.notTranslatable).map(msg => msg.value),
);
const errors = computed(() => {
  const msgErrors = conversionResult.value.messages
    .filter(msg => msg.type === MessageType.errorDuringConversion)
    .map(msg => msg.value);
  return conversionResult.value.fatalError ? [conversionResult.value.fatalError, ...msgErrors] : msgErrors;
});
const dockerComposeBase64 = computed(() => `data:application/yaml;base64,${textToBase64(dockerCompose.value)}`);
const { download } = useDownloadFileFromBase64({ source: dockerComposeBase64, filename: 'docker-compose.yml' });
</script>

<template>
  <div>
    <c-input-text
      v-model:value="dockerRun"
      label="Your docker run command:"
      style="font-family: monospace"
      multiline
      raw-text
      monospace
      placeholder="Your docker run command to convert..."
      rows="3"
    />

    <n-divider />

    <TextareaCopyable :value="dockerCompose" language="yaml" />

    <div mt-5 flex justify-center>
      <c-button type="primary" :disabled="dockerCompose === ''" @click="download">
        <icon-mdi-download text-16px />
        Download docker-compose.yml
      </c-button>
    </div>

    <div v-if="notComposable.length > 0">
      <n-alert title="This options are not translatable to docker-compose" type="info" mt-5>
        <ul>
          <li v-for="(message, index) of notComposable" :key="index">
            {{ message }}
          </li>
        </ul>
      </n-alert>
    </div>

    <div v-if="notImplemented.length > 0">
      <n-alert
        title="This options are not yet implemented and therefore haven't been translated to docker-compose"
        type="warning"
        mt-5
      >
        <ul>
          <li v-for="(message, index) of notImplemented" :key="index">
            {{ message }}
          </li>
        </ul>
      </n-alert>
    </div>

    <div v-if="errors.length > 0">
      <c-alert title="The following errors occured" type="error" mt-5>
        <ul>
          <li v-for="(message, index) of errors" :key="index">
            {{ message }}
          </li>
        </ul>
      </c-alert>
    </div>
  </div>
</template>
