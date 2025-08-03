<template>
  <q-layout view="hHh lpr fFf">
    <q-header class="sticky-header" :class="{'header-footer-blur': true, '': $q.dark.isActive,
  'text-dark': !$q.dark.isActive}" height-hint="98">
      <q-bar class="q-electron-drag" v-if="$q.platform.is.electron">
        <q-btn dense flat round icon="lens" size="8.5px" color="mac-close" @click="closeApp"/>
        <q-btn dense flat round icon="lens" size="8.5px" color="mac-min" @click="minimize"/>
        <q-btn dense flat round icon="lens" size="8.5px" color="mac-max" @click="toggleMaximize"/>
        <div class="col text-center my-font non-selectable">
          <q-icon :name="$q.dark.isActive?'PromptPerfect-dark.svg':'PromptPerfect-light.svg'"/>
        </div>
        <q-space/>
        <q-toggle toggle-indeterminate
                  indeterminate-value="auto" v-model="darkMode"
                  checked-icon="dark_mode"
                  unchecked-icon="light_mode"
                  indeterminate-icon="brightness_6"
        >
          <q-tooltip>{{ $t("light_dark_mode") }}</q-tooltip>
        </q-toggle>
        <q-btn dense flat :label="user ? '': $t('login')" :icon="user ? 'logout': 'login'"
               @click="userManagement">
          <span v-if="user">
            <q-avatar v-if="user.photoURL" size="sm" round class="q-ml-sm">
              <img :src="user.photoURL" referrerpolicy="no-referrer"
                   :alt="user.displayName || user.email">
            </q-avatar>
            <span v-else class="text-caption text-lowercase">{{
                user.displayName || user.email
              }}</span>
            <q-tooltip>{{ $t("logout") }}</q-tooltip>
          </span>

        </q-btn>

      </q-bar>
      <q-toolbar class="dribbble-header">
        <!-- Logo -->
        <q-btn flat no-caps class="dribbble-logo" @click="toggleDrawer">
          <img :src="$q.dark.isActive?'PromptPerfect-dark.svg':'PromptPerfect-light.svg'" 
               style="height: 24px" alt="PromptPerfect">
        </q-btn>
        
        <!-- Sleek Navigation Tabs -->
        <div class="sleek-nav" v-if="user">
          <q-btn flat no-caps class="nav-tab" :class="{ active: $route.path.includes('/templates') }" to="/templates">
            Templates
          </q-btn>
          <q-btn flat no-caps class="nav-tab" :class="{ active: $route.path.includes('/dashboard') }" to="/dashboard">
            Dashboard
          </q-btn>
          <q-btn flat no-caps class="nav-tab" :class="{ active: $route.path.includes('/prompts') }" to="/prompts">
            Prompts
          </q-btn>
          <q-btn flat no-caps class="nav-tab" :class="{ active: $route.path.includes('/functions') }" to="/functions">
            Functions
          </q-btn>
        </div>
        
        <q-space />
        
        <!-- Central Search (Conditional) -->
        <transition name="search-fade">
          <div v-if="showHeaderSearch" class="dribbble-search">
            <q-input
              v-model="searchQuery"
              placeholder="What are you looking for?"
              borderless
              dense
              class="search-field"
            >
              <template v-slot:prepend>
                <q-icon name="search" color="grey-6" size="18px" />
              </template>
            </q-input>
            <q-btn round dense unelevated color="pink" class="search-btn">
              <q-icon name="search" color="white" size="16px" />
            </q-btn>
          </div>
        </transition>
        
        <q-space />
        
        <!-- Right Actions -->
        <div class="right-actions">
          <template v-if="!user">
            <!-- Sign Up Button -->
            <q-btn 
              unelevated 
              rounded 
              color="dark" 
              text-color="white"
              label="Sign up"
              @click="userManagement"
              class="signup-btn"
            />
          </template>
          <template v-else>
            <!-- Bookmark Icon -->
            <q-btn flat round dense class="action-btn">
              <q-icon name="bookmark_border" size="20px" />
            </q-btn>
            
            <!-- Theme Switcher -->
            <q-btn flat round dense class="action-btn theme-switcher" @click="toggleTheme">
              <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" size="20px" />
              <q-tooltip>{{ $t("light_dark_mode") }}</q-tooltip>
            </q-btn>
            
            <!-- Upgrade to Pro Button -->
            <q-btn 
              v-if="!isSubscriber"
              unelevated 
              rounded 
              color="dark" 
              text-color="white"
              label="Reactivate Pro"
              to="/billing"
              class="pro-btn"
            />
            
            <!-- User Avatar with Dropdown -->
            <q-btn-dropdown flat round dense class="user-avatar">
              <template v-slot:label>
                <q-avatar size="32px">
                  <img v-if="user.photoURL" :src="user.photoURL" referrerpolicy="no-referrer"
                       :alt="user.displayName || user.email">
                  <q-icon v-else name="person" size="18px" />
                </q-avatar>
              </template>
              
              <q-list class="user-dropdown elegant-dropdown">
                <!-- User Info -->
                <q-item class="user-info-item">
                  <q-item-section avatar>
                    <q-avatar size="44px" class="elegant-avatar">
                      <img v-if="user.photoURL" :src="user.photoURL" referrerpolicy="no-referrer"
                           :alt="userDisplayName">
                      <q-icon v-else name="person" size="22px" />
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="elegant-name">{{ userDisplayName }}</q-item-label>
                    <q-item-label class="elegant-email">{{ user.email }}</q-item-label>
                  </q-item-section>
                </q-item>
                
                <q-separator />
                
                <!-- Theme Toggle -->
                <q-item clickable @click="toggleTheme" class="elegant-menu-item">
                  <q-item-section avatar>
                    <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" class="elegant-icon" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="elegant-label">{{ $t("light_dark_mode_v1") }}</q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-toggle 
                      :model-value="$q.dark.isActive"
                      @update:model-value="toggleTheme"
                      color="primary"
                      size="sm"
                      class="elegant-toggle"
                    />
                  </q-item-section>
                </q-item>
                
                <!-- Navigation Items from Sidebar -->
                <q-item v-for="item in configsRoutes.filter(r => r.meta?.visible)" :key="item.name" 
                        clickable :to="item.path" class="elegant-menu-item">
                  <q-item-section avatar>
                    <q-icon :name="item.meta?.icon" class="elegant-icon" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="elegant-label">{{ $t(item.meta?.title || '') }}</q-item-label>
                  </q-item-section>
                </q-item>
                
                <!-- Discord Link -->
                <q-item clickable href="https://discord.gg/VCnHuGtGks" target="_blank" class="elegant-menu-item">
                  <q-item-section avatar>
                    <q-icon name="fa-brands fa-discord" class="elegant-icon" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="elegant-label">{{ $t("join_discord_v4") }}</q-item-label>
                  </q-item-section>
                </q-item>
                
                <q-separator />
                
                <!-- Logout -->
                <q-item clickable @click="userManagement" class="elegant-menu-item logout-item">
                  <q-item-section avatar>
                    <q-icon name="logout" class="elegant-icon" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="elegant-label">{{ $t('logout') }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-btn-dropdown>
          </template>
        </div>
      </q-toolbar>

      <q-tabs inline-label align="left" v-if="user && $q.screen.lt.md">

        <q-route-tab
          v-for="item in [...desktopRoutes, ...configsRoutes]"
          :key="item.name"
          :to="item.path"
          :label="item.meta?.title ? $t(item.meta?.title) : ''"
          :icon="item.meta?.icon"
          active-class="text-primary"
          no-caps
          exact
          replace
          :alert="(item.path === '/billing' && !isSubscriber && hasActiveCoupon)"
        />

      </q-tabs>
    </q-header>
    <q-footer
      v-if="!user" reveal bordered :class="{'header-footer-blur': true, '': $q.dark.isActive,
  'text-dark': !$q.dark.isActive}">


      <div class="row items-center justify-between q-ma-sm">
        <div class="col"></div>
        <div class="col">
          <q-toolbar-title class="text-center">
            <a href="https://jina.ai" target="_blank">
              <img :src="$q.dark.isActive? 'jina-ai-light.svg': 'jina-ai-color.svg'" style="height: 24px"
                   alt="Jina AI company logo">
            </a>
          </q-toolbar-title>
        </div>
        <div class="col text-right text-caption">{{ t("Copyright") }} &copy; 2020-{{ new Date().getFullYear() }} Jina AI
          GmbH
        </div>
      </div>
    </q-footer>
    <q-page-container>
      <router-view/>
    </q-page-container>

    <q-dialog v-model="loginDialogOpened">
      <AuthComponent
        :auth="auth"
        :custom-params="{
          app: 'promptperfect',
          provider: 'wechat-promptperfect',
        }"
        :transparent-background="false"
        @on-event="onEvent"
      ></AuthComponent>
    </q-dialog>
  </q-layout>
