import { RouteRecordRaw } from 'vue-router';

import { affiliateLinkAccess } from '../utils/affiliate';
import { auth } from '../fb';
import featureToggle from '../featureToggle';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    requiresAuth?: boolean;
    icon?: string;
    category?: string;
    visible?: boolean;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      {
        name: 'landing',
        path: '',
        component: () => import('pages/LandingPage.vue'),
      },
      {
        name: 'home',
        path: '/home',
        component: () => import('pages/HomePage.vue'),
        meta: {
          requiresAuth: true,
        },
      },
      {
        name: 'share',
        path: '/share',
        component: () => import('pages/SharePage.vue'),
        meta: {
          requiresAuth: false,
          title: 'Share',
          description: 'Shared prompts with your friends and colleagues.',
        },
      },
      {
        name: 'prompts',
        path: '/prompts',
        component: () => import('pages/PromptsPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Prompts',
          icon: 'app_registration',
          category: 'features',
          visible: true,
        },
      },
      {
        name: 'streamline',
        path: '/streamline',
        component: () => import('pages/StreamlinePage.vue'),
        meta: {
          requiresAuth: true,
          title: 'streamline',
          icon: 'account_tree',
          category: 'features',
          visible: true,
        },
      },

      {
        name: 'fewshot',
        path: '/fewshot',
        component: () => import('pages/FewShotPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'fewshot_prompt',
          icon: 'category',
          category: 'features',
          visible: true,
        },
      },
      {
        name: 'databases',
        path: '/databases',
        component: () => import('pages/DatabasePage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Databases',
          icon: 'mdi-database-outline',
          category: 'features',
          visible: true,
        }
      },
      {
        name: 'template',
        path: '/services',
        component: () => import('pages/ServicesPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Prompt_as_service',
          icon: 'webhook',
          category: 'features',
          visible: true,
        },
      },
      {
        name: 'functions',
        path: '/functions',
        component: () => import('pages/FunctionsPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'functions',
          icon: 'mdi-function-variant',
          category: 'features',
          visible: true,
        },
      },
      {
        name: 'arena',
        path: '/arena',
        component: () => import('pages/PlaygroundPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'arena',
          icon: 'stadium',
          category: 'features',
          visible: true,
        },
      },
      {
        name: 'chat',
        path: '/chat',
        component: () => import('pages/ChatPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Chat',
          icon: 'question_answer',
          category: 'features',
          visible: true,
        }
      },
      {
        name: 'templates',
        path: '/templates',
        component: () => import('pages/TemplatesPage.vue'),
        meta: {
          requiresAuth: false,
          title: 'Templates',
          icon: 'web',
          category: 'features',
          visible: true,
        }
      },
      {
        name: 'dashboard',
        path: '/dashboard',
        component: () => import('pages/DashboardPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Dashboard',
          icon: 'dashboard',
          category: 'features',
          visible: true,
        }
      },
      {
        name: 'project',
        path: '/project/:id?',
        component: () => import('pages/ProjectPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Project',
          icon: 'code',
          category: 'features',
          visible: false,
        }
      },
      {
        name: 'settings',
        path: '/settings',
        component: () => import('pages/SettingsPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Settings',
          icon: 'tune',
          category: 'config',
          visible: true,
        },
      },
      {
        name: 'api',
        path: '/api',
        component: () => import('pages/ApiPage.vue'),
        meta: {
          requiresAuth: false,
          title: 'api',
          icon: 'api',
          category: 'config',
          visible: true,
        },
      },
      {
        name: 'billing',
        path: '/billing',
        component: () => import('pages/BillingPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Billing',
          icon: 'person',
          category: 'config',
          visible: true,
        },
      },
      {
        name: 'affiliate',
        path: '/a/:affiliateId',
        beforeEnter: (to, from, next) => {
          console.log('affiliate', to.params.affiliateId);
          if (to.params.affiliateId) {
            localStorage.setItem(
              'affiliateId',
              to.params.affiliateId as string
            );
            affiliateLinkAccess(to.params.affiliateId as string).catch(
              console.error
            );
          }
          if (auth.currentUser) {
            next('/billing');
          } else {
            next('/');
          }
        },
        component: () => import('pages/BillingPage.vue'),
        meta: {
          requiresAuth: false,
        },
      },
      {
        name: 'help',
        path: '/help',
        component: () => import('pages/HelpPage.vue'),
        meta: {
          requiresAuth: true,
          title: 'Help',
          icon: 'help_center',
          category: 'config',
          visible: true,
        },
      },
      // {
      //   name: 'affiliate-program',
      //   path: '/affiliate',
      //   component: () => import('pages/AffiliatePage.vue'),
      //   meta: {
      //     requiresAuth: false,
      //     title: 'join_affiliate_program',
      //     icon: 'diversity_1',
      //     category: 'config',
      //     visible: true,
      //   }
      // },
    ],
  },
  {
    name: 'connect',
    path: '/connect',
    component: () => import('src/shared/pages/connect/ConnectPage.vue'),
  }
];

// Always leave this as last one to catch all
routes.push({
  path: '/:catchAll(.*)*',
  component: () => import('layouts/MainLayout.vue'),
  children: [
    {
      path: '',
      component: () => import('pages/LandingPage.vue'),
    },
  ],
});

export default routes;
export const featuresRoutes = routes[0].children?.filter(
  (route) => route.meta?.category === 'features'
) ?? [];
export const configsRoutes = routes[0].children?.filter(
  (route) => route.meta?.category === 'config'
) ?? [];
