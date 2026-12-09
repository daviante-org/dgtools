import type { RouteRecordRaw } from 'vue-router';

const demoPages = import.meta.glob('../*/*.demo.vue');

export const demoRoutes: RouteRecordRaw[] = Object.keys(demoPages).map((demoComponentPath) => {
  const [, , fileName] = demoComponentPath.split('/');
  const demoComponentName = fileName.split('.').shift() ?? 'demo';

  return {
    path: demoComponentName,
    name: demoComponentName,
    component: demoPages[demoComponentPath],
  };
});

export const routes: RouteRecordRaw[] = [
  {
    path: '/c-lib',
    name: 'c-lib',
    children: [
      {
        path: '',
        name: 'c-lib-index',
        component: () => import('./demo-home.page.vue'),
      },
      ...demoRoutes,
    ],
    component: () => import('./demo-wrapper.vue'),
  },
];