</template>

<script setup lang="ts">
import {computed, ref, watch, nextTick, inject} from 'vue';
import {getCssVar, setCssVar, useMeta, useQuasar} from 'quasar';
import {auth} from 'src/fb';
import {
  userSettings,
  isBusyBilling,
  resetUserSettings,
  loadUserSettings,
  useUserStore,
  addNewFeatureToSidebar
} from 'src/stores/user-store';
import {useRoute, useRouter} from 'vue-router';
import {configsRoutes} from 'src/router/routes';
import {useI18n} from 'vue-i18n';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {defaultLanguage} from '../i18n';
import {storeToRefs} from 'pinia';
import {scrollToAuthSection} from 'src/shared/utils';
import AuthComponent from 'src/shared/components/auth/AuthComponent.vue';
import DrawerItemComponent from 'components/DrawerItemComponent.vue';

const {t, locale, availableLocales} = useI18n({useScope: 'global'});
const localeOptions = ref([
  {value: 'en-US', label: 'English'},
  {value: 'de', label: 'Deutsch'},
  {value: 'es', label: 'Español'},
  {value: 'fr', label: 'Français'},
  {value: 'it', label: 'Italiano'},
  {value: 'ja', label: '日本語'},
  {value: 'ko', label: '한국어'},
  {value: 'zh-CN', label: '简体中文'},
  {value: 'zh-TW', label: '繁體中文'},
  {value: 'ru', label: 'Русский'},
  {value: 'mn', label: 'Монгол'},
])

