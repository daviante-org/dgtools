<script setup lang="ts">
import RandExp from 'randexp';
import { render } from '@regexper/render';
import { type RegexMatch, matchRegex } from './regex-tester.service';
import type { RegexWorkerRequest, RegexWorkerResponse } from './regex-tester.worker';
import { useValidation } from '@/composable/validation';
import { useQueryParamOrStorage } from '@/composable/queryParams';
import { useStyleStore } from '@/stores/style.store';
import { useCopy } from '@/composable/copy';

const REGEX_TIMEOUT_MS = 1500;
const MAX_SAMPLE_REGEX_LENGTH = 500;

const styleStore = useStyleStore();
const regex = useQueryParamOrStorage({ name: 'regex', storageName: 'regex-tester:regex', defaultValue: '' });
const text = ref('');
const global = ref(true);
const ignoreCase = ref(false);
const multiline = ref(false);
const dotAll = ref(true);
const unicode = ref(true);
const unicodeSets = ref(false);
const visualizerHost = ref<HTMLElement | null>(null);
const shadowRootRef = shallowRef<ShadowRoot | null>(null);

watch(unicode, (val) => {
  if (val) {
    unicodeSets.value = false;
  }
});

watch(unicodeSets, (val) => {
  if (val) {
    unicode.value = false;
  }
});

const flags = computed(() => {
  let f = 'd';
  if (global.value) {
    f += 'g';
  }
  if (ignoreCase.value) {
    f += 'i';
  }
  if (multiline.value) {
    f += 'm';
  }
  if (dotAll.value) {
    f += 's';
  }
  if (unicode.value) {
    f += 'u';
  }
  else if (unicodeSets.value) {
    f += 'v';
  }
  return f;
});

const regexValidation = useValidation({
  source: regex,
  watch: [flags],
  rules: [
    {
      message: 'Invalid regex: {0}',
      validator: value => new RegExp(value, flags.value),
      getErrorMessage: (value) => {
        const _ = new RegExp(value, flags.value);
        return '';
      },
    },
  ],
});

const results = ref<RegexMatch[]>([]);
const timedOut = ref(false);

let worker: Worker | null = null;
let workerBusy = false;
let currentRequestId = 0;
let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

function clearPendingTimeout() {
  if (timeoutHandle !== null) {
    clearTimeout(timeoutHandle);
    timeoutHandle = null;
  }
}

function terminateWorker() {
  if (worker !== null) {
    worker.terminate();
    worker = null;
  }
  workerBusy = false;
}

function ensureWorker(): Worker {
  if (worker !== null && !workerBusy) {
    return worker;
  }
  terminateWorker();
  const instance = new Worker(new URL('./regex-tester.worker.ts', import.meta.url), { type: 'module' });
  instance.onmessage = (event: MessageEvent<RegexWorkerResponse>) => {
    const { id, results: matchResults } = event.data;
    if (id !== currentRequestId) {
      return;
    }
    clearPendingTimeout();
    workerBusy = false;
    timedOut.value = false;
    results.value = matchResults;
  };
  instance.onerror = () => {
    clearPendingTimeout();
    workerBusy = false;
  };
  worker = instance;
  return instance;
}

