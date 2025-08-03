import { defineStore } from 'pinia';
import { User } from 'firebase/auth';
import { Ref, ref } from 'vue';
import { RouteRecordRaw } from 'vue-router';
import { auth, db, functions } from 'src/fb';
import { collection, getDocs, limit, orderBy, query, } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { logEvent, getAnalytics, setUserId } from 'firebase/analytics';
import { FewShotPromptResponseType, PromptRequestType, PromptUIType } from 'stores/prompts';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { FunctionProject } from 'src/types/function';
import { featuresRoutes } from 'src/router/routes';
import { APIHubble } from 'src/shared/api/hubble';
import { useChatStore } from './chat-store';
import { useDatabaseStore } from './database';
import { useAchievementStore } from './achievement';


const analytics = getAnalytics();

export enum SubscriptionLevel {
  Lite = 'lite',
  Standard = 'standard',
  Max = 'max',
  Infinite = 'infinite',
}

// https://stripe.com/docs/api/plans/object#plan_object-interval
// The frequency at which a subscription is billed.
type SubscriptionInterval = 'month' | 'year' | 'week' | 'day';

interface Period {
  start: number;
  end: number;
}

interface Subscription {
  interval: SubscriptionInterval;
  period: Period;
}

export type CreditInfoType = {
  total: number;
  remaining?: number;
  stripeInvoiceHistory?: any[];
  memberLevel?: number;
  memberLevelExpireAt?: Date;
  creditSource?: 'coinCounter' | 'local' | string;
  connectedProducts?: string[];
};

export interface State {
  user: User | null;
  subscriptions: Partial<Record<SubscriptionLevel, Subscription>>;
  credit: CreditInfoType;
  isIgnoreLocalStorage: boolean;
  loginDialogOpened: boolean;
  booster: number;
  hasShownCouponDialogThisSession: boolean;
  checkInDates: string[];
  todayBonus: number;
}

export const useUserStore = defineStore('user', {
  state: (): State => ({
    user: null,
    subscriptions: {},
    credit: { total: 20, remaining: 20, stripeInvoiceHistory: [] },
    isIgnoreLocalStorage: false,
    loginDialogOpened: false,
    booster: 1,
    hasShownCouponDialogThisSession: false,
    checkInDates: [],
    todayBonus: 0,
  }),

  getters: {
    isSubscriber: (state) => {
      return Object.keys(state.subscriptions).length > 0;
    }
  },

  actions: {
    setUser(userInfo: User) {
      this.user = userInfo;

      if (userInfo.uid) {
        setUserId(analytics, userInfo.uid);
      }
    },
    setIgnoreLocalStorage(isIgnore: boolean) {
      this.isIgnoreLocalStorage = isIgnore;
    },
    showAuthDialog() {
      if (this.user) {
        return;
      }
      this.loginDialogOpened = true;
    },

    async logout() {
      logEvent(analytics, 'logout');

      await auth.signOut();

      this.$reset();
      useChatStore().$reset();
      useDatabaseStore().$reset();

      if (this.router.currentRoute.value.meta.requiresAuth) {
        this.router.push('/');
      }
    },

    async loadCredits() {
      if (!this.user) {
        return;
      }

      const achievementStore = useAchievementStore();

      const fn = httpsCallable<object, CreditInfoType & { achievements?: string[] }>(functions, 'getCreditsAccount');

      const { data } = await fn();
      if (data.memberLevelExpireAt) {
        data.memberLevelExpireAt = new Date(data.memberLevelExpireAt);
      }

      let booster = 0;
      if (data) {
        this.credit = data;

        data.achievements?.forEach((achievementId) => {
          achievementStore.achieve(achievementId);
        });

        if (data.memberLevel) {
          if (data.memberLevel >= 99) {
            booster = 5;
          } else if (data.memberLevel >= 3) {
            booster = 5;
          } else if (data.memberLevel >= 2) {
            booster = 3;
          } else if (data.memberLevel >= 1) {
            booster = 2;
          }
        }


        for (const plan of Object.values(SubscriptionLevel)) {
          const validSubscriptions = this.credit.stripeInvoiceHistory?.filter(
            p => (p.lines.data[0].description as string).toLowerCase().includes(plan.toLowerCase())
              && p.lines.data[0].type === 'subscription'
              && p.status === 'paid'
              && p.lines.data[0].period.end > new Date().getTime() / 1000
          );

          if (validSubscriptions?.length) {
            switch (plan) {
              case SubscriptionLevel.Lite:
                booster = 2;
                break;
              case SubscriptionLevel.Standard:
                booster = 3;
                break;
              case SubscriptionLevel.Max:
                booster = 5;
                break;
              case SubscriptionLevel.Infinite:
                break;
              default:
                break;
            }

            this.subscriptions[plan] = {
              interval: validSubscriptions[0].lines.data[0].plan.interval as SubscriptionInterval,
              period: validSubscriptions[0].lines.data[0].period,
            };
          }
        }

        this.booster = booster === 0 ? 1 : booster;
      }

      if (this.credit.creditSource === 'coinCounter') {
        const client = new APIHubble();
        const toToken = await this.user.getIdToken();
        const { parsed: { data } } = await client.getAccountDetail(toToken);

        this.credit.connectedProducts = data.customer.map((item) => {
          return item.app;
        });
      }
    },

    async dailyCheckIn() {
      const fn = httpsCallable<
        { currentDate?: string; },
        { dates: string[]; bonusCredits: number; }
      >(functions, 'dailyCheckIn');

      fn({}).then((result) => {
        this.checkInDates = result.data.dates.map((d) => d.replaceAll('-', '/'));
        this.todayBonus = result.data.bonusCredits;
      }).catch((e) => {
        console.error(e);
      });
    },

    async getFirstLoveCoupon(callback: any) {
      try {
        const fn = httpsCallable(functions, 'generatePersonalPromoCode');
        const result = await fn();
        console.log(result, 'result');
        const d = result.data as { promoCode: string, expiresAt: number };
        // Have to save to userSettings(user the specific userId), or else it will be reset
        userSettings.value.couponCode = d.promoCode;
        userSettings.value.couponExpiresAt = d.expiresAt;
        userSettings.value.clickRedeem = false;
      } catch(error) {
        console.error('cant get coupon', error);
      } finally {
        callback();
      }
    }

  },
});