const router = useRouter();
const route = useRoute();

const userStore = useUserStore()
const drawer = ref(false);
const miniState = ref(true);
const searchQuery = ref('');
const showHeaderSearch = ref(false);

// Global state for header search visibility
if (typeof window !== 'undefined') {
  (window as any).setHeaderSearchVisibility = (visible: boolean) => {
    showHeaderSearch.value = visible;
  };
}

const {user, loginDialogOpened, isSubscriber} = storeToRefs(userStore)


const $q = useQuasar();
const accent_color = getCssVar('accent')
const primary_color = getCssVar('primary')
const darkMode = ref(null)

const analytics = getAnalytics();


function toggleDrawer() {
  drawer.value = !drawer.value;
  if (!user.value) {
    router.push({path: '/'});
  }
}

function toggleTheme() {
  if (darkMode.value === true) {
    darkMode.value = false;
  } else if (darkMode.value === false) {
    darkMode.value = 'auto';
  } else {
    darkMode.value = true;
  }
}

function userManagement() {
  if (user.value) {
    $q.dialog({
      title: t('confirm'),
      message: t('logout_question'),
      options: {
        type: 'checkbox',
        model: [],
        items: [
          {label: t('delete_all_localstorage'), value: 'clearAll'},
        ]
      },
      cancel: true,
      persistent: true
    }).onOk(async (data) => {
      const uid = user.value?.uid;

      await userStore.logout();
      $q.localStorage.remove('affiliateId');
      if (uid && data.length === 1 && data[0] === 'clearAll') {
        $q.localStorage.remove(uid);
      }
      resetUserSettings();
    })
  } else {
    if (route.path === '/') {
      scrollToAuthSection();
      return;
    }
    userStore.showAuthDialog();
  }
}

function minimize() {
  if (process.env.MODE === 'electron') {
    window.myWindowAPI.minimize()
  }
}

function toggleMaximize() {
  if (process.env.MODE === 'electron') {
    window.myWindowAPI.toggleMaximize()
  }
}

function closeApp() {
  if (process.env.MODE === 'electron') {
    window.myWindowAPI.close()
  }
}

async function clearAllData(): Promise<void> {
  // Clear localStorage
  localStorage.clear();

  // Clear cookies
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name] = cookie.split('=');
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  }

  // Unregister service workers
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
    }
  }

  // Clear Cache API
  if ('caches' in window) {
    const cacheNames = await caches.keys();
    for (const cacheName of cacheNames) {
      await caches.delete(cacheName);
    }
  }
}

