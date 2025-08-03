<template>
  <q-card
    id="authComponent"
    flat
    bordered
    class="auth-component lock-blur q-mt-xl"
    :class="{'bg-transparent': transparentBackground}"
    style="width: 100%; max-width: 440px; min-width: 300px"
  >
    <q-btn icon="arrow_back_ios" v-if="mode !== AUTH_MODE.login" @click="back()" :label="t('back')" flat/>
    <q-card-section class="q-mb-lg">
      <div class="text-h6">
        <q-icon name="login" class="q-mr-sm"/>
        {{ title }}
      </div>
    </q-card-section>
    <q-card-section class="q-pa-none">
      <q-form
          v-if="mode !== AUTH_MODE.login"
          autocorrect="off"
          autocapitalize="off"
          autocomplete="off"
          spellcheck="false"
          ref="formRef"
      >
        <div class="form-item">
          <q-input outlined v-model="authForm.email" :rules="[val => testEmail(val) || t('plz_valid_email')]"
                   :label="t('email')"
          />
        </div>
        <div class="form-item" v-if="mode === AUTH_MODE.email_login">
          <q-input  outlined
                   :label="t('password')"
                   v-model="authForm.password"
                   :type="showPwd ? 'text' : 'password'"
                   :rules="[val => (!!val && val.length >= 6) || t('plz_valid_password')]"
                   @keyup.enter.stop="confirm(false)"
          >
            <template v-slot:append>
              <q-icon
                  :name="showPwd ? 'visibility' : 'visibility_off'"
                  class="cursor-pointer"
                  @click="showPwd = !showPwd"
              />
            </template>
            <template v-slot:hint>
              <span @click="changeMode(AUTH_MODE.reset_pwd)" class="cursor-pointer text-info">{{
                t('forget_password')
              }}</span>
            </template>
          </q-input>
        </div>

        <q-btn no-caps class="full-width" flat :label="buttonText" color="primary" padding="md"
               @click="confirm(false)"></q-btn>

        <q-btn v-if="mode === AUTH_MODE.email_login"
               padding="md"
               no-caps
               class="full-width"
               unelevated
               :label="t('register')"
               flat
               @click="confirm(true)"
               :disable="warningText"
        />
      </q-form>

      <template v-else>
        <q-btn
            v-for="brand in mainBrands"
            :key="brand.name"
            flat
            padding="md"
            size="md"
            class="full-width q-mb-md auth-methods--btn"
            :color="$q.dark.isActive ? 'grey-2' : 'grey-8'"
            no-caps
            :disable="warningText"
            @click="signInCompat(brand.name, brand.provider)"
            :label="t(`${brand.label}`)"
            :icon="brand.icon || `img:${brand.image}`"
        >
        </q-btn>

        <div class="auth-methods q-gutter-sm">
          <q-btn
              v-for="brand in subBrands"
              :key="brand.name"
              flat
              padding="md"
              class="auth-methods--btn"
              :style="{color: brand.color}"
              @click="signInCompat(brand.name, brand.provider)"
              :disable="warningText"
              :icon="brand.icon || `img:${brand.image}`"
          >
            <q-tooltip>{{t(`continue_with_${brand.name}`)}}</q-tooltip>
          </q-btn>
        </div>

      </template>

      <div v-if="mode === AUTH_MODE.login"
           :class="`auth-component-policy text-caption q-mt-lg ${warningText ? 'shake-checkbox warning-text--active' : ''} ${$q.dark.isActive ? 'text-grey-3' : 'text-grey-7'}`">
        <q-item tag="label">
          <q-item-section avatar>
            <q-checkbox v-model="policyChecked"/>
          </q-item-section>
          <q-item-section>
            <span class="auth-component-policy__text">
              {{ t('by_continue') }}
              <a
                  href="https://jina.ai/legal/#terms-and-conditions"
                  target="_blank"
                  @click.stop
              >{{ t('tc') }}</a>
              {{ t('and') }}
              <a href="https://jina.ai/legal/#privacy-policy" target="_blank" @click.stop>
                {{ t('privacy') }}</a> {{ t('from_jina_ai') }}
            </span>
          </q-item-section>
        </q-item>
      </div>

    </q-card-section>
    <q-inner-loading :showing="isLoading"></q-inner-loading>
  </q-card>