export type stepType = {
  selectModel?: string;
  selectAction?: string;
  draftRequest: PromptUIType;
  title?: string,
  caption?: string,
  icon?: string,
  isDone?: boolean,
  isOldStep?: boolean,
  activeStepId?: string;

};

export type UserLocalSettingType = {
  language: string;
  darkMode: boolean;
  updatedSettings: boolean;
  lastReadUpdate: string;
  createFromFloatingButton: boolean;
  isFirstUser: boolean;
  isShallowUser: boolean;
  isDeepUser: boolean;
  isProUser: boolean;
  numUsages: number;
  couponCode?: string;
  couponExpiresAt?: number;
  clickRedeem?: boolean;
  timeouts: { [key: string]: number; },

  arenaTimeout: number;
  numCountTimeouts: { [key: string]: number; };
  prompts: Ref<PromptUIType[]>;
  fewShotPrompts: Ref<FewShotPromptResponseType[]>;
  arenaPrompts: Ref<[PromptUIType[]]>;
  lastPromptSettings: Ref<PromptRequestType>;
  lastArenaModels: string[];
  previewSettings: { [key: string]: { [key: string]: number | string | boolean; }; };
  hasReadStep1: boolean;
  hasReadStep2: boolean;
  showPromptsAsTable: boolean;
  textPreviewStyle: string;
  imagePreviewStyle: string;
  stepHistory: Ref<stepType[]>;
  stepHistoryIndex: number;
  unreadNewFeatures: string[];
  promptServices: Ref<PromptServiceResponse[]>;
  promptServiceRunStatistics: number;
  projects: Ref<FunctionProject[]>;
  queries: Ref<Record<string, string[]>>;
  visibleColumnsPromptsTable: string[];
  autoCompleteCache: { [key: string]: string[]; };
  lastUnfinishedPrompt: string;
  lastUnfinishedArenaPrompt: string;
  sideDrawerFeatures: RouteRecordRaw[];
};