const userDisplayName = computed(() => {
  if (user.value) {
    return user.value.displayName || user.value.email || user.value.uid;
  }
  return '';
})

async function repairClient() {
  $q.dialog({
    title: t('confirm'),
    message: t('repair_client_question1'),
    cancel: true,
    persistent: true
  }).onOk(() => {
    clearAllData().then(() => {
      $q.notify({
        message: t('repair_client_success'),
        color: 'positive',
      });
      logEvent(analytics, 'PP_repair_client');
    }).catch((error) => {
      $q.notify({
        message: t('repair_client_error'),
        caption: error,
        color: 'negative',
      });
    });
  })
}

const desktopRoutes = computed(() => {
  return userSettings.value.sideDrawerFeatures.filter((route) => route.meta?.visible);
})

const onEvent = (event: { status: string }) => {
  if (event.status === 'success') {
    loginDialogOpened.value = false;
  }
}

// Watch router and see if there is language as first pathname, if so, we should set locale to that language
watch(router.currentRoute, (to) => {
  const browserLocale = $q.lang.getLocale() ?? defaultLanguage;

  nextTick(() => {
    if (!user.value) {
      // Respect language setting in url
      if (to.path.split('/')[1] && availableLocales.includes(to.path.split('/')[1])) {
        locale.value = to.path.split('/')[1]
      } else if (availableLocales.includes(browserLocale)) {
        locale.value = browserLocale
      } else {
        locale.value = defaultLanguage
      }
    } else {
      loadUserSettings($q, locale);
      addNewFeatureToSidebar();
    }
  })
}, {immediate: true})


watch(darkMode, (val) => {
  $q.dark.set(val);
  $q.cookies.set('darkMode', val);

  if ($q.dark.isActive) {
    useMeta({
      meta: {
        myKey: {name: 'theme-color', content: accent_color}
      }
    })
    setCssVar('primary', '#B894F6')
    $q.addressbarColor.set(accent_color)
  } else {
    useMeta({
      meta: {
        myKey: {name: 'theme-color', content: primary_color}
      }
    })
    setCssVar('primary', '#6200EE')
    $q.addressbarColor.set(primary_color)
  }
});


if ($q.cookies.get('darkMode') === 'true') {
  darkMode.value = true
} else if ($q.cookies.get('darkMode') === 'false') {
  darkMode.value = false
} else {
  darkMode.value = 'auto'
}

const hasActiveCoupon = computed(() => {
  if (userSettings.value.couponExpiresAt && new Date(userSettings.value.couponExpiresAt * 1000).getTime() > Date.now()) {
    return true;
  }

  return false;
})
</script>

<style lang="scss">

// Sticky Header
.sticky-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: all 0.3s ease;
}

// Minimalist Header Styles
.dribbble-header {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  padding: 0 32px;
  min-height: 56px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  
  .body--dark & {
    background: rgba(28, 28, 30, 0.8);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
}

// Search Fade Transition
.search-fade-enter-active,
.search-fade-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.search-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

.search-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

.search-fade-enter-to,
.search-fade-leave-from {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.dribbble-logo {
  margin-right: 24px;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(0, 0, 0, 0.04);
    
    .body--dark & {
      background: rgba(255, 255, 255, 0.06);
    }
  }
  
  img {
    height: 24px;
  }
}

.sleek-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 32px;
  
  .nav-tab {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    padding: 12px 18px;
    color: #8e8e93;
    font-weight: 400;
    font-size: 15px;
    border-radius: 0;
    transition: all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    letter-spacing: -0.005em;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    min-width: auto;
    position: relative;
    background: transparent;
    
    &:hover {
      color: #424245;
      
      .body--dark & {
        color: #d1d1d6;
      }
    }
    
    &.active {
      color: #1d1d1f;
      font-weight: 590;
      
      .body--dark & {
        color: #f5f5f7;
      }
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 24px;
        height: 1px;
        background: #1d1d1f;
        
        .body--dark & {
          background: #f5f5f7;
        }
      }
    }
    
    .body--dark & {
      color: #a1a1a6;
    }
  }
}

