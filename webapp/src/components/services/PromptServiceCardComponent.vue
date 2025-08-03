<template>
  <transition
    appear
    enter-active-class="animated zoomIn"
    leave-active-class="animated zoomOut"
  >
    <q-card
      :id="`thread-${thread._id || thread.prompt}`" flat bordered
      class="decision-card">
      <q-card-section class="q-pa-none text-center">
        <q-btn size="sm" v-if="thread.name" :label="thread.name" no-caps class="full-width" flat square dense/>
        <q-btn
          v-else
          flat dense
          class="full-width"
          square
          no-caps
          color="info"
          size="sm"
          :label="$t('add_service_name_v1')"
          icon-right="edit"
          @click="nameEditable = true"
        />
        <q-popup-edit v-model="draftPrompt.name" v-slot="scope" @update:model-value="updateName">
          <q-input
            v-model="scope.value"
            dense autofocus
            :maxlength="60"
            @keydown="handleCtrlEnter($event, scope.set)"
            @update:model-value="promptServiceStore.checkNameExisting"
            :label="$t('add_service_name2')"
            :rules="[async(val) => (!(await promptServiceStore.checkNameExisting(val)) || val === thread.name) || $t('name_exists')]"
          >
            <template v-slot:append>
              <q-btn flat dense rounded size="sm" icon="check" :disable="promptServiceStore.isNameExisting" @click="scope.set"/>
            </template>
          </q-input>
        </q-popup-edit>
      </q-card-section>
      <q-card-section class="q-pa-none">
        <q-item >
          <q-item-section avatar>
            <q-btn v-if="thread.available" icon="play_circle" size="lg" color="secondary" round flat
                   @click="changeServiceAvailability" :disable="readOnly">
              <q-tooltip>{{ $t('click_to_stop') }}</q-tooltip>
            </q-btn>
            <q-btn v-else icon="stop_circle" size="lg" color="grey" round flat
                   @click="changeServiceAvailability" :disable="readOnly">
              <q-tooltip>{{ $t('click_to_start') }}</q-tooltip>
            </q-btn>
          </q-item-section>
          <q-item-section>

            <q-item-label class="text-bold ellipsis-2-lines q-my-md" lines="2">
              {{ thread.prompt }}
              <q-tooltip max-width="300px">{{ thread.prompt }}</q-tooltip>
            </q-item-label>
            <q-item-label caption lines="2">
              <q-chip
                class="cursor-pointer"
                icon="public"
                size="sm"
                :label="$t('public_access')"
                color="negative"
                text-color="white"
                v-if="openToPublic && thread.available">
                <q-tooltip max-width="200px">{{ $t('public_access_hint') }}</q-tooltip>
              </q-chip>
              <q-chip
                class="cursor-pointer"
                icon="lock"
                color="secondary"
                :label="$t('secret_access')"
                size="sm"
                v-else-if="thread.available">
                <q-tooltip max-width="200px">{{ $t('secret_access_hint') }}</q-tooltip>
              </q-chip>
              <q-chip size="sm" icon="data_usage">
                {{ $t('request_count') }} {{ thread.timesRan }}/{{ thread.timesRan + thread.quota }}
                <q-tooltip>{{ $t('request_tooltip') }}</q-tooltip>
              </q-chip>

              <q-chip
                class="cursor-pointer"
                icon="data_object"
                size="sm"
                :label="item"
                v-for="(item, key) in thread.variableNames" :key="key"/>
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-card-section>
      <q-card-section class="q-pa-none">
        <q-tabs
          v-model="tab"
          dense
          class="text-grey"
          active-color="primary"
          indicator-color="primary"
          align="justify"
          inline-label
          outside-arrows
        >
          <q-tab no-caps name="var-sub" :label="$t('deploy_run')"/>
          <q-tab no-caps name="preview-result" :label="$t('result')"
                 v-if="showPreviewTab"/>
          <q-tab no-caps name="model-select" :label="$t('backend_model')"
                 :icon="supportedModels.find(model => model.name === thread.model)?.icon"/>
          <q-tab no-caps name="prompt"
                 :label="$t('Prompt')"/>
        </q-tabs>
        <q-separator/>
        <q-tab-panels v-model="tab" animated>
          <q-tab-panel name="var-sub" class="q-pa-none">
            <q-list class="q-mt-sm">
              <q-item clickable v-ripple class="text-bold" tag="label">
                <q-item-section>
                  <q-item-label>
                    {{ thread.available ? $t('service_is_running') : $t('service_is_stopped') }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ thread.available ? $t('click_to_stop') : $t('click_to_start') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-toggle :model-value="thread.available" checked-icon="play_arrow"
                            @update:model-value="changeServiceAvailability" unchecked-icon="stop" :disable="readOnly"/>
                </q-item-section>
              </q-item>
              <div v-if="thread.available">
                <q-item tag="label" v-ripple>
                  <q-item-section>
                    <q-item-label>{{ $t('prompt_service_access') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('prompt_service_access_hint') }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-toggle v-model="openToPublic" checked-icon="public" unchecked-icon="lock" :disable="readOnly"/>
                  </q-item-section>
                </q-item>
                <q-item tag="label" v-ripple>
                  <q-item-section>
                    <q-item-label>{{ $t('streaming_output') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('streaming_output_hint') }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-toggle
                      v-if="supportedModels.find(item => item.name === thread.model)?.modality === 'text' && thread.model !== 'cogenerate' "
                      class="float"
                      v-model="isStreaming"
                      color="primary"
                      checked-icon="water"
                      :disable="readOnly"
                    ></q-toggle>
                  </q-item-section>
                </q-item>
                <q-item tag="label" v-ripple>
                  <q-item-section>
                    <q-item-label>{{ $t('service_history') }}

                    </q-item-label>
                    <q-item-label caption>
                      {{ $t('service_history_hint') }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-toggle v-model="recordingHistory" checked-icon="history" :disable="readOnly"/>
                  </q-item-section>
                </q-item>
                <q-space/>
                <q-item clickable v-ripple @click="buyMoreQuota">
                  <q-item-section>
                    <q-item-label>{{ $t('service_quota_v2') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('service_quota_tooltip_v2') }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-icon name="data_saver_on"/>
                  </q-item-section>
                  <q-item-section side class="q-mr-md">
                    {{ thread.quota }}
                  </q-item-section>
                  <q-tooltip>{{ $t('exchange_more') }}</q-tooltip>
                </q-item>
                <q-item>
                  <q-item-section>
                    <q-item-label>{{ $t('handled_request') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('handled_request_hint') }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side class="q-mx-md">
                    {{ thread.timesRan }}
                  </q-item-section>
                </q-item>

                <q-separator class="q-mt-md"/>
                <q-item v-if="thread.variableNames && thread.variableNames.length>0">
                  <q-item-section>
                    <q-item-label>
                      {{
                        $t('test_run_hint')
                      }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>

                    <q-btn flat dense no-caps icon="upload" :label="$t('upload_variable_by_csv1')"
                           @click="showUploadDialog"></q-btn>
                  </q-item-section>
                </q-item>
                <q-item v-for="variable in thread.variableNames" :key="variable">
                  <q-item-section>
                    <q-input
                      v-model="previewRequest.previewVariables[variable]"
                      :hint="$t('input_value_for_variable')"
                      :label="variable"
                      autogrow
                      clearable
                    />
                  </q-item-section>
                </q-item>
              </div>
            </q-list>

            <q-card-actions v-if="thread.available && withToolbar" class="q-pa-none">
              <q-btn
                class="full-width"
                flat
                icon="api"
                color="primary"
                padding="md"
                @click="showApiAccess(thread)"
                no-caps
                square
                :label="$t('check_api_usage_v2')"
                :disable="readOnly"
              >
                <q-tooltip>{{ $t('check_api_usage_hint') }}</q-tooltip>
              </q-btn>
              <q-btn
                class="full-width"
                flat
                no-caps
                square
                icon="send"
                padding="md"
                :label="`${$t('test_run')} ${previewRequest.timeElapsed? `(${previewRequest.timeElapsed}${$t('seconds')})`: ''}`"
                :disable="Object.keys(previewRequest.previewVariables).length > 0 && Object.values(previewRequest.previewVariables).some(v=>!v)"
                @click="showPreview"
                :loading="previewRequest.isBusy"
              >
                <q-tooltip>{{ $t('run_template_with_vars_without_fee') }}</q-tooltip>
              </q-btn>
            </q-card-actions>

          </q-tab-panel>
          <q-tab-panel name="preview-result">
            <text-preview-component
                :user-input="previewRequest.prompt"
                :stamp="expandLine3(previewRequest.previewVariables)"
                :model-output="previewRequest.previewResults?.after"
                :model-name="previewRequest.targetModel"
                :timeElapsed="previewRequest.timeElapsed"
                :show-model-avatar="true"
                :stream="thread.modelParameters?.['stream']"
                :stream-messages="promptServiceStore.results[thread._id]"
                @done="onTypeDone"
                v-if="supportedModels.find(model => model.name === previewRequest.targetModel)?.modality === 'text'"
              />
            <div
              v-else-if="supportedModels.find(model => model.name === previewRequest.targetModel)?.modality === 'image'">
              <image-preview-component
                :user-input="previewRequest.prompt"
                :stamp="expandLine3(previewRequest.previewVariables)"
                :model-output="previewRequest.previewResults?.after"
                :model-name="previewRequest.targetModel"
                :timeElapsed="previewRequest.timeElapsed"
                :show-model-avatar="true"
                :error="previewRequest.error"
                :is-busy="previewRequest.isBusy"
                @done="onTypeDone"
              />
            </div>
          </q-tab-panel>
          <q-tab-panel name="model-select">
            <div>
              {{ $t('select_model_for_prompt') }}
            </div>
            <q-list class="row" v-for="modality of ['text', 'image']" :key="modality">
              <q-item-label header class="text-overline col-12 q-ma-none">{{ $t(`${modality}_models`) }}</q-item-label>
              <q-card flat v-for="m in supportedModels.filter(model => model.modality === modality)" :key="m.name"
                      class="col-6 col-md-4 cursor-pointer non-selectable q-hoverable"
                      :bordered="thread.model===m.name"
                      @click="updateModel(m.name)"
              >
                <q-btn
                  flat
                  dense
                  v-if="thread.model===m.name && !promptServiceStore.updatingPromptServices[thread._id]"
                  class="absolute-top-right"
                  size="sm"
                  icon="tune"
                  @click.stop="showModelSettings"
                  :disable="readOnly"
                />
                <span class="q-focus-helper"></span>
                <q-item :class="$q.screen.lt.sm ? 'column items-center' : 'row'">
                  <q-item-section avatar>
                    <q-icon :name="m.icon"/>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label lines="1">
                      {{ $t(m.name) }}
                    </q-item-label>
                  </q-item-section>
                  <q-tooltip max-width="200px">{{ $t(m.name + '_description') }}</q-tooltip>
                </q-item>
              </q-card>
            </q-list>
          </q-tab-panel>

          <q-tab-panel name="prompt">
            <q-btn-group flat dense class="q-my-sm">
              <q-btn
                flat dense icon="edit"
                :label="$t('edit_prompt')"
                @click="clickEdit"
              ></q-btn>
            </q-btn-group>
            <prompt-text-component
              :prompt="thread.prompt"
              :previewVariables="previewVariables"
              :model-name="thread.model"
            />

          </q-tab-panel>

        </q-tab-panels>

      </q-card-section>
      <template v-if="withToolbar">
        <q-separator/>
        <q-card-actions class="q-px-md q-py-sm">
          <q-btn flat round color="negative" icon="delete_forever"
                 @click="deleteService" :disable="readOnly">
            <q-tooltip>{{ $t('delete_prompt_service') }}</q-tooltip>
          </q-btn>
          <q-space/>
          <q-btn flat round icon="dynamic_feed" :loading="duplicating" @click="duplicateService">
            <q-tooltip>{{ $t('duplicate_prompt_service') }}</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            icon="history"
            :disabled="!recordingHistory"
            @click="showHistory"
          >
            <q-tooltip v-if="recordingHistory">{{ $t('service_history_hint') }}</q-tooltip>
            <q-tooltip v-else>{{ $t('service_history_disable_hint') }}</q-tooltip>
          </q-btn>
        </q-card-actions>
      </template>
      <q-inner-loading :showing="promptServiceStore.updatingPromptServices[thread._id] || thread.isBusy"
                       :label="$t('updating_service_config')"
                       class="lock-blur"/>
    </q-card>

  </transition>

</template>
<script lang="ts" setup>
import {supportedModels} from 'stores/prompts';
import {usePromptServiceStore} from 'src/stores/prompt-service';
import {useI18n} from 'vue-i18n';
import {computed, PropType, ref, toRefs} from 'vue';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useQuasar} from 'quasar';
import {PromptServiceResponse, PreviewResultRequest} from 'src/types/prompt-service';
import TextPreviewComponent from '../TextPreviewComponent.vue';
import PromptTextComponent from '../PromptTextComponent.vue';
import PromptServiceAPIDialog from './PromptServiceAPIDialog.vue';
import ModelSettingsDialog from '../ModelSettingsDialog.vue';
import BuyQuotaDialog from '../BuyQuotaDialog.vue';
import RequestHistoryDialog from './RequestHistoryDialog.vue';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';
import VariablesCSVDialog from './VariablesCSVDialog.vue';
import {handleCtrlEnter} from 'src/utils/keyboard';
import PromptServiceEditDialog from './PromptServiceEditDialog.vue';


const analytics = getAnalytics();
const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const promptServiceStore = usePromptServiceStore();
const tab = ref('var-sub');

const props = defineProps({
  thread: {
    type: Object as PropType<PromptServiceResponse>,
    required: true,
    mutable: true,
  },
  withToolbar: {
    type: Boolean,
    default: true,
  },
  readOnly: {
    type: Boolean,
    default: false,
  }
});
const {thread} = toRefs(props);
const emit = defineEmits<{
  (e: 'update:thread', thread: any, event: string, done?: any): void
}>();

const openToPublic = computed({
  get: () => thread.value.openToPublic,
  set: (val) => {
    emit('update:thread', {id: thread.value._id, openToPublic: val}, 'PP_service_update_public_accessible');
  }
});

const recordingHistory = computed({
  get: () => thread.value.recording || false,
  set: (val) => {
    emit('update:thread', {id: thread.value._id, recording: val}, 'PP_service_update_history_recoding');
  }
});

function expandLine3(previewVariables: Record<string, string>) {
  return previewVariables ? Object.entries(previewVariables)
    .map(([key, value]) => `${key}="${value}"`)
    .join(', ') : '';
}

const previewRequest = ref<PreviewResultRequest>({
  id: '',
  prompt: '',
  targetModel: '',
  previewResults: {
    type: '',
    after: '',
    before: '',
  },
  previewVariables: {},
});
const showPreviewTab = ref(false);

async function showPreview() {
  previewRequest.value = {
    id: thread.value._id,
    prompt: thread.value.prompt,
    targetModel: thread.value.model,
    previewVariables: previewRequest.value.previewVariables,
    previewResults: {
      type: supportedModels.find(model => model.name === thread.value.model)?.modality || '',
      after: '',
      before: '',
    },
  };

  logEvent(analytics, 'PP_service_test_run', {
    stage: 'start',
  });

  showPreviewTab.value = true;
  tab.value = 'preview-result';
  await promptServiceStore.executePromptService(previewRequest.value, () => {
    // tab.value = 'preview-result';
  }, thread.value.modelParameters?.stream);
  logEvent(analytics, 'PP_service_test_run', {
    stage: 'success',
  });
}

async function changeServiceAvailability() {
  const currentAvailability = thread.value.available;
  emit('update:thread', {
    id: thread.value._id,
    available: !currentAvailability,
  }, 'PP_service_change_availability', !currentAvailability && showApiAccess);
}

function showApiAccess(service: PromptServiceResponse) {
  logEvent(analytics, 'PP_service_open_api_access_dialog');
  $q.dialog({
    component: PromptServiceAPIDialog,
    componentProps: {
      prompt: service,
      previewSettings: previewRequest.value.previewVariables,
      updatePromptServiceAccess: (val: boolean) => {
        thread.value.openToPublic = val;
      }
    },
  })
}

function updateModel(value: string) {
  if (thread.value.model === value) {
    showModelSettings();
    return;
  }
  emit('update:thread', {
    id: thread.value._id,
    model: value
  }, 'PP_service_update_model');
}

const regex = /(?:\$|\{|\[)[\w\p{L}]+(?=\s|\}|\])/gu;
const previewVariables = computed(() => extractVariables(thread.value.prompt));

function extractVariables(prompt: string) {
  let match;
  const newVariables = [];
  const result: Record<string, string> = {};
  while ((match = regex.exec(prompt)) !== null) {
    const variable = match[0].slice(1);
    newVariables.push(variable);
    if (variable in result) {

    } else {
      result[variable] = '';
    }
  }
  return result;
}

const draftPrompt = ref({
  prompt: thread.value.prompt,
  previewVariables: {...previewVariables.value},
  name: thread.value.name,
});


function showModelSettings() {
  logEvent(analytics, 'PP_service_open_model_settings_dialog');
  $q.dialog({
    component: ModelSettingsDialog,
    componentProps: {
      prompt: thread.value,
    },
  });
}

function buyMoreQuota() {
  logEvent(analytics, 'PP_service_open_request_quota_dialog');
  $q.dialog({
    component: BuyQuotaDialog,
    componentProps: {
      prompt: thread.value,
    },
  });
}

async function deleteService() {
  logEvent(analytics, 'PP_service_delete_service', {
    stage: 'start',
  });
  $q.dialog({
    title: t('confirm'),
    message: t('delete_service_confirm'),
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    thread.value.isBusy = true;
    try {
      await promptServiceStore.deletePromptService(thread.value._id);
    } finally {
      thread.value.isBusy = false;
      logEvent(analytics, 'PP_service_delete_service', {
        stage: 'success',
      });
    }
  });
}

function onTypeDone() {
  previewRequest.value.previewResults!.after = promptServiceStore.results[thread.value._id].join('');
}

const isStreaming = computed({
  get: () => thread?.value.modelParameters?.stream || false,
  set: (value) => {
    emit('update:thread', {
      id: thread.value._id,
      modelParameters: {
        ...thread?.value.modelParameters,
        stream: value
      }
    }, 'PP_service_update_streaming_output');
  }
});

const showHistory = () => {
  logEvent(analytics, 'PP_service_view_history', {
    id: thread.value._id,
  });
  $q.dialog({
    component: RequestHistoryDialog,
    componentProps: {
      prompt: thread.value,
      allHistory: false,
    },
  });
}

const nameEditable = ref(false);
const updateName = () => {
  const isChanged = draftPrompt.value.name && draftPrompt.value.name !== thread.value.name;
  if (isChanged) {
    if (promptServiceStore.isNameExisting) {
      draftPrompt.value.name = thread.value.name;
      $q.notify({
        message: t('name_exists'),
        color: 'negative',
        icon: 'error',
      });
      return;
    }
    emit('update:thread', {
      id: thread.value._id,
      name: draftPrompt.value.name,
    }, 'PP_service_update_prompt', () => {
      nameEditable.value = false;
    });
  } else {
    nameEditable.value = false;
  }
}

const duplicating = ref(false);
const duplicateService = async () => {
  duplicating.value = true;
  try {
    await promptServiceStore.createPromptService({...thread.value});
  } finally {
    duplicating.value = false;
  }
}

const showUploadDialog = () => {
  $q.dialog({
    component: VariablesCSVDialog,
    componentProps: {
      prompt: thread.value,
    },
  }).onOk((data: { variable: string, value: string }[]) => {
    data.forEach(item => {
      previewRequest.value.previewVariables[item.variable] = item.value;
    })
  });
}
const clickEdit = () => {
  $q.dialog({
    component: PromptServiceEditDialog,
    componentProps: {
      prompt: thread.value,
    },
  }).onOk((data?: string) => {
    if (data) {
      emit('update:thread', {
        id: thread.value._id,
        prompt: data,
      }, 'PP_service_update_prompt');
    }
  });
}
</script>
