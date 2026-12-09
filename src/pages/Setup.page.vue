<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useHead } from '@vueuse/head';
import {
  IconCheck,
  IconCopy,
  IconDatabase,
  IconKey,
  IconLock,
  IconPlugConnected,
  IconShieldLock,
  IconWorld,
} from '@tabler/icons-vue';
import { useCopy } from '@/composable/copy';
import { useAuthStore } from '@/stores/auth.store';
import {
  ApiError,
  getSetupStatus,
  saveSetup,
  testSetupMySQL,
  testSetupOIDC,
} from '@/services/api';

useHead({ title: 'Setup - DGTools' });

const router = useRouter();
const authStore = useAuthStore();

const isCheckingStatus = ref(true);
const backendUnavailable = ref(false);
const setupCompleted = ref(false);
const currentMode = ref<'open' | 'sso_mysql'>('open');
const dataDir = ref('/data');

const setupToken = ref('');
const selectedMode = ref<'open' | 'sso_mysql'>('open');

// Application settings
const defaultOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';
const appBaseUrl = ref(defaultOrigin);
const cookieSecure = ref(defaultOrigin.startsWith('https://'));

// MySQL settings
const mysqlHost = ref('mysql');
const mysqlPort = ref('3306');
const mysqlDatabase = ref('dgtools');
const mysqlUser = ref('dgtools');
const mysqlPassword = ref('');
const mysqlTls = ref('preferred');
const autoMigrate = ref(true);

const mysqlTlsOptions = [
  { label: 'Preferred (TLS if supported)', value: 'preferred' },
  { label: 'Required (Verify certificate)', value: 'true' },
  { label: 'TLS (Skip certificate verification)', value: 'skip-verify' },
  { label: 'Disabled (Plaintext)', value: 'false' },
];

// OIDC settings
const oidcIssuerUrl = ref('');
const oidcClientId = ref('');
const oidcClientSecret = ref('');
const oidcScopes = ref('openid profile email offline_access');

// Retention settings
const sessionTtlHours = ref('168');
const historyMaxPerUser = ref('500');
const historyRetentionDays = ref('30');

const computedRedirectUrl = computed(() => {
  const base = appBaseUrl.value.trim().replace(/\/+$/, '');
  return base ? `${base}/api/auth/callback` : '';
});

const configFilePathDisplay = computed(() => {
  const dir = dataDir.value.replace(/[\\/]+$/, '');
  const sep = dir.includes('\\') ? '\\' : '/';
  return `${dir}${sep}config.json`;
});

const { copy: copyRedirectUrl } = useCopy({
  source: computedRedirectUrl,
  text: 'Redirect URI copied to clipboard',
});

// Status & testing feedback
const testingMySQL = ref(false);
const mysqlTestResult = ref<{ ok: boolean; message: string } | null>(null);

const testingOIDC = ref(false);
const oidcTestResult = ref<{ ok: boolean; message: string } | null>(null);

const saving = ref(false);
const saveError = ref<string | null>(null);

onMounted(async () => {
  try {
    const status = await getSetupStatus();
    setupCompleted.value = status.setupCompleted;
    currentMode.value = status.mode;
    selectedMode.value = status.mode;
    if (status.dataDir) {
      dataDir.value = status.dataDir;
    }
  }
  catch (_) {
    backendUnavailable.value = true;
  }
  finally {
    isCheckingStatus.value = false;
  }
});

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError || err instanceof Error) {
    return err.message || fallback;
  }
  return fallback;
}

async function handleTestMySQL() {
  mysqlTestResult.value = null;
  saveError.value = null;
  if (!setupToken.value.trim()) {
    mysqlTestResult.value = { ok: false, message: 'Enter the one-time setup token from container logs first.' };
    return;
  }
  testingMySQL.value = true;
  try {
    const res = await testSetupMySQL({
      setupToken: setupToken.value.trim(),
      mysqlHost: mysqlHost.value.trim(),
      mysqlPort: Number.parseInt(mysqlPort.value, 10) || 3306,
      mysqlUser: mysqlUser.value.trim(),
      mysqlPassword: mysqlPassword.value,
      mysqlDatabase: mysqlDatabase.value.trim(),
      mysqlTls: mysqlTls.value,
    });
    mysqlTestResult.value = {
      ok: Boolean(res.ok),
      message: res.ok ? (res.message ?? 'MySQL connection succeeded.') : (res.error ?? 'MySQL connection failed.'),
    };
  }
  catch (err) {
    mysqlTestResult.value = { ok: false, message: extractErrorMessage(err, 'MySQL connection failed.') };
  }
  finally {
    testingMySQL.value = false;
  }
}