.dribbble-search {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(28px) saturate(200%);
  -webkit-backdrop-filter: blur(28px) saturate(200%);
  border-radius: 28px;
  padding: 4px 4px 4px 20px;
  width: 380px;
  border: 1.5px solid rgba(255, 255, 255, 0.3);
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 12px 40px rgba(0, 0, 0, 0.03),
    0 1px 2px rgba(0, 0, 0, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    inset 0 -1px 0 rgba(0, 0, 0, 0.02);
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, 
      rgba(255, 255, 255, 0.1) 0%, 
      rgba(255, 255, 255, 0.05) 50%, 
      rgba(255, 255, 255, 0.1) 100%);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  
  &:hover {
    background: rgba(255, 255, 255, 0.98);
    backdrop-filter: blur(32px) saturate(220%);
    -webkit-backdrop-filter: blur(32px) saturate(220%);
    border-color: rgba(0, 122, 255, 0.2);
    box-shadow: 
      0 4px 16px rgba(0, 0, 0, 0.06),
      0 20px 64px rgba(0, 0, 0, 0.04),
      0 2px 4px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.8),
      inset 0 -1px 0 rgba(0, 0, 0, 0.03);
    transform: translateY(-1px) scale(1.005);
    
    &::before {
      opacity: 1;
    }
  }
  
  &:focus-within {
    background: rgba(255, 255, 255, 1);
    backdrop-filter: blur(36px) saturate(250%);
    -webkit-backdrop-filter: blur(36px) saturate(250%);
    border-color: rgba(0, 122, 255, 0.4);
    box-shadow: 
      0 0 0 4px rgba(0, 122, 255, 0.12),
      0 8px 24px rgba(0, 122, 255, 0.08),
      0 32px 80px rgba(0, 122, 255, 0.04),
      0 4px 8px rgba(0, 0, 0, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
    transform: translateY(1px) scale(1.01);
    
    &::before {
      opacity: 0.7;
      background: linear-gradient(135deg, 
        rgba(0, 122, 255, 0.05) 0%, 
        rgba(0, 122, 255, 0.02) 50%, 
        rgba(0, 122, 255, 0.05) 100%);
    }
  }
  
  .body--dark & {
    background: rgba(28, 28, 30, 0.92);
    border-color: rgba(84, 84, 88, 0.5);
    box-shadow: 
      0 2px 8px rgba(0, 0, 0, 0.3),
      0 12px 40px rgba(0, 0, 0, 0.2),
      0 1px 2px rgba(0, 0, 0, 0.4),
      inset 0 1px 0 rgba(255, 255, 255, 0.1),
      inset 0 -1px 0 rgba(0, 0, 0, 0.3);
    
    &::before {
      background: linear-gradient(135deg, 
        rgba(255, 255, 255, 0.05) 0%, 
        rgba(255, 255, 255, 0.02) 50%, 
        rgba(255, 255, 255, 0.05) 100%);
    }
    
    &:hover {
      background: rgba(28, 28, 30, 0.95);
      backdrop-filter: blur(32px) saturate(180%);
      -webkit-backdrop-filter: blur(32px) saturate(180%);
      border-color: rgba(10, 132, 255, 0.4);
      box-shadow: 
        0 4px 16px rgba(0, 0, 0, 0.4),
        0 20px 64px rgba(0, 0, 0, 0.3),
        0 2px 4px rgba(0, 0, 0, 0.5),
        inset 0 1px 0 rgba(255, 255, 255, 0.15),
        inset 0 -1px 0 rgba(0, 0, 0, 0.4);
    }
    
    &:focus-within {
      background: rgba(28, 28, 30, 0.98);
      border-color: rgba(10, 132, 255, 0.6);
      box-shadow: 
        0 0 0 4px rgba(10, 132, 255, 0.2),
        0 8px 24px rgba(10, 132, 255, 0.15),
        0 32px 80px rgba(10, 132, 255, 0.08),
        0 4px 8px rgba(0, 0, 0, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);
      transform: translateY(1px) scale(1.01);
        
      &::before {
        background: linear-gradient(135deg, 
          rgba(10, 132, 255, 0.08) 0%, 
          rgba(10, 132, 255, 0.04) 50%, 
          rgba(10, 132, 255, 0.08) 100%);
      }
    }
  }
  
  
  .search-field {
    flex: 1;
    
    .q-field__control {
      min-height: 40px;
      padding: 0;
    }
    
    .q-field__native {
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
      font-size: 14px;
      color: #1d1d1f;
      font-weight: 400;
      letter-spacing: -0.008em;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
      
      &::placeholder {
        color: #8e8e93;
        font-weight: 400;
      }
      
      .body--dark & {
        color: #f5f5f7;
        
        &::placeholder {
          color: #a1a1a6;
        }
      }
    }
  }
  
  .search-btn {
    width: 36px;
    height: 36px;
    background: linear-gradient(135deg, #1d1d1f 0%, #2d2d2f 100%);
    border-radius: 20px;
    margin: 2px;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 
      0 1px 3px rgba(0, 0, 0, 0.2),
      0 4px 12px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
    position: relative;
    overflow: hidden;
    
    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, 
        rgba(255, 255, 255, 0.2) 0%, 
        rgba(255, 255, 255, 0.05) 100%);
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    
    .q-icon {
      font-size: 16px;
      position: relative;
      z-index: 1;
    }
    
    &:hover {
      background: linear-gradient(135deg, #000000 0%, #1a1a1a 100%);
      transform: scale(1.05);
      box-shadow: 
        0 2px 8px rgba(0, 0, 0, 0.25),
        0 8px 24px rgba(0, 0, 0, 0.12),
        inset 0 1px 0 rgba(255, 255, 255, 0.15);
      
      &::before {
        opacity: 1;
      }
    }
    
    .body--dark & {
      background: linear-gradient(135deg, #f5f5f7 0%, #e8e8ed 100%);
      box-shadow: 
        0 1px 3px rgba(255, 255, 255, 0.2),
        0 4px 12px rgba(255, 255, 255, 0.08),
        inset 0 1px 0 rgba(0, 0, 0, 0.05);
      
      .q-icon {
        color: #1d1d1f !important;
      }
      
      &::before {
        background: linear-gradient(135deg, 
          rgba(0, 0, 0, 0.05) 0%, 
          rgba(0, 0, 0, 0.02) 100%);
      }
      
      &:hover {
        background: linear-gradient(135deg, #ffffff 0%, #f0f0f5 100%);
        box-shadow: 
          0 2px 8px rgba(255, 255, 255, 0.3),
          0 8px 24px rgba(255, 255, 255, 0.15),
          inset 0 1px 0 rgba(0, 0, 0, 0.08);
      }
    }
  }
}

.right-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  
  .action-btn {
    width: 36px;
    height: 36px;
    color: #8e8e93;
    border-radius: 8px;
    transition: all 0.2s ease;
    
    &:hover {
      background: rgba(0, 0, 0, 0.04);
      color: #424245;
    }
    
    .body--dark & {
      color: #a1a1a6;
      
      &:hover {
        background: rgba(255, 255, 255, 0.06);
        color: #d1d1d6;
      }
    }
    
    &.theme-switcher {
      &:hover {
        background: rgba(0, 0, 0, 0.04);
        color: #424245;
        
        .body--dark & {
          background: rgba(255, 255, 255, 0.06);
          color: #d1d1d6;
        }
      }
    }
  }
  
  .signup-btn,
  .pro-btn {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    background: #1d1d1f;
    color: #f5f5f7;
    font-weight: 500;
    font-size: 14px;
    padding: 8px 16px;
    border-radius: 20px;
    letter-spacing: -0.005em;
    text-rendering: optimizeLegibility;
    transition: all 0.2s ease;
    
    &:hover {
      background: #424245;
    }
    
    .body--dark & {
      background: #f5f5f7;
      color: #1d1d1f;
      
      &:hover {
        background: #e8e8ed;
      }
    }
  }
  
  .user-avatar {
    transition: all 0.2s ease;
    
    .q-avatar {
      transition: all 0.2s ease;
      border: 1px solid rgba(0, 0, 0, 0.06);
      
      .body--dark & {
        border-color: rgba(255, 255, 255, 0.08);
      }
    }
  }
}

// Responsive adjustments
@media (max-width: 1024px) {
  .dribbble-search {
    width: 300px;
  }
}

@media (max-width: 768px) {
  .dribbble-header {
    padding: 0 16px;
  }
  
  .left-nav {
    display: none;
  }
  
  .dribbble-search {
    width: 250px;
  }
  
  .right-actions {
    gap: 8px;
    
    .signup-btn,
    .pro-btn {
      padding: 6px 16px;
      font-size: 13px;
    }
  }
}

.q-list--dark > .q-expansion-item--popup > .q-expansion-item__container {
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
}

.q-table--dark > .row > .q-expansion-item--popup > .q-expansion-item__container {
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
}

.q-badge-notification {
  padding: 0;
}

.active-item.q-item--dark {

  color: $dark-primary;

  .q-item__section--avatar {
    color: $dark-primary;

    .q-icon {
      color: $dark-primary !important;
    }
  }
}


.active-item {
  color: $primary;

  .q-item__section--avatar {
    color: $primary;

    .q-icon {
      color: $primary !important;
    }
  }
}

.dynamic-text {
  .q-icon, .block {
    background: linear-gradient(135deg, #9b5de5, #f15bb5, #fee440, #00bbf9, #00f5d4);
    background-size: 400% 100%;
    background-clip: text;
    color: transparent;
    -webkit-background-clip: text;
    animation: gradientAnimation 9s ease infinite;
  }
}

@keyframes gradientAnimation {
  0% {
    background-position: 0 50%;
  }
  50% {
    background-position: 100% 25%;
  }
  100% {
    background-position: 0 50%;
  }
}

// Apple-style Typography System
* {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

// Apple Typography Classes
.apple-display {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif;
  font-weight: 700;
  letter-spacing: -0.028em;
  line-height: 1.05;
}

.apple-headline {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif;
  font-weight: 600;
  letter-spacing: -0.019em;
  line-height: 1.1;
}

.apple-body {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  font-weight: 400;
  letter-spacing: -0.003em;
  line-height: 1.4;
}

.apple-caption {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  font-weight: 600;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  line-height: 1.2;
}

// Premium button styles
.premium-btn {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  font-weight: 590;
  letter-spacing: -0.01em;
  transition: all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

// Remove default Quasar page container padding
.q-page-container {
  padding-top: 0 !important;
}

// Elegant Dropdown Menu Styles
.elegant-dropdown {
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 16px;
  padding: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08);
  min-width: 280px;
  
  .body--dark & {
    background: rgba(28, 28, 30, 0.98);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), 0 2px 8px rgba(0, 0, 0, 0.2);
  }
}

.user-info-item {
  background: rgba(0, 0, 0, 0.02);
  border-radius: 12px;
  margin-bottom: 8px;
  padding: 12px 16px;
  
  .body--dark & {
    background: rgba(255, 255, 255, 0.04);
  }
  
  .elegant-avatar {
    border: 2px solid rgba(0, 0, 0, 0.06);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    
    .body--dark & {
      border-color: rgba(255, 255, 255, 0.08);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }
  }
  
  .elegant-name {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    font-weight: 590;
    font-size: 16px;
    color: #1d1d1f;
    letter-spacing: -0.008em;
    text-rendering: optimizeLegibility;
    
    .body--dark & {
      color: #f5f5f7;
    }
  }
  
  .elegant-email {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    font-weight: 400;
    font-size: 13px;
    color: #8e8e93;
    letter-spacing: -0.005em;
    margin-top: 2px;
    
    .body--dark & {
      color: #a1a1a6;
    }
  }
}

.elegant-menu-item {
  border-radius: 10px;
  margin: 2px 0;
  padding: 10px 16px;
  transition: all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  
  &:hover {
    background: rgba(0, 0, 0, 0.04);
    transform: translateX(2px);
    
    .body--dark & {
      background: rgba(255, 255, 255, 0.06);
    }
  }
  
  .elegant-icon {
    color: #8e8e93;
    font-size: 18px;
    
    .body--dark & {
      color: #a1a1a6;
    }
  }
  
  .elegant-label {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    font-weight: 500;
    font-size: 15px;
    color: #1d1d1f;
    letter-spacing: -0.008em;
    text-rendering: optimizeLegibility;
    
    .body--dark & {
      color: #f5f5f7;
    }
  }
  
  &.logout-item {
    .elegant-icon,
    .elegant-label {
      color: #ff3b30;
      
      .body--dark & {
        color: #ff453a;
      }
    }
    
    &:hover {
      background: rgba(255, 59, 48, 0.08);
      
      .body--dark & {
        background: rgba(255, 69, 58, 0.12);
      }
    }
  }
}

.elegant-toggle {
  .q-toggle__track {
    background: rgba(0, 0, 0, 0.08);
    
    .body--dark & {
      background: rgba(255, 255, 255, 0.12);
    }
  }
  
  .q-toggle__thumb {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}
</style>