</template>

<script setup lang="ts">
import {PropType, computed, ref} from 'vue';
import {useI18n} from 'vue-i18n';

import facebook from 'src/shared/assets/brands/facebook.svg';
import google from 'src/shared/assets/brands/google.svg';
import wechat from 'src/shared/assets/brands/wechat.svg';
import twitter from 'src/shared/assets/brands/twitter.svg';
import microsoft from 'src/shared/assets/brands/microsoft.svg';
import {Auth, AuthProvider, UserCredential} from 'firebase/auth';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  TwitterAuthProvider,
  GithubAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification
} from 'firebase/auth';
import {QForm, useQuasar} from 'quasar';
import {AUTH_EVENT, AUTH_METHOD, AUTH_MODE, AuthEvent, AUTH_EVENT_STATUS} from './types';
import messages from './i18n';
import {version} from 'src/../package.json';
import {getAnalytics, logEvent, setUserId} from 'firebase/analytics';

const analytics = getAnalytics();

const {t, locale} = useI18n({messages});
const $q = useQuasar();

const props = defineProps({
  auth: {
    type: Object as PropType<Auth>,
    required: true,
  },
  transparentBackground: {
    type: Boolean,
    default: true,
  },
  customParams: {
    type: Object,
    default() {
      return {
        app: 'scenex',
        provider: 'wechat',
      }
    }
  }
});

const googleProvider = new GoogleAuthProvider();
const twitterProvider = new TwitterAuthProvider();
const githubProvider = new GithubAuthProvider();
const facebookProvider = new FacebookAuthProvider();
const microsoftProvider = new OAuthProvider('microsoft.com');
const appleProvider = new OAuthProvider('apple.com');
const yahooProvider = new OAuthProvider('yahoo.com');
const jinaAICloudWeChatProvider = new OAuthProvider('oidc.jina-ai-cloud');
jinaAICloudWeChatProvider.setCustomParameters({
  app: props.customParams.app,
  provider: props.customParams.provider,
});

const authForm = ref({
  email: '',
  password: '',
});

const mode = ref<AUTH_MODE>(AUTH_MODE.login);
const policyChecked = ref(false);
const showPwd = ref(false);
const isLoading = ref(false);

const title = computed(() => {
  switch (mode.value) {
    case AUTH_MODE.login:
      return t('login');
    case AUTH_MODE.reset_pwd:
      return t('reset_password');
    case AUTH_MODE.email_login:
      return t('continue_with_email');
    default:
      return '';
  }
});

const buttonText = computed(() => {
  switch (mode.value) {
    case AUTH_MODE.reset_pwd:
      return t('send_reset_email');
    default:
      return t('login_btn');
  }
});

const formRef = ref<QForm>();

enum Mirror {
  China,
  Global,
}

const currentMirror = window.location.hostname.includes('.jinaai.cn') ? Mirror.China : Mirror.Global;

const brands = [
  {
    name: AUTH_METHOD.google,
    label: 'continue_with_google',
    image: google,
    provider: googleProvider,
    mirrors: [Mirror.Global, Mirror.China],
  },
  {
    name: AUTH_METHOD.github,
    label: 'continue_with_github',
    icon: 'fa-brands fa-github',
    provider: githubProvider,
    mirrors: [Mirror.Global],
  },
  {
    name: AUTH_METHOD.wechat,
    label: 'continue_with_wechat',
    image: wechat,
    provider: jinaAICloudWeChatProvider,
    mirrors: [Mirror.Global, Mirror.China],
  },
  {
    name: AUTH_METHOD.apple,
    icon: 'fa-brands fa-apple',
    provider: appleProvider,
    mirrors: [Mirror.Global, Mirror.China],
  },
  {
    name: AUTH_METHOD.microsoft,
    image: microsoft,
    provider: microsoftProvider,
    mirrors: [Mirror.Global, Mirror.China],
  },
  {
    name: AUTH_METHOD.facebook,
    image: facebook,
    provider: facebookProvider,
    mirrors: [Mirror.Global],
  },
  {
    name: AUTH_METHOD.twitter,
    image: twitter,
    provider: twitterProvider,
    mirrors: [Mirror.Global],
  },
  {
    name: AUTH_METHOD.yahoo,
    icon: 'fa-brands fa-yahoo',
    color: '#5F01D1',
    provider: yahooProvider,
    mirrors: [Mirror.Global],
  },
  {
    name: AUTH_METHOD.email,
    icon: 'email',
    mirrors: [Mirror.Global, Mirror.China],
  },
];

