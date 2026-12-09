import { defineStore } from 'pinia';
import { ApiError, type AuthUser, getMe, getRuntimeConfig, logout, setCsrfToken } from '@/services/api';

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return false;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  }
  catch (_) {
    return false;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null);
  const sessionId = ref<string | null>(null);
  const ssoEnabled = ref(false);
  const historyEnabled = ref(false);
  const setupCompleted = ref(false);
  const mode = ref<'open' | 'sso_mysql'>('open');
  const isLoaded = ref(false);
  const isLoading = ref(false);
  const authError = ref<string | null>(null);

  const isAuthenticated = computed(() => ssoEnabled.value && user.value !== null && sessionId.value !== null);

  function clearSessionState() {
    user.value = null;
    sessionId.value = null;
    setCsrfToken(null);
  }

  async function initAuth(): Promise<void> {
    isLoading.value = true;
    authError.value = null;

    try {
      const runtimeCfg = await getRuntimeConfig();
      ssoEnabled.value = runtimeCfg.ssoEnabled;
      historyEnabled.value = runtimeCfg.historyEnabled;
      setupCompleted.value = runtimeCfg.setupCompleted;
      mode.value = runtimeCfg.mode;

      if (!runtimeCfg.ssoEnabled) {
        clearSessionState();
        isLoaded.value = true;
        return;
      }

      await fetchMe();
    }
    finally {
      isLoaded.value = true;
      isLoading.value = false;
    }
  }

  async function fetchMe(): Promise<boolean> {
    isLoading.value = true;
    authError.value = null;

    try {
      const response = await getMe();
      user.value = response.user;
      sessionId.value = response.sessionId;
      setCsrfToken(response.csrfToken);
      isLoaded.value = true;
      return true;
    }
    catch (error) {
      clearSessionState();
      isLoaded.value = true;

      if (!(error instanceof ApiError && error.status === 401)) {
        authError.value = error instanceof Error ? error.message : 'Unable to verify authentication.';
      }
      return false;
    }
    finally {
      isLoading.value = false;
    }
  }

  async function signOut(): Promise<void> {
    let endSessionUrl: string | undefined;

    try {
      const response = await logout();
      endSessionUrl = response?.endSessionUrl;
    }
    catch (_) {
      // Clear local session state regardless of network/server errors
    }
    finally {
      clearSessionState();
      authError.value = null;
    }

    if (isSafeHttpsUrl(endSessionUrl)) {
      window.location.assign(endSessionUrl);
      return;
    }

    const { default: router } = await import('@/router');
    await router.replace('/login');
  }

  return {
    user,
    sessionId,
    ssoEnabled,
    historyEnabled,
    setupCompleted,
    mode,
    isLoaded,
    isLoading,
    authError,
    isAuthenticated,
    initAuth,
    fetchMe,
    signOut,
  };
});
