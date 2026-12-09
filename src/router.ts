import { createRouter, createWebHistory } from 'vue-router';
import { layouts } from './layouts/index';
import HomePage from './pages/Home.page.vue';
import HistoryPage from './pages/History.page.vue';
import LoginPage from './pages/Login.page.vue';
import SetupPage from './pages/Setup.page.vue';
import NotFound from './pages/404.page.vue';
import { tools } from './tools';
import { config } from './config';
import { routes as demoRoutes } from './ui/demo/demo.routes';
import { useAuthStore } from './stores/auth.store';
import { getSafeRelativePath } from './services/api';

const toolsRoutes = tools.map(({ path, name, component, ...config }) => ({
  path,
  name,
  component,
  meta: { isTool: true, layout: layouts.toolLayout, name, ...config },
}));
const toolsRedirectRoutes = tools
  .filter(({ redirectFrom }) => redirectFrom && redirectFrom.length > 0)
  .flatMap(
    ({ path, redirectFrom }) => redirectFrom?.map(redirectSource => ({ path: redirectSource, redirect: path })) ?? [],
  );

const router = createRouter({
  history: createWebHistory(config.app.baseUrl),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginPage,
      meta: { public: true, layout: layouts.empty },
    },
    {
      path: '/setup',
      name: 'setup',
      component: SetupPage,
      meta: { public: true, layout: layouts.empty },
    },
    {
      path: '/',
      name: 'home',
      component: HomePage,
    },
    {
      path: '/history',
      name: 'history',
      component: HistoryPage,
    },
    ...toolsRoutes,
    ...toolsRedirectRoutes,
    ...(config.app.env === 'development' ? demoRoutes : []),
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
  ],
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  if (!authStore.isLoaded) {
    await authStore.initAuth();
  }

  // Open mode (SSO + MySQL not configured): open to everyone, no login or history screen
  if (!authStore.ssoEnabled) {
    if (to.path === '/login' || to.path === '/history') {
      return '/';
    }
    return true;
  }

  if (to.meta.public) {
    if (to.path === '/login' && authStore.isAuthenticated) {
      const rawRedirect = Array.isArray(to.query.redirect) ? to.query.redirect[0] : to.query.redirect;
      const safeRedirect = getSafeRelativePath(rawRedirect);
      if (safeRedirect && !safeRedirect.startsWith('/login')) {
        return safeRedirect;
      }
      return '/';
    }
    return true;
  }

  if (!authStore.isAuthenticated) {
    const safeRedirect = getSafeRelativePath(to.fullPath);
    if (safeRedirect && safeRedirect !== '/' && !safeRedirect.startsWith('/login')) {
      return {
        path: '/login',
        query: { redirect: safeRedirect },
      };
    }
    return { path: '/login' };
  }

  return true;
});

// Automatically recover once if a lazy-loaded route chunk is stale after a container redeploy
router.onError((error, to) => {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (/Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(msg)) {
    const key = 'et:chunk-reload';
    const last = sessionStorage.getItem(key);
    if (last !== to.fullPath) {
      sessionStorage.setItem(key, to.fullPath);
      window.location.assign(to.fullPath);
    }
  }
});

export default router;
