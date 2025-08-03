<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-banner dense inline-actions rounded class="bg-warning text-dark" v-if="creditData.remaining<=3">
      <template v-slot:avatar>
        <q-icon name="monetization_on"/>
      </template>
      {{ $t("you_have") }} {{ creditData.remaining }} {{ $t("you_have2") }}
      <template v-slot:action>
        <q-btn flat :label="$t('buy_more')" to="/billing"/>
      </template>
    </q-banner>
    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("Prompt_as_service") }}
        <badge-component badge-type="general"/>
      </div>
      {{ $t("service_prompt_description_v3", { VAR_0: '[VAR], {VAR} or $VAR.' }) }}
    </q-card-section>
    <q-pull-to-refresh @refresh="refreshDecisions">


      <!-- List of threads -->
      <q-table
        ref="decisionTable"
        grid
        :no-data-label="$t('no_template')"
        :rows="templatePrompts"
        row-key="_id"
        :filter="filterQuery"
        hide-header
        v-model:pagination="pagination"
        :rows-per-page-options="rowsPerPageOptions"
        :loading="isBusyServices"
        hide-pagination
      >
        <template v-slot:top>
          <q-btn-group flat class="col-auto q-mr-sm">
            <q-btn icon="note_add" flat color="primary" :label="$t('new_prompt_service')"
                   @click="addParametricPrompt" padding="lg"></q-btn>
            <q-btn flat :label="$t('watch_tutorial')" icon="o_smart_display"
                   @click="tutorialStore.openVideo(tutorialVideos.find(item=> item.image==='paas.svg'))"
                   padding="lg"></q-btn>

            <q-btn icon="launch" flat :label="$t('learn_more')"
                   target="_blank"
                   href="https://jina.ai/news/whats-next-for-prompt-engineering-prompts-as-a-service/" padding="lg">
              <q-tooltip>{{ $t("learn_more_about_prompt_service") }}</q-tooltip>
            </q-btn>
          </q-btn-group>
          <q-card flat bordered class="col-auto">
            <q-card-section horizontal class="q-pa-none">
              <q-card-section>
                <q-avatar icon="webhook"/>
                {{ $t("total_deployed_prompts_v2") }}
              </q-card-section>
              <q-card-actions class="justify-around text-h4 q-pa-md">
                {{ totalDeployedPrompts }}
              </q-card-actions>
              <q-separator vertical/>
              <q-card-section>
                <q-avatar icon="data_usage"/>
                {{ $t("total_requests") }}
              </q-card-section>
              <q-card-actions class="justify-around text-h4 q-pa-md">
                {{ userSettings.promptServiceRunStatistics }}
              </q-card-actions>
              <q-separator vertical/>
              <q-card-section @click="openHistory" class="cursor-pointer q-hoverable">
                <span class="q-focus-helper"></span>
                <q-avatar icon="history"/>
                {{ $t("view_request_history") }}
              </q-card-section>
            </q-card-section>
          </q-card>

          <div class="col-8 row items-center justify-around full-width q-gutter-x-lg">
            <q-input debounce="300" v-model="filterQuery" :placeholder="$t('search')" class="col">
              <template v-slot:append>
                <q-icon name="search"/>
              </template>
            </q-input>
            <q-space/>
            <q-pagination
              v-model="pagination.page"
              :max="pagesNumber"
              direction-links
              flat
              input
              color=""
            />
          </div>

        </template>
        <template v-slot:item="props">
          <div class="q-pa-xs col-xs-12 col-sm-6 col-md-6 col-lg-4 col-xl-3">
            <PromptServiceCardComponent :key="props.row._id" :thread="props.row" @update:thread="updateService"/>
          </div>
        </template>
      </q-table>


    </q-pull-to-refresh>
  </q-page>
</template>

