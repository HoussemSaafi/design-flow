<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`" v-if="thread">

    <div class="row q-my-xl col-xs-12 col-sm-6 col-md-4 justify-center">
      <card-component :thread="thread" :with-toolbar="false"/>
    </div>

    <q-card-actions align="center" class="row q-gutter-md" v-if="!auth.currentUser">
      <q-btn padding="md" glossy color="secondary" href="/" icon-right="login"
             :label="$t('login_to_get_started')" text-color="black">
      </q-btn>
      <q-btn padding="md" outline color="primary" href="/#how-does-it-work" icon-right="o_contact_support"
             :label="$t('how_does_it_work')">
      </q-btn>
    </q-card-actions>
    <q-card-actions align="center" class="row q-gutter-md" v-else>
      <div
        v-if="thread.givenSharedCredit && thread.ownerUid === auth.currentUser?.uid"
        class="text-black row items-center text-caption"
      >
        <q-icon name="toll" color="warning" class="q-mx-sm"/>
        {{ $t('you_have_earned_one_credit') }}
      </div>
      <div
        v-if="!thread.givenSharedCredit && thread.ownerUid === auth.currentUser?.uid"
        class="text-primary row items-center text-caption"
      >
        <q-icon name="share" class="q-mx-sm"/>
        {{ $t('share_to_others_to_get_one_credit') }}
      </div>
      <div
        v-if="thread.givenSharedCredit && thread.ownerUid !== auth.currentUser?.uid"
        class="text-grey row items-center text-caption"
      >
        {{ $t('already_given_one_credit') }}
      </div>
    </q-card-actions>
    <q-card-actions align="center" class="row items-center q-gutter-md">
      <q-btn padding="md" glossy color="secondary" icon-right="toll" @click="giveOneCredit"
             :label="$t('give_one_credit')" text-color="black"
             :loading="givingCredit"
             v-if="auth.currentUser && !thread.givenSharedCredit && thread.ownerUid !== auth.currentUser?.uid"
      >
        <q-tooltip max-width="400px">
          {{ $t('give_one_credit_rule') }}
        </q-tooltip>
      </q-btn>
      <q-btn padding="md" outline color="primary" icon-right="save"
             v-if="auth.currentUser && thread.ownerUid !== auth.currentUser?.uid"

             @click="saveToMine(thread)"
             :label="$t('save_it_to_my_prompts')">
      </q-btn>
    </q-card-actions>

  </q-page>
  <q-inner-loading :showing="!thread"/>

</template>

<script setup lang="ts">
import {ref,} from 'vue';
import {httpsCallable, connectFunctionsEmulator} from 'firebase/functions';
import {auth, functions} from 'src/fb';
import {useRouter} from 'vue-router';
import {useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import CardComponent from 'components/CardComponent.vue';
import {PromptUIType} from 'stores/prompts';
import {saveUserSettings, userSettings} from 'stores/user-store';

// connectFunctionsEmulator(functions, "localhost", 5001);

const analytics = getAnalytics();
const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const router = useRouter();
const thread = ref<PromptUIType>();
const query = router.currentRoute.value.query;
const threadId = query?.thread as string;
const givingCredit = ref(false);

if (threadId) {
  const fn = httpsCallable(functions, 'getSharedPromptById');
  fn({id: threadId}).then((result) => {
    thread.value = result.data as PromptUIType;
    thread.value.isBusy = false;
    thread.value.isFinished = true;
    console.log(thread.value)
    logEvent(analytics, 'PP_read_share', {
      threadId: threadId,
    })
    console.log(thread.value)
  }).catch((error) => {
    console.log(error);
    badShare(error);
  });
} else {
  badShare();
}

function badShare(error?: any) {
  logEvent(analytics, 'PP_bad_share')
  $q.notify({
    message: t('empty_share_v2'),
    caption: error?.message,
    color: 'negative',
    icon: 'error',
  })
  // router.push({path: '/'});
}

function saveToMine(item: PromptUIType) {
  $q.dialog({
    title: t('confirm'),
    message: t('save_it_to_my_prompts'),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    userSettings.value.prompts.unshift(item);
    saveUserSettings($q)
    $q.notify({
      message: t('save_it_to_my_prompts'),
      caption: t('save_it_to_my_prompts_hint'),
      color: 'positive',
      icon: 'save',
    });
    logEvent(analytics, 'PP_save_share_to_mine');
  });
}

function giveOneCredit() {
  const fn = httpsCallable(functions, 'giveOneCreditToSharer');
  givingCredit.value = true;
  fn({id: threadId})
    .then((result) => {
      $q.notify({
        message: t('give_credit_success'),
        color: 'positive',
        icon: 'toll',
      });
      thread.value.givenSharedCredit = true;
      logEvent(analytics, 'PP_give_sharer_credit');
    })
    .catch((error) => {
      $q.notify({
        message: t('give_credit_error'),
        caption: error?.message,
        color: 'negative',
        icon: 'error',
      });
    }).finally(
    () => {
      givingCredit.value = false;
    }
  );
}

</script>
