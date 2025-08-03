<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <ConfettiExplosion v-if="popperEffect" :stageHeight="$q.screen.height"/>
    <CheckInDialog :checked-in-days="checkInDates" :is-minimal="true" v-if="todayBonus>0"/>
    <q-card-section class="q-mb-lg">
      <div class="text-h4 q-mb-lg">
        <span class="my-font q-mr-sm">
        {{ $t("welcome_to_promptperfect") }}
          </span>
        <q-chip size="xs" outline :label="version" @click="explode" clickable></q-chip>
      </div>
      <div class="text-h6 q-my-md">
        <q-icon name="auto_awesome"/>
        {{ $t("start_prompt_engineering") }}
      </div>
      <div class="row">
        <q-list bordered separator class="col-12 col-md-6">
          <q-item v-for="m in allSteps" :key="m.name"
                  :to="m.route"
                  v-ripple clickable class="q-py-lg">
            <q-item-section avatar>
              <q-avatar :icon="m.icon" size="xl" color="primary" text-color="white">
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label overline>{{ $t(m.overline) }}</q-item-label>
              <q-item-label>{{ $t(m.name) }}</q-item-label>
              <q-item-label caption>
                {{ $t(m.name + '_description') }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-card-section>
    <q-card-section class="q-py-none">
      <div class="text-h6 q-mb-lg">
        <q-icon name="webhook"/>
        {{ $t("deploy_prompt_as_service") }}
      </div>
      <div class="text-subtitle2 q-my-md">
        {{ $t("deploy_prompt_as_service_description") }}
      </div>
    </q-card-section>
    <div class="row q-gutter-x-lg q-px-md q-my-none q-mb-lg">
      <q-btn icon="note_add" flat color="primary" :label="$t('new_prompt_service')"
             to="services" class="col-2" ></q-btn>
      <q-card flat bordered class="col-auto">
        <q-card-section horizontal>
          <q-card-section>
            <q-avatar icon="webhook"/>
            {{ $t("total_deployed_prompts_v2") }}
          </q-card-section>
          <q-card-actions class="justify-around text-h4 q-pa-md">
            {{ totalDeployedPrompts || 0 }}
          </q-card-actions>
          <q-separator vertical/>
          <q-card-section>
            <q-avatar icon="data_usage"/>
            {{ $t("total_requests") }}
          </q-card-section>
          <q-card-actions class="justify-around text-h4 q-pa-md">
            {{ userSettings.promptServiceRunStatistics || 0 }}
          </q-card-actions>
        </q-card-section>
      </q-card>
    </div>
    <q-card-section class="q-py-none">
      <div class="text-h6 q-mb-lg">
        <q-icon name="mdi-database-outline"/>
        {{ $t("Databases") }}
      </div>
      <div class="text-subtitle2 q-my-md">
        {{ $t("database_description") }}
      </div>
    </q-card-section>
    <div class="row q-gutter-x-lg q-px-md q-my-none q-mb-lg">
              <q-btn
          icon="note_add"
          flat
          to="databases"
          color="primary"
          :label="$t('create_new_database')"
          padding="lg"
          class="col-2"
        />
      <!-- request info -->
      <q-card flat bordered class="col-auto">
        <q-card-section horizontal>
          <q-card-section>
            <q-avatar icon="mdi-database-outline"/>
            {{ $t("total_deployed_database") }}
          </q-card-section>
          <q-card-actions class="justify-around text-h4 q-pa-md">
            {{ totalDeployedDatabases || 0 }}
          </q-card-actions>
          <q-separator vertical/>
          <q-card-section>
            <q-avatar icon="data_usage"/>
            {{ $t("total_requests") }}
          </q-card-section>
          <q-card-actions class="justify-around text-h4 q-pa-md">
            {{ databaseStore.databaseRunStatistics || 0 }}
          </q-card-actions>
        </q-card-section>
      </q-card>
    </div>

    <q-card-section class="q-mb-lg">
      <div class="text-h6 q-mb-lg">
        <q-icon name="o_smart_display"/>
        {{ $t("watch_tutorials") }}
      </div>
      <div class="text-subtitle2 q-my-md">
        {{ $t("find_tutorial_in_help_page") }}
      </div>
      <div class="row">
        <tutorial-component class="col-12 col-md-8"/>
      </div>
    </q-card-section>

  </q-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import ConfettiExplosion from 'vue-confetti-explosion';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { userSettings, useUserStore, saveUserSettings } from 'stores/user-store';
import { useDatabaseStore } from 'stores/database';
import { version } from '../../package.json';
import TutorialComponent from 'components/TutorialComponent.vue';
import CheckInDialog from 'src/components/CheckInDialog.vue';
import CouponDialog from 'src/components/CouponDialog.vue';

const analytics = getAnalytics();
const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const { hasShownCouponDialogThisSession, checkInDates, todayBonus } = storeToRefs(userStore);

const $q = useQuasar();
const {t, te} = useI18n({useScope: 'global'})

const allSteps = ref([
  {
    name: 'home_auto_prompts',
    icon: 'app_registration',
    route: '/prompts',
    overline: 'Beginner'
  },
  {
    name: 'home_streamline',
    icon: 'account_tree',
    route: '/streamline',
    overline: 'Intermediate'
  },
  {
    name: 'home_fewshot',
    icon: 'category',
    route: '/fewshot',
    overline: 'Advanced'
  },
  {
    name: 'home_functions',
    icon: 'mdi-function-variant',
    route: '/functions',
    overline: 'openai_badge'
  }
])

const templatePrompts = computed(() => {
  return userSettings.value.promptServices || [];
});

const totalDeployedPrompts = computed(() => {
  return templatePrompts.value?.filter(item => item?.available).length || 0;
});

const databases = computed(() => {
  return databaseStore.databases || [];
});

const totalDeployedDatabases = computed(() => {
  return databases.value?.filter(item => item?.available).length || 0;
});

const popperEffect = ref(false);

const explode = async () => {
  popperEffect.value = false;
  await nextTick();
  popperEffect.value = true;
};

const showCouponDialogFn = () => {
  if (!hasShownCouponDialogThisSession.value && userSettings.value.couponCode && !userSettings.value.clickRedeem && userSettings.value.couponExpiresAt && new Date(userSettings.value.couponExpiresAt * 1000) > new Date()) {
    $q.dialog({
      component: CouponDialog
    });
    logEvent(analytics, 'PP_coupon_dialog', {
      user_action: 'show',
    });
    hasShownCouponDialogThisSession.value = true;
    saveUserSettings($q);
  }
}

onMounted(() => {
  setTimeout(() => {
    explode();
  }, 500);
  userStore.getFirstLoveCoupon(showCouponDialogFn);
  userStore.dailyCheckIn();
});
</script>