watch(
  [regex, text, flags],
  ([regexValue, textValue, flagsValue]) => {
    clearPendingTimeout();
    const requestId = ++currentRequestId;
    timedOut.value = false;

    if (regexValue === '') {
      if (workerBusy) {
        terminateWorker();
      }
      results.value = [];
      return;
    }

    try {
      const _ = new RegExp(regexValue, flagsValue);
    }
    catch (_) {
      if (workerBusy) {
        terminateWorker();
      }
      results.value = [];
      return;
    }

    if (typeof Worker === 'undefined') {
      try {
        results.value = matchRegex(regexValue, textValue, flagsValue);
      }
      catch (_) {
        results.value = [];
      }
      return;
    }

    try {
      const activeWorker = ensureWorker();
      workerBusy = true;
      timeoutHandle = setTimeout(() => {
        if (requestId !== currentRequestId) {
          return;
        }
        terminateWorker();
        results.value = [];
        timedOut.value = true;
      }, REGEX_TIMEOUT_MS);

      activeWorker.postMessage({
        id: requestId,
        regex: regexValue,
        text: textValue,
        flags: flagsValue,
      } satisfies RegexWorkerRequest);
    }
    catch (_) {
      try {
        results.value = matchRegex(regexValue, textValue, flagsValue);
      }
      catch {
        results.value = [];
      }
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  clearPendingTimeout();
  terminateWorker();
});

const sample = computed(() => {
  if (!regex.value || regex.value.length > MAX_SAMPLE_REGEX_LENGTH) {
    return '';
  }
  try {
    const _ = new RegExp(regex.value, flags.value);
    const sanitized = regex.value.replace(/\(\?<(?![=!])[^>]+>/g, '(?:');
    const randexpFlags = `${ignoreCase.value ? 'i' : ''}${multiline.value ? 'm' : ''}`;
    const randexp = new RandExp(sanitized, randexpFlags);
    randexp.max = 16;
    return randexp.gen();
  }
  catch (_) {
    return '';
  }
});

const { copy: copySample, isJustCopied: isSampleCopied } = useCopy({ source: sample, createToast: false });

onMounted(() => {
  if (visualizerHost.value && !visualizerHost.value.shadowRoot) {
    shadowRootRef.value = visualizerHost.value.attachShadow({ mode: 'open' });
  }
  else if (visualizerHost.value?.shadowRoot) {
    shadowRootRef.value = visualizerHost.value.shadowRoot;
  }
});

let renderSequence = 0;

watchEffect(
  async () => {
    const token = ++renderSequence;
    const regexValue = regex.value;
    const isDark = styleStore.isDarkTheme;
    const visualizer = shadowRootRef.value;
    if (!visualizer) {
      return;
    }

    visualizer.replaceChildren();
    if (!regexValue || regexValue.length > MAX_SAMPLE_REGEX_LENGTH) {
      return;
    }

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      await render(regexValue, svg);
    }
    catch (_) {
      return;
    }
    if (token !== renderSequence) {
      return;
    }

    const themeStyle = document.createElement('style');
    themeStyle.textContent = isDark
      ? `
        svg { background: transparent !important; max-width: 100%; height: auto; }
        svg text { fill: #e2e8f0 !important; }
        svg .root text, svg .regexp text { fill: #f8fafc !important; }
        svg path { stroke: #94a3b8 !important; }
        svg .anchor rect { fill: #1e293b !important; stroke: #475569 !important; }
        svg .literal rect { fill: #1e3a5f !important; stroke: #58a6ff !important; }
        svg .charset rect { fill: #2d2647 !important; stroke: #bc8cff !important; }
        svg .escape rect { fill: #1b3a2e !important; stroke: #7ee787 !important; }
        svg .subexp-box { stroke: #475569 !important; fill: rgba(148, 163, 184, 0.06) !important; }
      `
      : `
        svg { background: transparent !important; max-width: 100%; height: auto; }
      `;

    visualizer.replaceChildren(themeStyle, svg);
  },
);
</script>

<template>
  <div class="regex-workspace">
    <c-card title="Regex">
      <div class="regex-input-header">
        <span class="field-label">Regex to test</span>
        <router-link target="_blank" to="/regex-memo" class="cheatsheet-link">
          <icon-mdi-open-in-new text-14px />
          Cheatsheet
        </router-link>
      </div>
      <c-input-text
        v-model:value="regex"
        placeholder="Enter regular expression..."

        raw-text multiline monospace
        rows="3"
        :validation="regexValidation"
      />

      <div class="flags-row">
        <n-checkbox v-model:checked="global">
          <span title="Global search">Global (<code>g</code>)</span>
        </n-checkbox>
        <n-checkbox v-model:checked="ignoreCase">
          <span title="Case-insensitive search">Case-insensitive (<code>i</code>)</span>
        </n-checkbox>
        <n-checkbox v-model:checked="multiline">
          <span title="Allows ^ and $ to match next to newline characters.">Multiline (<code>m</code>)</span>
        </n-checkbox>
        <n-checkbox v-model:checked="dotAll">
          <span title="Allows . to match newline characters.">Singleline (<code>s</code>)</span>
        </n-checkbox>
        <n-checkbox v-model:checked="unicode">
          <span title="Unicode; treat a pattern as a sequence of Unicode code points.">Unicode (<code>u</code>)</span>
        </n-checkbox>
        <n-checkbox v-model:checked="unicodeSets">
          <span title="An upgrade to the u mode with more Unicode features.">Unicode Sets (<code>v</code>)</span>
        </n-checkbox>
      </div>

      <n-divider />

      <c-input-text
        v-model:value="text"
        label="Text to match"
        placeholder="Enter text to match..."
        multiline
        monospace
        raw-text
        rows="5"
      />
    </c-card>

    <c-card title="Matches">
      <c-alert v-if="timedOut" type="warning">
        Regular expression evaluation timed out (possible catastrophic backtracking).
      </c-alert>
      <n-table v-else-if="results?.length > 0" :bordered="false" :single-line="false">
        <thead>
          <tr>
            <th scope="col">
              Index
            </th>
            <th scope="col">
              Value
            </th>
            <th scope="col">
              Captures
            </th>
            <th scope="col">
              Groups
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="match of results" :key="match.index">
            <td font-mono>
              {{ match.index }}
            </td>
            <td font-mono>
              {{ match.value }}
            </td>
            <td>
              <ul v-if="match.captures.length" class="match-list">
                <li v-for="capture in match.captures" :key="capture.name">
                  "{{ capture.name }}" = <code>{{ capture.value }}</code> [{{ capture.start }}–{{ capture.end }}]
                </li>
              </ul>
              <span v-else op-40>—</span>
            </td>
            <td>
              <ul v-if="match.groups.length" class="match-list">
                <li v-for="group in match.groups" :key="group.name">
                  "{{ group.name }}" = <code>{{ group.value }}</code> [{{ group.start }}–{{ group.end }}]
                </li>
              </ul>
              <span v-else op-40>—</span>
            </td>
          </tr>
        </tbody>
      </n-table>
      <c-alert v-else>
        No match
      </c-alert>
    </c-card>

    <div class="bottom-grid">
      <c-card title="Sample matching text">
        <div class="sample-header w-full">
          <pre class="sample-box w-full">{{ sample || 'Enter a regex above to generate sample text' }}</pre>
          <c-button v-if="sample" size="small" type="primary" mt-3 @click="copySample()">
            <icon-mdi-content-copy text-14px />
            {{ isSampleCopied ? 'Copied' : 'Copy sample' }}
          </c-button>
        </div>
      </c-card>

      <c-card title="Regex Diagram">
        <div ref="visualizerHost" class="diagram-host" />
      </c-card>
    </div>
  </div>
</template>

<style scoped lang="less">
.regex-workspace {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.regex-input-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--et-text-2);
}

.cheatsheet-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--et-primary);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.flags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
  margin-top: 14px;
}

.match-list {
  margin: 0;
  padding-left: 16px;
  font-family: var(--font-mono);
  font-size: 12.5px;
}

.bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: 16px;

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }
}

.sample-box {
  margin: 0;
  padding: 12px 14px;
  border-radius: 8px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  font-family: var(--font-mono);
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-all;
  color: var(--et-text-1);
}

.diagram-host {
  overflow-x: auto;
  padding: 12px;
  border-radius: 8px;
  background-color: var(--et-input);
  border: 1px solid var(--et-border);
  min-height: 80px;
}
</style>