<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch} from 'vue';
import {usePromptServiceStore} from 'src/stores/prompt-service';
import {
  userSettings,
  saveUserSettings,
  loadUserSettings,
  loadPromptServices, isBusyServices,
  useUserStore
} from 'stores/user-store';
import { useTutorialStore } from 'src/stores/tutorial';
import {useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import PromptServiceCardComponent from 'components/services/PromptServiceCardComponent.vue';
import NewParametricPromptComponent from 'components/NewParametricPromptComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import RequestHistoryDialog from 'components/services/RequestHistoryDialog.vue';
import { storeToRefs } from 'pinia';

// connectFunctionsEmulator(functions, "localhost", 5001);
const analytics = getAnalytics();
const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const promptServiceStore = usePromptServiceStore();
const userStore = useUserStore();
const tutorialStore = useTutorialStore();
const { videos: tutorialVideos } = storeToRefs(tutorialStore);

const { credit: creditData } = storeToRefs(userStore);

const decisionTable = ref();
const unsubscribe = ref<() => void>();

const pagesNumber = computed(() => {
  return Math.ceil(templatePrompts.value.length / pagination.value.rowsPerPage);
})


watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});


function refreshDecisions(done?: () => void) {
  loadUserSettings($q);
  if (!navigator.onLine) {
    done?.();
    return;
  }

  isBusyServices.value = true;
  Promise.all([loadPromptServices(), userStore.loadCredits()])
    .then(() => {
      saveUserSettings($q);
      logEvent(analytics, 'PP_service_refresh_threads', {
        stage: 'success',
      });
    })
    .catch((error) => {
      $q.notify({
        message: error.message,
        caption: t('refresh_error'),
        color: 'negative',
        icon: 'error',
      })
      console.error(error.code, error.message);
      if (error.code === 'unavailable') {
        saveUserSettings($q);
      }
      logEvent(analytics, 'PP_service_refresh_threads', {
        stage: 'failure',
      });
    }).finally(() => {
    done?.();
    isBusyServices.value = false;
  });
}

if (userSettings.value.updatedSettings) {
  $q.notify({
    message: t('settings_updated'),
    caption: t('settings_updated_caption'),
    color: 'positive',
    icon: 'refresh',
    textColor: 'black',
  });

  userSettings.value.updatedSettings = false;
}

function getItemsPerPage() {
  if ($q.screen.lt.sm) {
    return 6
  }
  if ($q.screen.lt.md) {
    return 9
  }
  return 12
}

const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: getItemsPerPage()
})


watch(() => $q.screen.name, () => {
  pagination.value.rowsPerPage = getItemsPerPage()
})


function addParametricPrompt() {
  logEvent(analytics, 'PP_service_new_prompt_service', {
    stage: 'start',
  });
  $q.dialog({
    component: NewParametricPromptComponent,
  }).onOk(() => {
    refreshDecisions();
    logEvent(analytics, 'PP_service_new_prompt_service', {
      stage: 'success',
    });
  });
}

async function updateService(prompt: any, event: string, done: any) {
  if (prompt) {
    await promptServiceStore.updatePromptService(prompt, done);
    event && logEvent(analytics, event);
  }
  refreshDecisions();
}

const rowsPerPageOptions = computed(() => {
  return $q.screen.gt.xs
    ? $q.screen.gt.sm ? [3, 6, 9] : [3, 6]
    : [3]
})

const templatePrompts = computed(() => {
  return userSettings.value.promptServices || [];
});

const totalDeployedPrompts = computed(() => {
  return templatePrompts.value?.filter(item => item?.available).length || 0;
});

onMounted(() => {
  loadUserSettings($q);
  refreshDecisions();
  unsubscribe.value = promptServiceStore.watchPromptServiceRuns();
});

onUnmounted(() => {
  unsubscribe.value?.();
});

const openHistory = () => {
  logEvent(analytics, 'PP_service_view_all_history');
  $q.dialog({
    component: RequestHistoryDialog,
    componentProps: {
      allHistory: true,
    }
  }).onOk((id?: string) => {
    if (id) {
      filterQuery.value = id;
    }
  });
}
</script>


<style lang="sass">
.grid-masonry
  flex-direction: column
  height: 600vh

  &--2
    > div
      &:nth-child(2n + 1)
        order: 1

      &:nth-child(2n)
        order: 2

    &:before
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 1

  &--3
    > div
      &:nth-child(3n + 1)
        order: 1

      &:nth-child(3n + 2)
        order: 2

      &:nth-child(3n)
        order: 3

    &:before,
    &:after
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 2

  &--4
    > div
      &:nth-child(4n + 1)
        order: 1

      &:nth-child(4n + 2)
        order: 2

      &:nth-child(4n + 3)
        order: 3

      &:nth-child(4n + 4)
        order: 4

    &:before,
    &:after
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 4

</style>