async function handleTestOIDC() {
  oidcTestResult.value = null;
  saveError.value = null;
  if (!setupToken.value.trim()) {
    oidcTestResult.value = { ok: false, message: 'Enter the one-time setup token from container logs first.' };
    return;
  }
  testingOIDC.value = true;
  try {
    const res = await testSetupOIDC({
      setupToken: setupToken.value.trim(),
      oidcIssuerUrl: oidcIssuerUrl.value.trim(),
    });
    oidcTestResult.value = {
      ok: Boolean(res.ok),
      message: res.ok
        ? `OIDC discovery succeeded${res.authUrl ? ` (${res.authUrl})` : ''}.`
        : (res.error ?? 'OIDC discovery failed.'),
    };
  }
  catch (err) {
    oidcTestResult.value = { ok: false, message: extractErrorMessage(err, 'OIDC discovery failed.') };
  }
  finally {
    testingOIDC.value = false;
  }
}

async function handleSave() {
  saveError.value = null;
  if (!setupToken.value.trim()) {
    saveError.value = 'One-time setup token is required.';
    return;
  }

  saving.value = true;
  try {
    const payload = selectedMode.value === 'open'
      ? {
          setupToken: setupToken.value.trim(),
          mode: 'open' as const,
        }
      : {
          setupToken: setupToken.value.trim(),
          mode: 'sso_mysql' as const,
          appBaseUrl: appBaseUrl.value.trim(),
          mysqlHost: mysqlHost.value.trim(),
          mysqlPort: Number.parseInt(mysqlPort.value, 10) || 3306,
          mysqlUser: mysqlUser.value.trim(),
          mysqlPassword: mysqlPassword.value,
          mysqlDatabase: mysqlDatabase.value.trim(),
          mysqlTls: mysqlTls.value,
          autoMigrate: autoMigrate.value,
          oidcIssuerUrl: oidcIssuerUrl.value.trim(),
          oidcClientId: oidcClientId.value.trim(),
          oidcClientSecret: oidcClientSecret.value.trim(),
          oidcRedirectUrl: computedRedirectUrl.value,
          oidcScopes: oidcScopes.value.split(/\s+/).filter(Boolean),
          cookieSecure: cookieSecure.value,
          sessionTtlHours: Number.parseInt(sessionTtlHours.value, 10) || 168,
          historyMaxPerUser: Number.parseInt(historyMaxPerUser.value, 10) || 500,
          historyRetentionDays: Number.parseInt(historyRetentionDays.value, 10) || 30,
        };

    const res = await saveSetup(payload);
    if (!res.ok) {
      saveError.value = res.error ?? 'Failed to save configuration.';
      return;
    }

    await authStore.initAuth();
    if (res.mode === 'sso_mysql') {
      await router.replace('/login');
    }
    else {
      await router.replace('/');
    }
  }
  catch (err) {
    saveError.value = extractErrorMessage(err, 'Failed to save configuration.');
  }
  finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="setup-page">
    <section class="setup-card" aria-labelledby="setup-title">
      <div class="brand-lockup">
        <div class="brand-emblem" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="28" height="28">
            <defs>
              <linearGradient id="et-setup-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#58a6ff" />
                <stop offset="50%" stop-color="#bc8cff" />
                <stop offset="100%" stop-color="#ff7b72" />
              </linearGradient>
            </defs>
            <g transform="translate(40, 40)">
              <path
                d="M 18,-22 L -7,-22 Q -18,-22 -18,-11 L -18,11 Q -18,22 -7,22 L 18,22"
                fill="none"
                stroke="url(#et-setup-grad)"
                stroke-width="5.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <line x1="-18" y1="0" x2="5" y2="0" stroke="#58a6ff" stroke-width="3.6" stroke-linecap="round" />
              <circle cx="9.5" cy="0" r="4.8" fill="#58a6ff" />
            </g>
          </svg>
        </div>
        <div class="brand-copy">
          <div class="brand-title">
            dgtools
          </div>
          <div class="brand-tag">
            &lt; DAVIANTE.ORG /&gt;
          </div>
        </div>
      </div>

      <div v-if="isCheckingStatus" class="setup-body">
        <p class="setup-subtitle">
          Checking instance setup status...
        </p>
      </div>

      <div v-else-if="backendUnavailable" class="setup-body">
        <h1 id="setup-title" class="setup-heading">
          Backend API Unavailable
        </h1>
        <p class="setup-subtitle">
          The setup screen requires the DGTools Go server. This static preview is running in Open mode without a backend.
        </p>
        <div class="setup-actions">
          <c-button type="primary" to="/">
            Back to DGTools
          </c-button>
        </div>
      </div>

      <div v-else-if="setupCompleted" class="setup-body">
        <div class="locked-banner">
          <n-icon size="22" :component="IconLock" />
          <div>
            <h1 id="setup-title" class="setup-heading">
              Setup is Locked
            </h1>
            <p class="setup-subtitle mb-0">
              This instance is configured in <strong>{{ currentMode === 'sso_mysql' ? 'SSO + MySQL' : 'Open' }}</strong> mode and permanently locked.
            </p>
          </div>
        </div>
        <p class="hint-text">
          To reconfigure, remove <code>{{ configFilePathDisplay }}</code> from the mounted volume and restart the container to generate a new one-time setup token.
        </p>
        <div class="setup-actions">
          <c-button type="primary" :to="currentMode === 'sso_mysql' ? '/login' : '/'">
            {{ currentMode === 'sso_mysql' ? 'Go to Sign In' : 'Open DGTools' }}
          </c-button>
        </div>
      </div>

      <form v-else class="setup-body" @submit.prevent="handleSave">
        <div>
          <h1 id="setup-title" class="setup-heading">
            Instance Setup
          </h1>
          <p class="setup-subtitle">
            Configure Open mode or SSO + MySQL mode. Settings are saved to <code>{{ configFilePathDisplay }}</code> and this page locks permanently after saving.
          </p>
        </div>

        <div class="section-block">
          <div class="section-title">
            <n-icon size="16" :component="IconKey" />
            <span>One-Time Setup Token</span>
          </div>
          <c-input-text
            v-model:value="setupToken"
            placeholder="Paste the setup token printed in container logs"
            autocomplete="off"
          />
          <p class="field-hint">
            Run <code>docker logs &lt;container&gt;</code> to copy the one-time setup token generated at startup.
          </p>
        </div>

        <div class="section-block">
          <div class="section-title">
            <span>Deployment Mode</span>
          </div>
          <div class="mode-grid">
            <button
              type="button"
              class="mode-option"
              :class="{ active: selectedMode === 'open' }"
              @click="selectedMode = 'open'"
            >
              <div class="mode-header">
                <n-icon size="18" :component="IconWorld" />
                <span>Open Mode</span>
              </div>
              <p class="mode-desc">
                Open to everyone. No login, no database, and no history tracking.
              </p>
            </button>

            <button
              type="button"
              class="mode-option"
              :class="{ active: selectedMode === 'sso_mysql' }"
              @click="selectedMode = 'sso_mysql'"
            >
              <div class="mode-header">
                <n-icon size="18" :component="IconShieldLock" />
                <span>SSO + MySQL</span>
              </div>
              <p class="mode-desc">
                Mandatory OIDC login, synced preferences, and tiered per-session history in MySQL.
              </p>
            </button>
          </div>
        </div>

        <template v-if="selectedMode === 'sso_mysql'">
          <div class="section-block">
            <div class="section-title">
              <n-icon size="16" :component="IconWorld" />
              <span>Application</span>
            </div>
            <div class="form-grid">
              <div class="field-col span-2">
                <label class="field-label">Public App Base URL</label>
                <c-input-text v-model:value="appBaseUrl" placeholder="https://tools.example.com" />
              </div>
              <div class="span-2 toggle-row">
                <div>
                  <div class="field-label">
                    Secure Session Cookies
                  </div>
                  <div class="field-hint">
                    Enable for HTTPS deployments (uses <code>__Host-</code> cookie prefix). Disable only for local HTTP testing.
                  </div>
                </div>
                <n-switch v-model:value="cookieSecure" />
              </div>
            </div>
          </div>

          <div class="section-block">
            <div class="section-header-row">
              <div class="section-title">
                <n-icon size="16" :component="IconDatabase" />
                <span>MySQL Database</span>
              </div>
              <c-button size="small" :disabled="testingMySQL" @click="handleTestMySQL">
                <n-icon size="15" :component="IconPlugConnected" />
                <span>{{ testingMySQL ? 'Testing...' : 'Test Connection' }}</span>
              </c-button>
            </div>

            <div class="form-grid">
              <div class="field-col">
                <label class="field-label">Host</label>
                <c-input-text v-model:value="mysqlHost" placeholder="mysql" />
              </div>
              <div class="field-col">
                <label class="field-label">Port</label>
                <c-input-text v-model:value="mysqlPort" placeholder="3306" />
              </div>
              <div class="field-col">
                <label class="field-label">Database</label>
                <c-input-text v-model:value="mysqlDatabase" placeholder="dgtools" />
              </div>
              <div class="field-col">
                <label class="field-label">Username</label>
                <c-input-text v-model:value="mysqlUser" placeholder="dgtools" />
              </div>
              <div class="field-col">
                <label class="field-label">Password</label>
                <c-input-text v-model:value="mysqlPassword" type="password" placeholder="••••••••" />
              </div>
              <div class="field-col">
                <label class="field-label">TLS Mode</label>
                <c-select v-model:value="mysqlTls" :options="mysqlTlsOptions" />
              </div>
              <div class="toggle-row span-2">
                <div>
                  <div class="field-label">
                    Auto-run Schema Migrations
                  </div>
                  <div class="field-hint">
                    Automatically create required MySQL tables on save and startup.
                  </div>
                </div>
                <n-switch v-model:value="autoMigrate" />
              </div>
            </div>

            <c-alert v-if="mysqlTestResult" :type="mysqlTestResult.ok ? 'success' : 'error'" class="mt-2">
              {{ mysqlTestResult.message }}
            </c-alert>
          </div>

          <div class="section-block">
            <div class="section-header-row">
              <div class="section-title">
                <n-icon size="16" :component="IconShieldLock" />
                <span>OIDC Single Sign-On</span>
              </div>
              <c-button size="small" :disabled="testingOIDC" @click="handleTestOIDC">
                <n-icon size="15" :component="IconPlugConnected" />
                <span>{{ testingOIDC ? 'Testing...' : 'Test Discovery' }}</span>
              </c-button>
            </div>

            <div class="form-grid">
              <div class="field-col span-2">
                <label class="field-label">Issuer URL</label>
                <c-input-text v-model:value="oidcIssuerUrl" placeholder="https://idp.example.com/realms/main" />
              </div>
              <div class="field-col">
                <label class="field-label">Client ID</label>
                <c-input-text v-model:value="oidcClientId" placeholder="dgtools" />
              </div>
              <div class="field-col">
                <label class="field-label">Client Secret (optional for PKCE-only)</label>
                <c-input-text v-model:value="oidcClientSecret" type="password" placeholder="••••••••" />
              </div>
              <div class="field-col span-2">
                <label class="field-label">Scopes</label>
                <c-input-text v-model:value="oidcScopes" placeholder="openid profile email offline_access" />
              </div>
              <div class="field-col span-2">
                <label class="field-label">Callback / Redirect URI (register this in your IdP)</label>
                <div class="copy-row">
                  <c-input-text :value="computedRedirectUrl" readonly />
                  <c-button size="small" @click="copyRedirectUrl()">
                    <n-icon size="15" :component="IconCopy" />
                    <span>Copy</span>
                  </c-button>
                </div>
              </div>
            </div>

            <c-alert v-if="oidcTestResult" :type="oidcTestResult.ok ? 'success' : 'error'" class="mt-2">
              {{ oidcTestResult.message }}
            </c-alert>
          </div>

          <div class="section-block">
            <div class="section-title">
              <span>History &amp; Session Limits</span>
            </div>
            <div class="form-grid three-col">
              <div class="field-col">
                <label class="field-label">Max Entries / User</label>
                <c-input-text v-model:value="historyMaxPerUser" placeholder="500" />
              </div>
              <div class="field-col">
                <label class="field-label">Retention (Days)</label>
                <c-input-text v-model:value="historyRetentionDays" placeholder="30" />
              </div>
              <div class="field-col">
                <label class="field-label">Session TTL (Hours)</label>
                <c-input-text v-model:value="sessionTtlHours" placeholder="168" />
              </div>
            </div>
            <p class="field-hint">
              A 256-bit AES-GCM encryption key for OIDC refresh tokens is generated automatically on save.
            </p>
          </div>
        </template>

        <c-alert v-if="saveError" type="error">
          {{ saveError }}
        </c-alert>

        <div class="setup-actions">
          <c-button to="/">
            Cancel
          </c-button>
          <c-button type="primary" :disabled="saving" @click="handleSave">
            <n-icon size="16" :component="IconCheck" />
            <span>{{ saving ? 'Saving & Applying...' : 'Save & Lock Setup' }}</span>
          </c-button>
        </div>
      </form>
    </section>
  </main>
</template>

<style lang="less" scoped>
.setup-page {
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 32px 16px 48px;
  background-color: var(--et-canvas);
  background-image:
    radial-gradient(ellipse 68% 42% at 50% 0%, rgba(88, 166, 255, 0.08), rgba(188, 140, 255, 0.03) 55%, transparent 80%),
    radial-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px;
}

.setup-card {
  width: 100%;
  max-width: 680px;
  border-radius: 14px;
  background-color: var(--et-surface);
  border: 1px solid var(--et-border);
  box-shadow: var(--et-card-shadow);
  overflow: hidden;
}

.brand-lockup {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 24px;
  background: linear-gradient(160deg, rgba(88, 166, 255, 0.08) 0%, rgba(188, 140, 255, 0.03) 65%, transparent 100%);

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: linear-gradient(90deg, rgba(88, 166, 255, 0.15) 0%, #58a6ff 22%, #bc8cff 50%, #ff7b72 78%, rgba(255, 123, 114, 0.15) 100%);
  }
}

.brand-emblem {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background-color: #0d1117;
  border: 1px solid rgba(88, 166, 255, 0.28);
}

.brand-title {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.2;
  background: linear-gradient(90deg, #58a6ff 0%, #bc8cff 50%, #ff7b72 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.brand-tag {
  margin-top: 2px;
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: var(--et-text-3);
}

.setup-body {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.setup-heading {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--et-text-1);
}

.setup-subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--et-text-3);

  code {
    font-family: var(--font-mono);
    font-size: 12px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--et-surface-2);
    color: var(--et-text-1);
  }
}

.locked-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px solid var(--et-border);
  background: var(--et-surface-2);
  color: var(--et-text-1);
}

.hint-text,
.field-hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--et-text-3);

  code {
    font-family: var(--font-mono);
    font-size: 11.5px;
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--et-surface-2);
    color: var(--et-text-2);
  }
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--et-border);
}

.section-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--et-text-1);
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
}

.mode-option {
  text-align: left;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid var(--et-border);
  background: var(--et-surface-2);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover {
    border-color: var(--et-accent);
  }

  &.active {
    border-color: var(--et-accent);
    background: rgba(88, 166, 255, 0.08);
  }
}

.mode-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--et-text-1);
}

.mode-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--et-text-3);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  &.three-col {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: 560px) {
    grid-template-columns: 1fr;

    &.three-col {
      grid-template-columns: 1fr;
    }
  }
}

.field-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;

  &.span-2 {
    grid-column: span 2;

    @media (max-width: 560px) {
      grid-column: span 1;
    }
  }
}

.field-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--et-text-2);
}

.toggle-row {
  grid-column: span 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--et-surface-2);
  border: 1px solid var(--et-border);

  @media (max-width: 560px) {
    grid-column: span 1;
  }
}

.copy-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.setup-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 8px;
}
</style>
