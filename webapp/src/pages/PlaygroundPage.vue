<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-banner dense inline-actions rounded class="bg-secondary text-dark q-mb-sm" v-if="!isSubscriber">
      <template v-slot:avatar>
        <q-icon name="o_savings"/>
      </template>
      {{ $t("subscribe_to_waive_v3") }}
      <template v-slot:action>
        <q-btn flat :label="$t('read_more_v2')" to="/billing"/>
      </template>
    </q-banner>
    <q-banner dense inline-actions rounded class="bg-negative text-dark q-mb-sm" v-if="creditData.remaining<=3">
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
        {{ $t("arena") }}
        <badge-component badge-type="general"/>
      </div>
      {{ $t("arena_description_v1") }}
    </q-card-section>

    <q-form ref="promptForm" class="q-px-sm q-my-lg row items-start justify-center q-gutter-y-md"
            @submit="sendPlaygroundPrompts(draftRequest, t, $q, router, done);"
            @reset="resetAllPrompts">
      <div class="col-auto q-py-sm q-mx-sm">
        <q-btn-dropdown flat
                        :color="draftRequest.targetModels.length>0? '': 'negative'"
        >
          <template v-slot:label>
            <q-icon :name="supportedModels.find(item => item.name === model)?.icon"
                    v-for="model in draftRequest.targetModels" :key="model" class="q-mx-xs"/>
            <div v-if="draftRequest.targetModels.length===0">
              <q-icon name="view_in_ar"/>
              {{ $t('select_model_v3') }}
            </div>
          </template>

          <q-list>
            <q-item>
              <q-item-section>
                <q-btn flat :label="$t('reset_all')" icon="clear" text-color="primary"
                       @click="draftRequest.targetModels=[]" :disable="draftRequest.targetModels.length===0"/>
              </q-item-section>
            </q-item>
            <q-tabs
              v-model="tabModel"
              class="text-grey"
              active-color="primary"
              indicator-color="primary"
              align="justify"
            >
              <q-tab name="text" :label="$t('text_models')" icon="abc"/>
              <q-tab name="image" :label="$t('image_models')" icon="image"/>
            </q-tabs>
            <q-separator/>
            <q-tab-panels v-model="tabModel" animated>
              <q-tab-panel :name="modality" v-for="modality of ['text', 'image']" :key="modality" class="q-pa-none">
                <q-list>
                  <q-item clickable v-for="(item, index) in supportedModels.filter(model => model.modality === modality)"
                    v-ripple
                    :key="item.name" tag="label">
                    <q-item-section avatar>
                      <q-icon :name="item.icon"/>
                    </q-item-section>
                    <q-item-section>
                      <q-item-label>
                        {{ $t(item.name) }}
                        <q-badge v-if="item.credits>0" rounded class="q-ml-sm">
                          <q-icon name="toll"/>
                          <q-tooltip>{{ $t('this_model_costs_extra') }} {{ item.credits }}</q-tooltip>
                        </q-badge>
                      </q-item-label>

                      <q-item-label caption style="max-width: 300px">
                        {{ $t(`${item.name}_description`) }}
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle v-model="draftRequest.targetModels" :val="item.name"
                                :checked-icon="item.credits>0?'toll':''">
                        <q-tooltip v-if="item.credits>0">{{
                            `${$t("this_addon_cost")} ${item.credits} ${$t("extra_credits")}`
                          }}
                        </q-tooltip>
                      </q-toggle>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-tab-panel>
            </q-tab-panels>
          </q-list>
        </q-btn-dropdown>
      </div>
      <div :class="$q.screen.lt.md?'col-12': 'col-8'">
        <div class="items-start q-gutter-x-sm" :class="$q.screen.lt.sm ? 'column' : 'row'">
          <q-input
            class="col"
            ref="inputRef"
            :style="{width: $q.screen.lt.sm ? '100%' : 'auto'}"
            v-model="draftRequest.prompt"
            outlined
            :label="$t('playground_prompt')"
            counter
            :rules="[val => val.trim().length >= 5 || $t('prompt_too_short_arena'),
            val=> draftRequest.targetModels.length > 0 || $t('target_model_not_selected'),]"
            lazy-rules
            :placeholder="$t('test_prompt_shift_enter_v1')"
            :loading="isBusyArena"
            @keydown="handleCtrlEnter($event, promptForm?.submit)"
            autogrow
          >
            <template v-slot:hint>
          <span>
        <q-icon name="toll"></q-icon>
          {{ $t('this_prompt_costs') }} <b> {{ creditCounter }} </b> {{ $t('credits') }}.
          <span v-if="creditCounter>1">
            {{ $t('turnoff_features_to_save_credits') }}
          </span>
          </span>
            </template>
            <template v-slot:counter>
              <div v-if="countTokens(draftRequest.prompt) > 1">{{
                  countTokens(draftRequest.prompt)
                }}
                {{ $t('tokens') }}
              </div>
            </template>
            <template v-slot:append>
              <q-icon v-if="draftRequest.prompt !== ''" name="close" @click="draftRequest.prompt = ''"
                      class="cursor-pointer"/>
            </template>
          </q-input>
          <div :class="{'q-mt-sm': $q.screen.lt.sm}">
          <q-toggle class="col-auto" v-model="isPromptOptimized" checked-icon="img:PromptPerfect-dark.svg"
                    unchecked-icon="img:PromptPerfect-light.svg"
                    size="lg">
            <q-tooltip>{{ $t("turn_on_prompt_optimization") }}</q-tooltip>
          </q-toggle>
          <q-circular-progress
            show-value
            class="col-auto"
            reverse
            :value="creditData.total - creditData.remaining"
            size="3.6em"
            :thickness="0.28"
            color="bg-primary"
            :track-color="$q.dark.isActive ? 'grey-8' : 'grey-2'"
            :max="creditData.total"
          >
            <q-btn round dense flat icon="send"
                   :disable="notValid"
                   color="primary"
                   type="submit"
                   :loading="isBusyArena"
            >
            </q-btn>
            <q-tooltip>
              {{ $t("you_have") }} {{ $t("used") }} {{ creditData.total - creditData.remaining }}/{{
                creditData.total
              }} {{ $t("credits") }}
            </q-tooltip>
          </q-circular-progress>
        </div>
        </div>
      </div>
    </q-form>

    <div class="row q-gutter-x-md q-my-xl justify-start">
      <transition
        appear
        enter-active-class="animated slideInLeft"
        leave-active-class="animated slideOutLeft"
      >
        <q-list v-if="showHistory"
                class="col-10 col-md-2">
          <q-item-label header>
            <q-btn round dense flat icon="close" @click="showHistory=false"/>
          </q-item-label>
          <q-item clickable v-ripple v-for="records in userSettings.arenaPrompts.filter((item, index) => item.length>0)"
                  :key="records" @click="allPreviewRequests = records" class="q-pa-lg">
            <q-item-section>
              <q-item-label>
                <q-icon v-for="rr in records" :key="rr.targetModel"
                        :name="supportedModels.find((item)=>item.name===rr.targetModel).icon" class="q-mr-sm"/>
              </q-item-label>
              <q-item-label caption lines="2">{{ records[0].prompt }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="navigate_next"/>
            </q-item-section>
          </q-item>
        </q-list>
      </transition>

      <div class="col-12 col-md">
        <q-table
          ref="decisionTable"
          grid
          :rows="allPreviewRequests"
          row-key="prompt"
          :filter="filterQuery"
          hide-header
          v-model:pagination="pagination"
          :rows-per-page-options="rowsPerPageOptions"
          :loading="isBusyArena"
          hide-no-data
          hide-pagination
        >
          <template v-slot:top>
            <q-btn
              flat
              size="sm"
              icon-right="history"
              :label="$t('history')"
              @click="showHistory=!showHistory"
              :disable="userSettings.arenaPrompts.length===0 || (userSettings.arenaPrompts.length===1 && userSettings.arenaPrompts[0].length===0)"
            >
            </q-btn>
            <q-space v-if="$q.screen.gt.sm"/>
            <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')"
                     :class="$q.screen.gt.sm? 'q-mx-md': ''" v-if="allPreviewRequests.length > 0">
              <template v-slot:append>
                <q-icon name="search"/>
              </template>
            </q-input>
            <q-pagination
              v-if="allPreviewRequests.length > 0"
              v-model="pagination.page"
              :max="pagesNumber"
              direction-links
              flat
              input
              :size="!$q.screen.gt.sm? 'sm': ''"
              color=""
            />
          </template>
          <template v-slot:item="props">
            <div class="q-pa-xs col-xs-12 col-sm-6 col-md-6 col-lg-4 col-xl-3">
              <playground-card-component :key="`${props.row.prompt}-${props.rowIndex}`" :thread="props.row" @update="onUpdate"/>
            </div>
          </template>
        </q-table>
      </div>
    </div>

  </q-page>
</template>

<script setup lang="ts">
import {computed, onMounted, Ref, ref, watch,} from 'vue';
import {
  countTokens,
  PromptUIType, runPromptTemplate,
  supportedModels,
} from 'src/stores/prompts';
import {useRouter} from 'vue-router';
import { storeToRefs } from 'pinia';
import {
  userSettings,
  saveUserSettings,
  isBusyArena, loadUserSettings,
  useUserStore
} from 'stores/user-store';
import {useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import PlaygroundCardComponent from 'components/PlaygroundCardComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import {handleCtrlEnter} from 'src/utils/keyboard'

// connectFunctionsEmulator(functions, "localhost", 5001);
const analytics = getAnalytics();
const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const router = useRouter();
const showHistory = ref(false);
const isPromptOptimized = ref(false);
const userStore = useUserStore();

const { credit: creditData, isSubscriber } = storeToRefs(userStore);


const pagesNumber = computed(() => {
  return Math.ceil(allPreviewRequests.value.length / pagination.value.rowsPerPage);
})

const notValid = computed(() => {
  return !(!!draftRequest.value.prompt.trim() && draftRequest.value.targetModels.length > 0);
})

watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});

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

