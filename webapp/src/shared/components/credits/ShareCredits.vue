<template>
  <q-card-section>
    <div class="text-h6">{{ t('share_credits.title') }}</div>
    <span>{{
      t('share_credits.subtitle')
    }}</span>

    <q-card-section class="row justify-around items-center" :class="{
      'column q-gutter-y-md': $q.screen.lt.sm
    }">
      <q-avatar>
        <img :src="icons[from]">
      </q-avatar>

      <q-icon name="add" size="lg"></q-icon>
      <CrossSelling rowClass="col-10 row" :exclude="[from]" :showBadges="false" :showLongDescription="false">
        <template #action="{ product }">
          <q-btn
            :color="isConnected(product) ? 'green-7' : 'primary'"
            flat
            :label="isConnected(product) ? t('share_credits.connected') : t('share_credits.connect')"
            @click="connect(product)"
            :icon="isConnected(product) ? 'check' : 'link'"
          />
        </template>
      </CrossSelling>
    </q-card-section>

    <q-list bordered>
      <template v-for="i of [1, 2]" :key="i">
        <q-item-label header>{{ t(`share_credits.faq${i}`) }}</q-item-label>
        <q-item>
          <q-item-section>
            <q-item-label>
              {{ t(`share_credits.answer${i}`) }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </template>
    </q-list>
  </q-card-section>
</template>

<script lang="ts" setup>
import { toRefs } from 'vue';
import { useI18n } from 'vue-i18n';
import { getCssVar } from 'quasar';
import { storeToRefs } from 'pinia';

import { useUserStore } from 'src/stores/user-store';

import messages from './i18n';
import CrossSelling, { Product, ProductName } from '../cross-selling/CrossSelling.vue';

const { t } = useI18n({ messages });
const userStore = useUserStore();
const { user, credit } = storeToRefs(userStore);
const props = defineProps<{
  from: ProductName;
}>();

const isConnected = (product: Product) => {
  return Boolean(credit.value.connectedProducts?.find((v)=> v === product.hubbleIda));
}

const icons = {
  'Rationale': 'https://rationale.jina.ai/Rationale-light.svg',
  'PromptPerfect': 'https://promptperfect.jina.ai/PromptPerfect-light.svg',
  'SceneXplain': 'https://scenex.jina.ai/SceneX - Light.svg',
  'JinaChat': 'https://chat.jina.ai/JinaChat - Light.svg',
  'BestBanner': 'https://bestbanner.jina.ai/bestbanner-light.svg',
}

const { from } = toRefs(props);

const connect = async (product: Product) => {
  const token = await user.value?.getIdToken();

  if (token) {
    const params = new URLSearchParams({
      to: product.name,
      primaryColor: getCssVar('primary') ?? '',
      avatar: user.value?.photoURL ?? '',
      displayName: user.value?.displayName ?? user.value?.email ?? '',
      from: from.value,
      token: token,
      url: window.location.toString(),
    })

    window.open(`${product.url}/connect?${params.toString()}`);
  }
}
</script>
