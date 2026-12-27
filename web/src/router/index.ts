import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@peigexing/auth-kit/vue';

const router = createRouter({
  // 线上部署在子路径 /jz/：构建时 VITE_BASE=/jz/，import.meta.env.BASE_URL 即 /jz/
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(_to, _from, saved) {
    return saved || { top: 0 };
  },
  routes: [
    { path: '/', name: 'feed', component: () => import('@/views/FeedView.vue'), meta: { nav: 'feed' } },
    {
      path: '/ledger',
      name: 'ledger',
      component: () => import('@/views/LedgerView.vue'),
      meta: { nav: 'ledger', sub: 'detail' },
    },
    {
      path: '/stats',
      name: 'stats',
      component: () => import('@/views/StatsView.vue'),
      meta: { nav: 'ledger', sub: 'stats' },
    },
    {
      path: '/budgets',
      name: 'budgets',
      component: () => import('@/views/BudgetsView.vue'),
      meta: { nav: 'ledger', sub: 'budgets' },
    },
    {
      path: '/messages',
      name: 'messages',
      component: () => import('@/views/MessagesView.vue'),
      meta: { nav: 'messages', auth: true },
    },
    {
      path: '/messages/:id',
      name: 'message-thread',
      component: () => import('@/views/MessageThreadView.vue'),
      meta: { nav: 'messages', auth: true },
    },
    { path: '/me', name: 'me', component: () => import('@/views/MeView.vue'), meta: { nav: 'me' } },
    {
      path: '/accounts',
      name: 'accounts',
      component: () => import('@/views/AccountsView.vue'),
      meta: { nav: 'me' },
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('@/views/CategoriesView.vue'),
      meta: { nav: 'me' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  if (to.meta.auth) {
    try {
      const auth = useAuthStore();
      if (!auth.user && !auth.sheetOpen) auth.openLogin();
    } catch {
      /* pinia 尚未激活时忽略 */
    }
  }
  return true;
});

export default router;