const mainBrands = computed(() => {
  return brands.slice(0, 3).filter(({mirrors}) => mirrors?.includes(currentMirror));
});

const subBrands = computed(() => {
  return brands.slice(3).filter(({mirrors}) => mirrors?.includes(currentMirror));
});

const changeMode = (newMode: AUTH_MODE) => {
  authForm.value = {
    email: '',
    password: '',
  };
  mode.value = newMode;
}

const back = () => {
  authForm.value.password = '';
  if (mode.value > 0) {
    mode.value--;
  }
};

const emit = defineEmits<{
  (event: 'onEvent', data: AuthEvent): void;
}>();

const handleFirebaseError = (message: string) => {
  if (message.includes('user-not-found')) {
    return t('user_not_found');
  }
  if (message.includes('email-already-in-use')) {
    return t('email_already_in_use');
  }
  if (message.includes('invalid-email')) {
    return t('invalid_email');
  }
  if (message.includes('wrong-password')) {
    return t('wrong_password');
  }
  return message.replace('Firebase:', '');
}

const loginFailedNotify = (error?: any) => {
  $q.notify({
    message: handleFirebaseError(error?.message),
    caption: t('login_failed'),
    color: 'negative',
    icon: 'error',
    timeout: 10000,
  });
}

const signInCompat = (method: AUTH_METHOD, provider: AuthProvider) => {
  if (!policyChecked.value) {
    // animate policy term
    animatePolicy();
    return;
  }
  if (method === AUTH_METHOD.email) {
    mode.value = AUTH_MODE.email_login;
    return;
  }
  isLoading.value = true;
  signInWithPopup(props.auth, provider)
    .then((userCredential) => {
      setUserId(analytics, userCredential.user.uid);
      logEvent(analytics, 'login', {
        method: provider.providerId || 'unknown',
        version: version,
      });
      emit('onEvent', {
        type: AUTH_EVENT.login,
        status: AUTH_EVENT_STATUS.success,
        method: provider.providerId,
      });
    })
    .catch((e) => {
      emit('onEvent', {
        type: AUTH_EVENT.login,
        status: AUTH_EVENT_STATUS.error,
        message: e.message,
        method: provider.providerId,
      });
      loginFailedNotify(e);
    })
    .finally(() => {
      isLoading.value = false;
    });
};

const sendEmailVerify = (userCredential: UserCredential) => {
  const {auth} = props;
  auth.languageCode = locale.value as string;
  sendEmailVerification(userCredential.user).then(() => {
    $q.notify({
      message: t('email_verification_sent'),
      caption: t('email_verification_sent_to'),
      color: 'secondary',
      textColor: 'black',
      icon: 'email',
      timeout: 10000,
      actions: [
        {
          label: t('resend'),
          color: 'black',
          icon: 'refresh',
          handler: () => {
            sendEmailVerify(userCredential);
          },
        },
      ],
    });
  });
}

const warningText = ref(false);
let timeout: number;
const animatePolicy = () => {
  warningText.value = true;
  if (timeout) {
    clearTimeout(timeout);
  }
  timeout = window.setTimeout(() => {
    warningText.value = false;
  }, 500);
}