export const userSettings = ref<UserLocalSettingType>({
  lastUnfinishedPrompt: '',
  lastUnfinishedArenaPrompt: '',
  autoCompleteCache: {},
  language: 'en-US',
  darkMode: false,
  updatedSettings: false,
  lastReadUpdate: '0.0.0',
  createFromFloatingButton: false,
  numUsages: 0,
  arenaTimeout: 60,
  isFirstUser: false,
  isShallowUser: false,
  isDeepUser: false,
  isProUser: false,
  hasReadStep1: false,
  hasReadStep2: false,
  textPreviewStyle: 'chat',
  imagePreviewStyle: 'plain',
  stepHistoryIndex: 0,
  unreadNewFeatures: [],
  showPromptsAsTable: false,
  sideDrawerFeatures: featuresRoutes,
  visibleColumnsPromptsTable: ['createdAt', 'targetModel', 'prompt', 'features', 'promptOptimized1', 'promptOptimized2', 'promptOptimized3', 'promptOptimized4', 'previewBefore', 'previewAfter', 'previewAfter1', 'previewAfter2', 'previewAfter3', 'previewAfter4'],
  timeouts: {
    default: 20,
    dalle: 20,
    sd: 20,
    chatgpt: 20,
    'text-davinci-003': 20,
    midjourney: 20,
    lexica: 20,
    kandinsky: 20,
    'gpt-4': 20,
    'claude': 20,
    'cogenerate': 20,
    'stablelm-tuned-alpha-7b': 20,
    jinachat: 20,
    'claude-2': 20,
    'ernie-bot-turbo': 20,
    'llama-2-70b-chat': 60,
  },
  numCountTimeouts: {
    default: 0,
    dalle: 0,
    sd: 0,
    chatgpt: 0,
    'text-davinci-003': 0,
    midjourney: 0,
    lexica: 0,
    'gpt-4': 0,
    'claude': 0,
    kandinsky: 0,
    cogenerate: 0,
    'stablelm-tuned-alpha-7b': 0,
    jinachat: 0,
    'claude-2': 0,
    'ernie-bot-turbo': 0,
    'llama-2-70b-chat': 0,
  },
  prompts: ref<PromptUIType[]>([]),
  stepHistory: ref<stepType[]>([]),
  arenaPrompts: ref<[PromptUIType[]]>([[]]),
  fewShotPrompts: ref<FewShotPromptResponseType[]>([]),
  lastArenaModels: ['gpt-4', 'chatgpt', 'claude', 'jinachat', 'cogenerate', 'text-davinci-003'],
  lastPromptSettings: ref<PromptRequestType>({
    prompt: '',
    features: ['preview', 'variable_subs', 'always_en', 'no_spam', 'autocomplete'],
    iterations: 1,
    resultCount: 2,
    targetModel: 'chatgpt',
    uiLanguage: 'en',
    targetLanguage: '',
  } as PromptRequestType),
  previewSettings: {
    jinachat: {
      temperature: 0.5,
      max_tokens: 500,
      top_p: 1,
      frequency_penalty: 0.5,
      presence_penalty: 0,
      stream: true,
    },
    chatgpt: {
      temperature: 0.5,
      max_tokens: 500,
      top_p: 1,
      frequency_penalty: 0.5,
      presence_penalty: 0,
      stream: true,
    },
    'text-davinci-003': {
      temperature: 0.5,
      max_tokens: 500,
      top_p: 1,
      frequency_penalty: 0.5,
      presence_penalty: 0,
      stream: true,
    },
    'gpt-4': {
      temperature: 0.5,
      max_tokens: 500,
      top_p: 1,
      frequency_penalty: 0.5,
      presence_penalty: 0,
      stream: true,
    },
    'claude': {
      temperature: 0.5,
      max_tokens_to_sample: 500,
      top_p: -1,
      stream: true,
    },
    'claude-2': {
      temperature: 0.5,
      max_tokens_to_sample: 500,
      top_p: -1,
      stream: true,
    },
    'ernie-bot-turbo': {
      temperature: 0.95,
      top_p: 0.8,
    },
    'llama-2-70b-chat': {
      temperature: 0.5,
      top_p: 1,
    },
    'llama-2-13b-chat': {
      temperature: 0.5,
      top_p: 1,
    },
    'llama-2-7b-chat': {
      temperature: 0.5,
      top_p: 1,
    },
    cogenerate: {
      max_tokens: 500,
      temperature: 0.5,
      k: 0,
      p: 0.75,
    },
    dalle: {
      size: '512x512',
    },
    sd: {
      width: 512,
      height: 512,
      cfgScale: 13,
      steps: 25,
    },
    sdxl: {
      width: 1024,
      height: 1024,
      num_inference_steps: 50,
    },
    'sdxl-emoji': {
      width: 1024,
      height: 1024,
      num_inference_steps: 50,
    },
    midjourney: {
      width: 512,
      height: 512,
      guidance_scale: 8,
    },
    lexica: {
      image_quality: 'md2',
    },
    kandinsky: {
      width: 512,
      height: 512,
      num_inference_steps: 75,
      num_inference_steps_prior: 25,
    },
    'stablelm-tuned-alpha-7b': {
      max_tokens: 1000,
      temperature: 0.5,
      top_p: 1,
      repetition_penalty: 1.2,
    }
  },
  promptServices: ref<PromptServiceResponse[]>([]),
  promptServiceRunStatistics: 0,
  projects: ref<FunctionProject[]>([]),
  queries: ref<Record<string, string[]>>({}),
});

export const defaultUserSettings = { ...userSettings.value };

