<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-dialog maximized v-model="mobileInputDialog"
              transition-show="slide-up"
              transition-hide="slide-down">
      <q-card>
        <q-card-section
          :class="`row justify-between items-center`">
          <div style="width: 80%">
            <div class="text-h6">
              <q-icon :name="supportedModels.find((m) => m.name === sharedDraftRequest.targetModel)?.icon"
                      class="q-mr-sm"/>
              {{ $t(supportedModels.find((m) => m.name === sharedDraftRequest.targetModel)?.name) }}
            </div>
            <div class="text-caption">
              {{ $t(supportedModels.find((m) => m.name === sharedDraftRequest.targetModel)?.name + '_description') }}
            </div>
          </div>
          <q-btn icon="close" @click="mobileInputDialog=false" flat round v-ripple/>
        </q-card-section>
        <q-separator/>
        <q-card-section>
          <InputComponent :creditData="creditData" :is-mobile-dialog="true" :done="() => mobileInputDialog=false"/>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-pull-to-refresh @refresh="refreshDecisions">
      <q-card-section>
        <div class="text-h6 q-mb-md">
          {{ $t("Prompts") }}
          <badge-component badge-type="general"/>
        </div>
        {{ $t("auto_prompt_description") }}
      </q-card-section>
      <q-banner dense inline-actions rounded class="bg-warning text-dark" v-if="creditData.remaining<=3">
        <template v-slot:avatar>
          <q-icon name="monetization_on"/>
        </template>
        {{ $t("you_have") }} {{ creditData.remaining }} {{ $t("you_have2") }}
        <template v-slot:action>
          <q-btn flat :label="$t('buy_more')" to="/billing"/>
        </template>
      </q-banner>
      <!-- top menu -->
      <InputComponent v-if="$q.screen.gt.sm" :creditData="creditData" @sendRequest="resetViewToFirst"/>
      <!-- List of threads -->
      <div v-if="shownPrompts.length===0 || showHelp" class="q-my-xl">
        <q-btn
          v-if="shownPrompts.length>0" flat icon="close" class="q-ml-lg" round
          @click="showHelp=false">
          <q-tooltip>{{ $t('close_show_help') }}</q-tooltip>
        </q-btn>
        <div class="row justify-center">
          <div class="col-10">
            <div class="row justify-center">
              <h5 class="text-weight-thin">
                {{ $t("try_some_examples") }}
              </h5>
            </div>
            <div class="row items-start justify-center">
              <example-card-component :prompt="item" v-for="item in examplePrompts" :key="item"
                                      :click-callback="(prompt)=>{sharedDraftRequest = prompt;showHelp=shownPrompts.length===0}"/>
            </div>
          </div>
        </div>
      </div>

      <q-table
        v-else
        ref="decisionTable"
        :grid="!userSettings.showPromptsAsTable"
        :rows="shownPrompts"
        flat
        row-key="id"
        :columns="columns"
        :visibleColumns="userSettings.visibleColumnsPromptsTable"
        :filter="filterQuery"
        :hide-header="!userSettings.showPromptsAsTable"
        v-model:pagination="pagination"
        :rows-per-page-options="rowsPerPageOptions"
        :loading="isBusyPrompts"
      >
        <template v-slot:header="props">
          <q-tr :props="props">
            <q-th
              v-for="col in props.cols"
              :key="col.name"
              :props="props"
            >
              {{ col.label }}
            </q-th>
          </q-tr>
        </template>
        <template v-slot:top="props">
          <div class="row full-width">
            <q-btn-group flat>
              <q-btn flat size="sm" icon="school" :label="$t('examples')"
                     @click="showHelp=true">
                <q-tooltip>{{ $t('show_help') }}</q-tooltip>
              </q-btn>

              <q-btn
                flat
                size="sm"
                :icon="userSettings.showPromptsAsTable? 'dashboard': 'border_all'"
                :label="$q.screen.lt.sm?'': userSettings.showPromptsAsTable? $t('card_view'):$t('table_view')"
                @click="userSettings.showPromptsAsTable = !userSettings.showPromptsAsTable"
              >
              </q-btn>
              <q-btn-dropdown flat size="sm" v-if="!userSettings.showPromptsAsTable"
                              icon="o_visibility"
              >
                <q-list>
                  <q-item
                    v-close-popup
                    clickable
                    @click="setAllExpanded(false)">
                    <q-item-section>
                      <q-item-label>
                        <q-avatar icon="horizontal_rule">
                        </q-avatar>
                        {{ $t('mini_view') }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                  <q-item
                    v-close-popup
                    clickable
                    @click="setAllExpanded(true)">
                    <q-item-label>
                      <q-avatar icon="density_small">
                      </q-avatar>
                      {{ $t('full_view') }}
                    </q-item-label>
                  </q-item>
                  <q-item
                    v-close-popup
                    clickable
                    @click="setAllExpanded(true); setAllHorizontal(true)">
                    <q-item-label>
                      <q-avatar icon="vertical_split">
                      </q-avatar>
                      {{ $t('vertical') }}
                    </q-item-label>
                  </q-item>
                  <q-item
                    v-close-popup
                    clickable
                    @click="setAllExpanded(true); setAllHorizontal(false)">
                    <q-item-label>
                      <q-avatar icon="horizontal_split">
                      </q-avatar>
                      {{ $t('horizontal') }}
                    </q-item-label>
                  </q-item>
                </q-list>
              </q-btn-dropdown>

              <q-btn
                flat
                :icon="props.inFullscreen ? 'fullscreen_exit' : 'fullscreen'"
                @click="props.toggleFullscreen"
                size="sm"
                :label="$q.screen.lt.sm?'':props.inFullscreen ? $t('exit_fullscreen') : $t('fullscreen')"
              />
              <q-btn
                flat
                size="sm"
                icon="archive"
                :label="$q.screen.lt.sm?'':$t('archive')"
                @click="exportXlsx"
                :disable="!shownPrompts.length"
              >
                <q-tooltip>{{ $t('archive_long_v2') }}</q-tooltip>
              </q-btn>
              <q-btn
                flat
                size="sm"
                icon="upload"
                :label="$q.screen.lt.sm?'':$t('upload_csv')"
                @click="showCSVDialog"
              >
                <q-tooltip>{{ $t('upload_csv_tooltip') }}</q-tooltip>
              </q-btn>


            </q-btn-group>
            <q-chip icon="hourglass_empty" :label="bulkPromptsFromCSV.length +' '+ $t('pending')" size="xs"
                    v-if="bulkPromptsFromCSV.length>0" class="non-selectable cursor-pointer"/>
            <q-space v-if="$q.screen.gt.sm"/>
            <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')"
                     :class="$q.screen.gt.sm? 'q-mx-md': ''">
              <template v-slot:append>
                <q-icon name="search"/>
              </template>
            </q-input>
            <q-pagination
              v-model="pagination.page"
              :max="pagesNumber"
              direction-links
              flat
              input
              :size="!$q.screen.gt.sm? 'sm': ''"
              color=""
            />

          </div>
          <div class="row full-width justify-end" v-if="userSettings.showPromptsAsTable">
            <q-select
              borderless
              dense
              options-dense
              use-chips
              stack-label
              v-model="userSettings.visibleColumnsPromptsTable"
              :options="columns"
              :label="$t('visible_columns')"
              multiple
              emit-value
              map-options
            >
              <template v-slot:option="{ itemProps, opt, selected, toggleOption }">
                <q-item v-bind="itemProps">
                  <q-item-section>
                    <q-item-label>{{ opt.label }}</q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-toggle :model-value="selected" @update:model-value="toggleOption(opt)"/>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>
        </template>
        <template v-slot:body="props" v-if="userSettings.showPromptsAsTable">
          <prompt-table-row-component :root-props="props" :key="props.row.id" :thread="props.row"/>

        </template>
        <template v-slot:item="props" v-else>
          <div class="q-pa-xs col-xs-12 col-sm-6 col-md-6 col-lg-4 col-xl-3">
            <card-component v-model:thread="props.row" :key="props.row.id"/>
          </div>
        </template>
      </q-table>


    </q-pull-to-refresh>
    <q-inner-loading :showing="fab" class="lock-blur" size="0"/>
    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-fab
        v-model="fab"
        vertical-actions-align="right"
        color="primary"
        :text-color="$q.dark.isActive? 'black': 'white'"
        icon="add"
        direction="up"
        :label="$t('create_new_optimization')"
        label-position="left"
        v-if="$q.screen.lt.md"
        :external-label="userSettings.createFromFloatingButton"
      >
        <q-fab-action v-for="(item, index) in supportedModels"
                      :key="index"
                      external-label
                      label-position="left"
                      color="primary"
                      :text-color="$q.dark.isActive? 'black': 'white'"
                      @click="clickFabButton(item.name);"
                      :icon="item.icon"
                      :label="$t(item.name)"/>
      </q-fab>
    </q-page-sticky>
  </q-page>
</template>

<script setup lang="ts">
import {computed, onBeforeMount, ref, watch,} from 'vue';
import {
  bulkPromptsFromCSV,
  examplePrompts,
  exportXlsx, PromptUIType, sharedDraftRequest, supportedModels,
} from 'src/stores/prompts';
import {
  userSettings,
  saveUserSettings,
  loadUserSettings,
  loadThreads,
  isBusyPrompts,
  useUserStore
} from 'stores/user-store';
import {useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import CardComponent from 'components/CardComponent.vue';
import InputComponent from 'components/InputComponent.vue';
import ExampleCardComponent from 'components/ExampleCardComponent.vue';
import BulkCSVDialogComponent from 'components/BulkCSVDialogComponent.vue';
import PromptTableRowComponent from 'components/PromptTableRowComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import { storeToRefs } from 'pinia';

// connectFunctionsEmulator(functions, "localhost", 5001);
const analytics = getAnalytics();
const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const userStore = useUserStore();

const { credit: creditData } = storeToRefs(userStore);

const showHelp = ref(false);
const fab = ref(false);
const mobileInputDialog = ref(false);

const pagesNumber = computed(() => {
  return Math.ceil(shownPrompts.value.length / pagination.value.rowsPerPage);
})

const shownPrompts = computed(() => {
  return userSettings.value.prompts.filter(prompt => showThread(prompt));
})

function clickFabButton(modeKey) {
  userSettings.value.createFromFloatingButton = true;
  userSettings.value.lastPromptSettings.targetModel = modeKey;
  const tmpReq = ref({
    prompt: '',
    features: userSettings.value.lastPromptSettings.features,
    iterations: userSettings.value.lastPromptSettings.iterations,
    targetModel: modeKey,
  })
  sharedDraftRequest.value = tmpReq.value;
  mobileInputDialog.value = true;

  logEvent(analytics, 'PP_click_fab_small_screen', {
    analysis: modeKey,
  });
}


watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});