const confirm = async (isRegister = false) => {
  const {email, password} = authForm.value;
  const {auth} = props;
  if (!formRef.value) {
    return;
  }

  const result = await formRef.value.validate();
  if (!result) {
    return;
  }
  isLoading.value = true;

  if (isRegister) {
    // check if policy is selected or not
    if (!policyChecked.value) {
      // animate policy term
      animatePolicy();
      return;
    }
    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        sendEmailVerify(userCredential);
        emit('onEvent', {
          type: AUTH_EVENT.sign_up,
          status: AUTH_EVENT_STATUS.success,
          method: 'email',
        });
      })
      .catch(error => {
        emit('onEvent', {
          type: AUTH_EVENT.sign_up,
          status: AUTH_EVENT_STATUS.error,
          message: error.message,
          method: 'email',
        });
        $q.notify({
          message: handleFirebaseError(error?.message),
          caption: t('register_failed'),
          color: 'negative',
          icon: 'error',
          timeout: 10000,
        });
      }).finally(() => {
        isLoading.value = false;
      });
  } else {
    switch (mode.value) {
      case AUTH_MODE.email_login:
        if (!policyChecked.value) {
          // animate policy term
          animatePolicy();
          return;
        }

        signInWithEmailAndPassword(auth, email, password)
          .then((userCredential) => {
            if (!userCredential.user.emailVerified) {
              // sendEmailVerify(auth, userCredential);
              throw new Error(t('email_not_verified'));
            }
            setUserId(analytics, userCredential.user.uid);
            logEvent(analytics, 'login', {
                method: 'email',
                version: version,
              });
            emit('onEvent', {
              type: AUTH_EVENT.login,
              status: AUTH_EVENT_STATUS.success,
              method: 'email',
            });
          }).catch(error => {
            emit('onEvent', {
              type: AUTH_EVENT.login,
              status: AUTH_EVENT_STATUS.error,
              message: error.message,
              method: 'email',
            });
            loginFailedNotify(error)
          }).finally(() => {
            isLoading.value = false;
          });
        break;
      case AUTH_MODE.reset_pwd:
        sendPasswordResetEmail(auth, email)
            .then(() => {
              // isSuccessfulRequest.value = true;
              $q.notify({
                message: t('password_reset_send'),
                caption: t('success'),
                color: 'positive',
                icon: 'success',
                timeout: 2000,
              });
              emit('onEvent', {
                type: AUTH_EVENT.reset,
                status: AUTH_EVENT_STATUS.success,
              });
              mode.value--;
            })
            .catch(error => {
              $q.notify({
                message: handleFirebaseError(error?.message),
                caption: t('password_change_failed'),
                color: 'negative',
                icon: 'error',
                timeout: 10000,
              });
              emit('onEvent', {
                type: AUTH_EVENT.reset,
                status: AUTH_EVENT_STATUS.error,
                message: error.message,
              });
            })
            .finally(() => {
              isLoading.value = false;
            });
        break;
      default:
        break;
    }
  }
};

const testEmail = (v: string) => /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/.test(v);
</script>

<style lang="scss">
$border-color: #DCDFE6;
$gap: 0.8rem;

.auth-component {
  padding: 2rem 1.5rem;

  &-policy {
    a {
      color: currentColor;
    }

    &.warning-text--active &__text {
      color: var(--q-negative) !important;
    }
  }
}

.form-item {
  margin-bottom: 1rem;

  &-label {
    margin-bottom: 0.3rem;
  }

  .q-field .q-field__control::before {
    border-color: $border-color;
  }
}

.auth-methods {
  display: grid;
  grid-template-columns: repeat(3, 1fr);

  &--btn {
    &, &::before {
      border-color: $border-color;
    }
  }
}

.shake-checkbox {
  animation: shake 0.1s;
}

@keyframes shake {
  0% {
    transform: translateX(5px);
  }
  20% {
    transform: translateX(0px);
  }
  40% {
    transform: translateX(-5px);
  }
  60% {
    transform: translateX(0px);
  }
  80% {
    transform: translateX(5px);
  }
  100% {
    transform: translateX(0px);
  }
}
</style>