export async function loadThreads(iLimit = 20, iOffset = 0) {
  if (!auth.currentUser) {
    return;
  }

  const decisionsRef = collection(db, 'users', auth.currentUser.uid, 'prompts');
  let q;
  if (userSettings.value.prompts.length < 10) {
    q = query(decisionsRef, orderBy('createdAt', 'desc'),);
  } else {
    q = query(decisionsRef, orderBy('createdAt', 'desc'), limit(iLimit),);
  }
  const querySnapshot = await getDocs(q);

  const threads = [] as PromptUIType[];
  querySnapshot.forEach((doc) => {
    const data = doc.data() as PromptUIType;
    const localDoc = userSettings.value.prompts.find(item => item.id === doc.id);
    threads.push({
      ...data, id: doc.id, isBusy: false,
      timeElapsed: localDoc?.timeElapsed || 0,
    });
  });

  if (threads.length > 0) {
    userSettings.value.prompts.forEach(item => {
      if (!threads.some(i => i.id === item.id) && !item.isBusy && !item.error && item.promptOptimized) {
        threads.push(item);
      }
    });
    userSettings.value.prompts = threads.sort((a, b) => {
      let aDate = a.createdAt;
      let bDate = b.createdAt;
      if (typeof (a.createdAt) !== 'number') {
        aDate = a.createdAt.seconds * 1000;
      }
      if (typeof (b.createdAt) !== 'number') {
        bDate = b.createdAt.seconds * 1000;
      }
      return bDate - aDate;
    });
  }
}

export function saveUserSettings($q: any) {
  if (!auth.currentUser) {
    return;
  }
  const userStore = useUserStore();
  try {
    $q.localStorage.set(auth.currentUser.uid, userSettings.value);
    userStore.setIgnoreLocalStorage(false);
  } catch {
    userStore.setIgnoreLocalStorage(true);
  }
}


export function loadUserSettings($q: any, locale?: any) {
  if (!auth.currentUser) {
    return;
  }
  const v = $q.localStorage.getItem(auth.currentUser.uid) as UserLocalSettingType;
  if (v) {
    Object.assign(userSettings.value, v);
  }
  for (const key of Object.keys(defaultUserSettings.previewSettings)) {
    if (!userSettings.value.previewSettings[key]) {
      userSettings.value.previewSettings[key] = { ...defaultUserSettings.previewSettings[key] };
    }
  }
  if (locale) {
    if (!v) {
      userSettings.value.language = $q.lang.getLocale();
    }
    if (userSettings.value.language.startsWith('en')) {
      userSettings.value.language = 'en-US';
    }
    locale.value = userSettings.value.language;

    try {
      const langList = import.meta.glob('../../node_modules/quasar/lang/*.mjs');
      langList[`../../node_modules/quasar/lang/${userSettings.value.language}.mjs`]().then(lang => {
        $q.lang.set(lang.default);
      });
    } catch (err) {
      console.log(err);
      userSettings.value.language = 'en';
      locale.value = userSettings.value.language;
      // Requested Quasar Language Pack does not exist,
      // let's not break the app, so catching error
    }
  }
  // userSettings.value.prompts = userSettings.value.prompts.filter(item => !item.isBusy && !item.error);
}

export function resetUserSettings() {
  Object.assign(userSettings.value, defaultUserSettings);
}

export const isBusyPrompts = ref(false);
export const isBusyStreamline = ref(false);
export const isBusyServices = ref(false);
export const isBusyBilling = ref(false);
export const isBusyArena = ref(false);
export const isBusyFunctions = ref(false);
export const isBusyDatabase = ref(false);


export async function deleteUserAccount() {
  const fn = httpsCallable(functions, 'deleteUser');
  await fn();
}

export function loadPromptServices() {
  userSettings.value.promptServices = userSettings.value.promptServices.filter(x => x !== undefined && x !== null);

  // connectFunctionsEmulator(functions, "localhost", 5001);
  const fn = httpsCallable(functions, 'listMyPromptAAS', { timeout: 240 * 1000 });
  return fn({
    sort: '-createdAt',
    pageSize: 2000,
  })
    .then((result) => {
      const data: any = result.data;
      userSettings.value.promptServices = data.data;
      userSettings.value.promptServiceRunStatistics = data.meta.totalRuns || 0;
      return data.data;
    })
    .catch((error) => {
      console.log(error);
    });
}

export function addNewFeatureToSidebar() {
  // retire old feature that is not in the new version
  userSettings.value.sideDrawerFeatures = userSettings.value.sideDrawerFeatures.filter((route) => {
    return featuresRoutes.find(x => x.meta?.title === route.meta?.title);
  });

  // add new feature introduced by the new version
  featuresRoutes.forEach((route) => {
    if (!userSettings.value.sideDrawerFeatures.find(x => x.meta?.title === route.meta?.title)) {
      // a new feature that is not in the localstorage's sidebar
      userSettings.value.sideDrawerFeatures.push(route);
    }
  });
}