function setAllHorizontal(view: boolean) {
  shownPrompts.value.forEach(thread => {
    thread.isHorizontal = view;
  });
}

function refreshDecisions(done?: () => void) {
  loadUserSettings($q);
  if (!navigator.onLine) {
    done?.();
    return;
  }

  isBusyPrompts.value = true;
  Promise.all([loadThreads(), userStore.loadCredits()])
    .then(() => {
      saveUserSettings($q);

      logEvent(analytics, 'PP_refresh_threads', {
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
      logEvent(analytics, 'PP_refresh_threads', {
        stage: 'failure',
      });
    }).finally(() => {
    done?.();
    isBusyPrompts.value = false;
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


function setAllExpanded(expand: boolean) {
  shownPrompts.value.forEach(thread => {
    thread.expanded = expand;
  });
}

function getItemsPerPage() {
  if (userSettings.value.showPromptsAsTable) {
    return 20;
  }
  if ($q.screen.lt.sm) {
    return 5
  }
  if ($q.screen.lt.md) {
    return 10
  }
  return 15
}

const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: getItemsPerPage()
})


watch(() => $q.screen.name, () => {
  pagination.value.rowsPerPage = getItemsPerPage()
})

const rowsPerPageOptions = computed(() => {
  return [5, 10, 20, 50]
})

function showCSVDialog() {
  $q.dialog({
    component: BulkCSVDialogComponent,
  })
  logEvent(analytics, 'PP_show_csv_dialog');

}

onBeforeMount(() => {
  refreshDecisions();
});

function includesAny(array, values) {
  return values.some(value => array.includes(value));
}

function showThread(prompt: PromptUIType) {
  const featuresToCheck = ['streamline', 'no_op', 'fewshot', 'arena', 'no_before_preview'];
  return !includesAny(prompt.features, featuresToCheck);
}

function resetViewToFirst() {
  showHelp.value = false;
  pagination.value.page = 1;
}


const columns = [
  {
    name: 'createdAt',
    label: t('timestamp'),
    field: 'createdAt',
    value: 'createdAt',
    align: 'left',
    sortable: true,
    classes: 'q-table--col-auto-width'
  },
  {
    name: 'targetModel',
    label: t('TargetModel'),
    field: 'targetModel',
    value: 'targetModel',
    align: 'left',
    sortable: true,
    classes: 'q-table--col-auto-width'
  },
  {
    name: 'prompt',
    label: t('original_prompt'),
    value: 'prompt',
    field: 'prompt',
    align: 'left',
    sortable: true,
    style: 'max-width: 100px; white-space: pre-wrap;'
  },
  {
    name: 'promptOptimized1',
    label: t('optimized_prompt1'),
    field: 'promptOptimized1',
    value: 'promptOptimized1',
    align: 'left',
    sortable: true,
    style: 'max-width: 300px; white-space: pre-wrap;'
  },
  {
    name: 'promptOptimized2',
    label: t('optimized_prompt2'),
    field: 'promptOptimized2',
    value: 'promptOptimized2',
    align: 'left',
    sortable: true,
    style: 'max-width: 300px; white-space: pre-wrap;'
  },
  {
    name: 'promptOptimized3',
    label: t('optimized_prompt3'),
    field: 'promptOptimized3',
    value: 'promptOptimized3',
    align: 'left',
    sortable: true,
    style: 'max-width: 300px; white-space: pre-wrap;'
  },
  {
    name: 'promptOptimized4',
    label: t('optimized_prompt4'),
    field: 'promptOptimized4',
    value: 'promptOptimized4',
    align: 'left',
    sortable: true,
    style: 'max-width: 300px; white-space: pre-wrap;'
  },

  {
    name: 'features', label: t('features'), field: 'features', align: 'left',
    value: 'features',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewBefore', label: t('before_prompt_result_v1'), field: 'preview', align: 'left',
    value: 'previewBefore',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewAfter', label: t('after_prompt_result_v1'), field: 'preview', align: 'left',
    value: 'previewAfter',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewAfter1', label: t('previewAfter1'), field: 'preview', align: 'left',
    value: 'previewAfter1',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewAfter2', label: t('previewAfter2'), field: 'preview', align: 'left',
    value: 'previewAfter2',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewAfter3', label: t('previewAfter3'), field: 'preview', align: 'left',
    value: 'previewAfter3',
    style: 'max-width: 50px; white-space: pre-wrap;'
  },
  {
    name: 'previewAfter4', label: t('previewAfter4'), field: 'preview', align: 'left',
    value: 'previewAfter4',
    style: 'max-width: 50px; white-space: pre-wrap;'
  }
]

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
