<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useHead } from '@vueuse/head';
import { IconLogin } from '@tabler/icons-vue';
import { getSafeRelativePath } from '@/services/api';

useHead({ title: 'Sign in - DGTools' });

const route = useRoute();

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'Sign-in was cancelled or access was denied by your identity provider.',
  invalid_state: 'Your sign-in session expired. Please try again.',
  state_mismatch: 'Your sign-in session could not be verified. Please try again.',
  session_expired: 'Your session has expired. Please sign in again.',
  auth_failed: 'Authentication failed. Please try signing in again.',
  oidc_error: 'Unable to complete single sign-on. Please try again.',
};

const errorMessage = computed<string | null>(() => {
  const raw = route.query.error;
  const code = Array.isArray(raw) ? raw[0] : raw;
  if (!code || typeof code !== 'string') {
    return null;
  }
  return ERROR_MESSAGES[code] ?? 'Unable to sign in. Please try again.';
});

const loginHref = computed(() => {
  const rawRedirect = route.query.redirect;
  const candidate = Array.isArray(rawRedirect) ? rawRedirect[0] : rawRedirect;
  const safeRedirect = getSafeRelativePath(candidate);

  if (safeRedirect && safeRedirect !== '/' && !safeRedirect.startsWith('/login')) {
    return `/api/auth/login?redirect=${encodeURIComponent(safeRedirect)}`;
  }

  return '/api/auth/login';
});
</script>

<template>
  <main class="login-page">
    <section class="login-card" aria-labelledby="login-title">
      <div class="brand-lockup">
        <div class="brand-emblem" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="28" height="28">
            <defs>
              <linearGradient id="et-login-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#58a6ff" />
                <stop offset="50%" stop-color="#bc8cff" />
                <stop offset="100%" stop-color="#ff7b72" />
              </linearGradient>
            </defs>
            <g transform="translate(40, 40)">
              <path
                d="M 18,-22 L -7,-22 Q -18,-22 -18,-11 L -18,11 Q -18,22 -7,22 L 18,22"
                fill="none"
                stroke="url(#et-login-grad)"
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

      <div class="login-body">
        <h1 id="login-title" class="login-heading">
          Sign in
        </h1>
        <p class="login-subtitle">
          Single sign-on is required to access DGTools.
        </p>

        <c-alert v-if="errorMessage" type="error" class="login-alert">
          {{ errorMessage }}
        </c-alert>

        <c-button type="primary" size="large" :href="loginHref" class="sso-button">
          <n-icon size="18" :component="IconLogin" />
          <span>Sign in with SSO</span>
        </c-button>
      </div>
    </section>
  </main>
</template>

<style lang="less" scoped>
.login-page {
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: var(--et-canvas);
  background-image:
    radial-gradient(ellipse 68% 42% at 50% 0%, rgba(88, 166, 255, 0.08), rgba(188, 140, 255, 0.03) 55%, transparent 80%),
    radial-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px;
}

.login-card {
  width: 100%;
  max-width: 400px;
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
  padding: 20px 24px;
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
  width: 42px;
  height: 42px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background-color: #0d1117;
  border: 1px solid rgba(88, 166, 255, 0.28);
}

.brand-copy {
  min-width: 0;
}

.brand-title {
  font-size: 17px;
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

.login-body {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.login-heading {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--et-text-1);
}

.login-subtitle {
  margin: -8px 0 4px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--et-text-3);
}

.login-alert {
  font-size: 13px;
}

.sso-button {
  width: 100%;
  margin-top: 4px;
}
</style>