const allPreviewRequests = ref<PromptUIType[]>([]);
const inputRef = ref<HTMLInputElement | null>(null);

watch(allPreviewRequests, (val) => {
  isBusyArena.value = val.some((item) => item.isBusy);
}, {deep: true});

function sendPlaygroundPrompts() {
  inputRef.value.resetValidation();
  allPreviewRequests.value = [];
  userSettings.value.arenaPrompts.unshift(allPreviewRequests.value);
  logEvent(analytics, 'PP_run_playground', {
    targetModels: draftRequest.value.targetModels,
    prompt: draftRequest.value.prompt
  });
  userSettings.value.lastArenaModels = draftRequest.value.targetModels;
  draftRequest.value.targetModels.forEach((model) => {
    const promptRequest: Ref<PromptUIType> = ref({
      prompt: draftRequest.value.prompt,
      targetModel: model,
      previewResults: {
        before: '',
        after: '',
        type: '',
      },
      features: ['no_before_preview', 'preview', 'arena'],
      isBusy: true,
    });
    allPreviewRequests.value.push(promptRequest.value);
    runPromptTemplate(promptRequest.value, {}, t, $q, () => {
      promptRequest.value.isBusy = false;
      allPreviewRequests.value = allPreviewRequests.value.sort((a, b) => {
        if (a.isBusy && !b.isBusy) {
          return 1;
        }
        if (b.isBusy && !a.isBusy) {
          return -1;
        }
        if (a.isBusy && b.isBusy) {
          return 0;
        }
        return a.timeElapsed - b.timeElapsed;
      });
    }, isPromptOptimized.value ? promptRequest.value.features : ['template_run']);
  });
  resetAllPrompts();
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
const promptForm = ref(null);

function sortByElapsedTime(rows, sortBy, descending) {
  const data = [...rows]
  console.log('sss')
  data.sort((a: PromptUIType, b: PromptUIType) => {
    return a.timeElapsed -b.timeElapsed;
  })
  return data
}

watch(() => $q.screen.name, () => {
  pagination.value.rowsPerPage = getItemsPerPage()
})


const rowsPerPageOptions = computed(() => {
  return $q.screen.gt.xs
    ? $q.screen.gt.sm ? [3, 6, 9] : [3, 6]
    : [3]
})


const draftRequest = ref({prompt: userSettings.value.lastUnfinishedArenaPrompt, targetModels: userSettings.value.lastArenaModels});

function resetAllPrompts() {
  draftRequest.value.prompt = '';
  inputRef.value.resetValidation();
}

const creditCounter = computed(() => {
  let featureCosts = 0;
  draftRequest.value.targetModels.forEach((model) => {
    featureCosts += (supportedModels.find((supportedModel) => supportedModel.name === model)?.credits || 0) + (creditData.value.creditSource ? 0 : 1) + (isPromptOptimized.value ? 1 : 0);
  });
  return featureCosts
});

onMounted(() => {
  loadUserSettings($q);
  userSettings.value.unreadNewFeatures = userSettings.value.unreadNewFeatures.filter((item) => item !== 'arena');
  draftRequest.value.targetModels = userSettings.value.lastArenaModels;
})

watch(draftRequest, (val) => {
  userSettings.value.lastUnfinishedArenaPrompt = draftRequest.value.prompt;
}, {deep: true});


const onUpdate = (thread: PromptUIType) => {
  const index = allPreviewRequests.value.findIndex(item => item.targetModel === thread.targetModel);
  allPreviewRequests.value.splice(index, 1, thread);
}

const tabModel = ref('text');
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
