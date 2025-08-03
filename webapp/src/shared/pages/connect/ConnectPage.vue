<template>
  <div class="fullscreen flex flex-center container">
    <div v-if="!showLoginDialog">

      <div v-if="errorMessage" class="text-center text-white">
        <div style="font-size: 30vh">
          {{ t('error') }}
        </div>

        <div class="text-h2" style="opacity:.4">
          {{ errorMessage }}
        </div>

        <q-btn
          class="q-mt-xl"
          color="white"
          text-color="primary"
          unelevated
          to="/"
          label="Go Home"
          no-caps
        />
      </div>

      <q-card v-else style="max-width: 500px;">
        <q-card-section>
          <div class="text-h6">{{ t('are_you_sure') }}</div>
        </q-card-section>

        <q-card-section class="row justify-around items-center text-center">
          <div>
            <q-avatar
              v-if="fromAvatar"
              round
            >
              <img
                :src="fromAvatar"
                referrerpolicy="no-referrer"
                :alt="fromDisplayName"
              />
            </q-avatar>
            <div>{{ fromDisplayName }}</div>
            <q-badge class="block" :style="`background-color: ${ fromPrimaryColor }`">{{ fromProductName }}</q-badge>
          </div>
          <q-icon name="sync_alt" size="32px"></q-icon>
          <div>
            <q-avatar
              v-if="user?.photoURL"
              round
            >
              <img
                :src="user?.photoURL"
                referrerpolicy="no-referrer"
              />
            </q-avatar>
            <div>{{ user?.displayName || user?.email }}</div>
            <q-badge class="block" color="primary">{{ toProductName }}</q-badge>
          </div>
        </q-card-section>

        <q-card-section>
          <p>{{ t('after_connection') }}</p>
          <p class="text-subtitle2 text-negative text-uppercase">{{ t('irreversible') }}</p>
        </q-card-section>


        <q-separator />

        <q-card-actions align="around">
          <q-btn flat @click="cancel()">{{ t('no') }}</q-btn>
          <q-btn flat @click="confirm()" :disable="!confirmable" :loading="confirmLoading">{{ t('yes') }}</q-btn>
        </q-card-actions>
      </q-card>
    </div>
    <auth-component :auth="auth" v-show="showLoginDialog" style="background-color: white !important;"></auth-component>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { useQuasar } from 'quasar';

import { auth } from 'src/fb';
import { useUserStore } from 'src/stores/user-store';
import AuthComponent from 'src/shared/components/auth/AuthComponent.vue';
import { APIHubble } from 'src/shared/api/hubble';

import messages from './i18n';

const { t } = useI18n({ messages });
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const router = useRouter();
const $q = useQuasar();

const showLoginDialog = computed(() => !user.value);
const toProductName = computed(() => router.currentRoute.value.query.to as string);
const fromProductName = computed(() => router.currentRoute.value.query.from as string);
const fromPrimaryColor = computed(() => router.currentRoute.value.query.primaryColor as string);
const fromAvatar = computed(() => router.currentRoute.value.query.avatar as string);
const fromDisplayName = computed(() => router.currentRoute.value.query.displayName as string);
const fromToken = computed(() => router.currentRoute.value.query.token as string);
const fromUrl = computed(() => router.currentRoute.value.query.url as string);

const errorMessage = computed(() => {
  if (!toProductName.value || !fromProductName.value || !fromPrimaryColor.value || !fromToken.value) {
    return t('invalid_params');
  }

  return null;
})

const cancel = () => {
  router.push('/');
}

const confirmable = computed(() => !errorMessage.value);
const confirmLoading = ref(false);
const confirm = async () => {
  confirmLoading.value = true;

  const client = new APIHubble();
  const toToken = await auth.currentUser?.getIdToken();
  if (!toToken) {
    notifyFailure(t('fail_get_token'));
    return;
  }

  const r1 = await client.bindExternalAccounts(toToken, fromToken.value)
  const r2 = client.subscribeAccountTransferStatus(toToken);

  for await (const [data, cancel] of r2) {
    if (data.event !== 'status') {
      notifyFailure();
      console.error(`${data.event}: ${JSON.stringify(data.data)}`);
      return;
    }
    if (data.data.status === 'completed') {
      notifySuccess();
      confirmLoading.value = false;
      return true;
    } else if (data.data.status === 'failed') {
      notifyFailure();
      confirmLoading.value = false;
      console.error(`${data.event}: ${JSON.stringify(data.data)}`);
      return;
    } else {
      console.log('Transfer in progress', data);
    }
  }
}

const notifySuccess = () => {
  $q.notify({
    message: t('success'),
    type: 'positive',
    position: 'top',
    color: 'green',
    timeout: 0,
    actions: [
      {
        label: t('go_back_to') + fromProductName.value,
        color: 'white',
        handler: () => {
          window.open(fromUrl.value);
        }
      },
    ]
  })
}

const notifyFailure = (msg?: string) => {
  $q.notify({
    message: msg ?? t('failure'),
    type: 'negative',
    position: 'top',
    actions: [
      {
        label: t('report_failure'),
        color: 'white',
        handler: () => {
          window.open('https://discord.gg/Hw5hkXFPCh', '_blank');
        }
      },
    ]
  });
}
</script>

<style>
.container {
  background-color:#99f3ff;
  background-image:
  radial-gradient(at 27% 84%, hsla(290,94%,61%,1) 0px, transparent 50%),
  radial-gradient(at 18% 18%, hsla(292,94%,71%,1) 0px, transparent 50%),
  radial-gradient(at 11% 59%, hsla(345,93%,75%,1) 0px, transparent 50%),
  radial-gradient(at 14% 5%, hsla(185,87%,64%,1) 0px, transparent 50%),
  radial-gradient(at 0% 0%, hsla(358,83%,69%,1) 0px, transparent 50%),
  radial-gradient(at 23% 13%, hsla(176,65%,66%,1) 0px, transparent 50%),
  radial-gradient(at 62% 51%, hsla(240,90%,71%,1) 0px, transparent 50%);
}
</style>
