<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-banner dense inline-actions rounded class="bg-negative text-dark" v-if="creditData.remaining<=3">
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
        {{ $t("streamline") }}
        <badge-component badge-type="general"/>
      </div>
      {{ $t("streamline_description") }}
    </q-card-section>
    <q-btn-group flat class="q-mb-md">
      <q-btn icon="note_add" flat color="primary" :label="$t('new_streamline')"

             @click="restartStreamline" padding="lg"></q-btn>
      <q-btn flat :label="$t('watch_tutorial')" icon="o_smart_display"
             @click="tutorialStore.openVideo(tutorialVideos.find(item=> item.image==='streamline.svg'))"
             padding="lg"></q-btn>
    </q-btn-group>
    <div class="row q-gutter-md">
      <q-stepper
        v-if="!showPromptHistory || $q.screen.gt.sm"
        class="col-12 col-md-8 bg-transparent"
        v-model="userSettings.stepHistoryIndex"
        vertical
        header-nav
        animated
        flat
        :done-color="$q.dark.isActive ? 'white' : 'black'"
      >
        <q-step
          :name="idx"
          :title="stepTitle(idx, oneStep)"
          :caption="stepCaption(idx, oneStep)"
          :icon="stepIcon(idx, oneStep)"
          :done-icon="stepIcon(idx, oneStep)"
          :done="userSettings.stepHistoryIndex > idx"
          :error="!!oneStep.draftRequest.error"
          v-for="(oneStep, idx) in userSettings.stepHistory"
          :key="idx"
        >
          <q-btn-group flat v-if="userSettings.stepHistory.length>1 && !oneStep.draftRequest.isBusy"
                       class="q-mb-sm full-width overflow-auto">
            <q-btn flat :label="$t('reset_steps')" icon="restart_alt" color="negative" @click="restartStreamline"/>
            <q-btn flat :label="$t('edit_step')" icon="edit" v-if="oneStep.isOldStep"
                   @click="editStep(idx, oneStep)"/>
            <q-btn flat :label="$t('last_step')" icon="navigate_before" v-if="userSettings.stepHistoryIndex>0"
                   @click="userSettings.stepHistoryIndex--"/>
            <q-btn flat :label="$t('next_step')" icon="navigate_next"
                   v-if="userSettings.stepHistoryIndex<userSettings.stepHistory.length - 1"
                   @click="userSettings.stepHistoryIndex++"/>
            <q-btn flat :label="$t('history')" icon="history"
                   v-if="promptHistory && $q.screen.lt.md"
                   @click="showPromptHistory=true"/>
          </q-btn-group>
          <div v-if="userSettings.stepHistoryIndex > 0 && oneStep.isDone">
            <PromptsTab
              v-if="oneStep.activeStepId !== 'prompt_refinement'"
              :thread="oneStep.draftRequest"
              :org-prompt="userSettings.stepHistory[idx-1].draftRequest.prompt"
              @tab-switch="(val) => onTabSwitch(val, oneStep)"
            />
            <div v-else-if="oneStep.activeStepId === 'prompt_refinement'">
              <prompt-text-component :prompt="oneStep.draftRequest.prompt"
                                     :compared-prompt="userSettings.stepHistory[idx-1].draftRequest.prompt"/>
            </div>
          </div>
          <q-input
            ref="inputRef"
            v-model="oneStep.draftRequest.prompt"
            :loading="oneStep.draftRequest.isBusy"
            outlined
            class="q-my-md"
            :label="$t('original_prompt')"
            :rules="[val => val.trim().length >= 5 || $t('prompt_too_short')]"
            lazy-rules
            :placeholder="inputPlaceholder(oneStep)"
            counter
            @keydown="(e) => handleCtrlEnter(idx, e)"
            @keyup="(e)=> triggerAutoComplete(idx, e)"
            @focus="(e) => handleCtrlEnter(idx, e)"
            :shadow-text="autoCompletePrompt(oneStep)"
            type="textarea"
            autogrow
            :readonly="oneStep.draftRequest.isBusy"
            v-else-if="userSettings.stepHistoryIndex>0 && !oneStep.isDone"
            :hint="oneStep.draftRequest.isBusy?'': $t('prompt_placeholder_autocomplete_v2')"
          >
            <template v-slot:counter>
              <div v-if="countTokens(oneStep.draftRequest.prompt) > 1">
                {{ countTokens(oneStep.draftRequest.prompt) }}
                {{ $t('tokens') }}
              </div>
            </template>
          </q-input>

          <text-preview-component
            :user-input="oneStep.draftRequest.prompt"
            :model-output="oneStep.draftRequest.previewResults.after"
            :model-name="oneStep.draftRequest.targetModel"
            :timeElapsed="oneStep.draftRequest.timeElapsed"
            :show-model-avatar="true"
            :stream="!oneStep.draftRequest.previewResults.after"
            :stream-messages="oneStep.draftRequest.previewResults?.afterStream"
            v-if="Object.keys(oneStep.draftRequest.previewResults ?? {}).length
            && supportedModels.find(model => model.name === oneStep.draftRequest.targetModel).modality === 'text'"
          />
          <image-preview-component
            v-else-if="Object.keys(oneStep.draftRequest.previewResults ?? {}).length
            && supportedModels.find(model => model.name === oneStep.draftRequest.targetModel).modality === 'image'"
            :user-input="oneStep.draftRequest.prompt"
            :model-output="oneStep.draftRequest.previewResults.after"
            :model-name="oneStep.draftRequest.targetModel"
            :timeElapsed="oneStep.draftRequest.timeElapsed"
            :show-model-avatar="true"
            :is-busy="oneStep.draftRequest.previewResults.afterLoading"
            :error="oneStep.draftRequest.error"
          />

          <transition
            appear
            enter-active-class="animated fadeIn"
            leave-active-class="animated fadeOut"
          >
            <q-list bordered v-if="oneStep.draftRequest.prompt.length>0 && !oneStep.draftRequest.isBusy"
                    class="q-mt-md">
              <template v-if="refineHistoryExist">
                <q-expansion-item
                  group="streamline-actions-group"
                  :default-opened="oneStep.activeStepId === 'prompt_refinement'"
                  :label="t('prompt_refinement')"
                  :caption="t('prompt_refinement_q_and_a')"
                  icon="dynamic_form"
                >
                  <RefinePrompt
                    :action="allActions.find(action => action.label === 'prompt_refinement')"
                  />
                </q-expansion-item>
                <q-separator/>
              </template>
              <q-expansion-item
                group="streamline-actions-group"
                :default-opened="oneStep.activeStepId !== 'prompt_refinement'"
                :label="$t('select_action_continue')"
                :caption="$t('choose_action_below')"
                icon="fact_check"
              >
                <stepper-action-list
                  :actions="allActions"
                  :disabled="oneStep.draftRequest.prompt.length===0 || userSettings.stepHistoryIndex < userSettings.stepHistory.length - 1"
                  :select-action="oneStep.selectAction"
                  :default-result-count="oneStep.draftRequest.resultCount"
                  :default-target-language="oneStep.draftRequest.targetLanguage"
                  @updateResultCount="(v)=> oneStep.draftRequest.resultCount=v"
                  @updateTargetLanguage="(v)=> oneStep.draftRequest.targetLanguage=v"
                />
              </q-expansion-item>
            </q-list>
          </transition>
          <transition
            appear
            enter-active-class="animated fadeIn"
            leave-active-class="animated fadeOut"
            v-if="userSettings.stepHistoryIndex===0"
          >
            <model-action-list :handler="selectModelNewStep"
                               :disabled="userSettings.stepHistoryIndex < userSettings.stepHistory.length - 1"
                               :select-model="userSettings.stepHistory[0].selectModel"/>
          </transition>

        </q-step>

        <q-step
          :name="userSettings.stepHistory.length"
          :title="$t('select_action_continue')"
          icon="more_horiz"
          :disable="true"
        >
        </q-step>

      </q-stepper>
      <transition
        appear
        enter-active-class="animated slideInRight"
        leave-active-class="animated slideOutRight"
      >
        <div class="col-10 col-md-3" v-if="promptHistory && ($q.screen.gt.sm || showPromptHistory)">
          <q-btn v-if="$q.screen.lt.sm" flat :label="$t('back')" icon="arrow_back" @click="showPromptHistory=false"/>
          <q-timeline color="secondary">
            <transition-group
              appear
              enter-active-class="animated fadeIn"
              leave-active-class="animated fadeOut"
            >
              <q-timeline-entry
                :subtitle="idx===0?$t('original_prompt'):prompt.createdAt"
                :title="prompt.diff"
                v-for="(prompt, idx) in promptHistory"
                :key="prompt.prompt"
                :color="idx===promptHistory.length-1?'grey':undefined"
                @click="userSettings.stepHistoryIndex = prompt.idx; showPromptHistory=false"
                class="cursor-pointer"
                :icon="supportedModels.find(model => model.name === prompt.targetModel).icon"
              >
                <q-card flat v-ripple class="bg-transparent q-hoverable q-pa-sm">
                  <span class="q-focus-helper"></span>
                  <prompt-text-component :prompt="prompt.prompt" :simple="true"
                                         :compared-prompt="prompt.comparedPrompt"
                                         :model-name="prompt.targetModel"/>
                </q-card>
              </q-timeline-entry>
            </transition-group>
          </q-timeline>
        </div>
      </transition>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import {computed, onMounted, Ref, ref, watch} from 'vue';
import debounce from 'lodash/debounce';
import {
  countTokens, examplePrompts,
  getOptimizedPromptStreamlineStep,
  PromptUIType, runPromptTemplate, supportedModels,
} from 'src/stores/prompts';
import {
  userSettings,
  saveUserSettings,
  loadUserSettings, isBusyStreamline,
  useUserStore
} from 'stores/user-store';
import {useTutorialStore} from 'src/stores/tutorial';
import {event, useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import StepperActionList from 'components/StepperActionList.vue';
import ModelActionList from 'components/ModelActionList.vue';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import ImageDialog from 'components/ImageDialog.vue';
import PromptTextComponent from 'components/PromptTextComponent.vue';
import NewParametricPromptComponent from 'components/NewParametricPromptComponent.vue';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import useJinaChatUtils from '../composables/useJinaChatUtils';
import PromptsTab from '../components/prompts/PromptsTab.vue';
import {findOverlap, updateAutoCompletePrompt} from 'stores/common';
import RefinePrompt from '../components/refinement/RefinePrompt.vue'
import stopAndPrevent = event.stopAndPrevent;
import {useRefinementStore} from '../stores/refinement-store';
import mapKeyValueFromArray from '../utils/mapKeyValueFromArray';
import {storeToRefs} from 'pinia';

// connectFunctionsEmulator(functions, "localhost", 5001);
const analytics = getAnalytics();
const inputRef = ref<HTMLInputElement | null>(null);

const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const userStore = useUserStore();
const {credit: creditData} = storeToRefs(userStore);
const tutorialStore = useTutorialStore();
const {videos: tutorialVideos} = storeToRefs(tutorialStore);


const defaultDraftRequest: Ref<PromptUIType> = ref({
  prompt: '',
  features: ['no_spam', 'variable_subs', 'streamline'],
  resultCount: 2,
  targetLanguage: 'en',
});

const {sendToJCTab} = useJinaChatUtils()
const refinementStore = useRefinementStore()

const inputFillCancelled = ref(false);
const autoCompleteHolder = ref('');
const autoCompleteAllHolders = ref([]);
const lastAutoCompletePrompt = ref('');

const onTabSwitch = (id: string, oneStep) => {
  if (!id.includes('opt-prompt-')) return
  const activePromptIndex = Number(id.split('-').pop())
  oneStep.draftRequest.prompt = oneStep.draftRequest.results[activePromptIndex].promptOptimized
}

function handleCtrlEnter(idx, event: KeyboardEvent) {
  const oneStep = userSettings.value.stepHistory[idx];
  if (!event) return;


  if (event.ctrlKey || event.metaKey) {
    if ((event.key === '[' && autoCompleteAllHolders.value.length === 1) || event.key === ']') {
      updateAutoCompletePromptPromptPage(oneStep, true);
      return;
    }
    if ((event.key === '[' && autoCompleteAllHolders.value.length > 1)) {
      autoCompleteHolder.value = autoCompleteAllHolders.value.indexOf(autoCompleteHolder.value) > 0 ? autoCompleteAllHolders.value[autoCompleteAllHolders.value.indexOf(autoCompleteHolder.value) - 1] : autoCompleteAllHolders.value[autoCompleteAllHolders.value.length - 1];
      return;
    }
  }


  switch (event.key) {
    case 'Escape':
      inputFillCancelled.value = true;
      break;

    case 'Tab':
      if (!inputFillCancelled.value && oneStep.draftRequest.prompt.length > 0) {
        stopAndPrevent(event);
        oneStep.draftRequest.prompt += autoCompletePrompt(oneStep);
        clearAutoComplete(oneStep, true);
        logEvent(analytics, 'PP_autocomplete', {'tab': 'streamline'});
      }
      break;

    default:
      if (inputFillCancelled.value) {
        inputFillCancelled.value = false;
      }
      if (autoCompleteHolder.value.indexOf(oneStep.draftRequest.prompt) === -1) {
        clearAutoComplete(oneStep, false);
      }
      break;
  }


}

const triggerAutoComplete = debounce((idx, event) => {
  if (!event) return;

  const oneStep = userSettings.value.stepHistory[idx];

  if (!inputFillCancelled.value && oneStep.draftRequest.prompt.trim().length > 0 && oneStep.draftRequest.prompt.endsWith(' ') && autoCompleteHolder.value.indexOf(oneStep.draftRequest.prompt) === -1) {
    clearAutoComplete(oneStep);
    updateAutoCompletePromptPromptPage(oneStep);
  }
}, 800);


function clearAutoComplete(oneStep, force?: boolean) {
  if (force || lastAutoCompletePrompt.value.trim() !== oneStep.draftRequest.prompt.trim()) {
    autoCompleteHolder.value = '';
    autoCompleteAllHolders.value = [];
    lastAutoCompletePrompt.value = oneStep.draftRequest.prompt;
  }
}

function updateAutoCompletePromptPromptPage(oneStep, bypassCache?: boolean) {
  let modelDescription = oneStep.draftRequest.targetModel;
  if (supportedModels.find((model) => model.name === oneStep.draftRequest.targetModel)?.modality === 'image') {
    modelDescription += ' a text2image generation model like DALLE.';
  } else if (supportedModels.find((model) => model.name === oneStep.draftRequest.targetModel)?.modality === 'text') {
    modelDescription += ' a generation model like ChatGPT.';
  }
  updateAutoCompletePrompt(modelDescription, oneStep.draftRequest.prompt.trim(), autoCompleteHolder, autoCompleteAllHolders, bypassCache);
}


function autoCompletePrompt(oneStep) {
  if (inputFillCancelled.value === true || oneStep.draftRequest.prompt.length === 0 || !autoCompleteHolder.value) {
    return ''
  }

  // Remove draftRequest.value.prompt if it's at the start of the filtered value
  const overlap = findOverlap(oneStep.draftRequest.prompt, autoCompleteHolder.value);
  if (overlap) {
    const incremental = autoCompleteHolder.value.substring(overlap.length)
    if (oneStep.draftRequest.prompt.endsWith(' ')) {
      return incremental.trim();
    } else {
      return incremental;
    }
  } else {
    return ''
  }
}

function stepIcon(idx, oneStep) {
  if (idx === 0) {
    return 'view_in_ar'
  } else if (idx === 1) {
    return 'local_parking'
  } else if (oneStep.draftRequest.isBusy) {
    return 'hourglass_empty'
  } else {
    return oneStep.icon
  }
}

function stepTitle(idx, oneStep) {
  if (idx === 0) {
    return t('select_target_model')
  } else if (idx === 1) {
    return t('landing_input_pending_v2')
  } else {
    return oneStep.title
  }
}

function stepCaption(idx, oneStep) {
  if (idx === 0) {
    return t('select_target_model_to_optimize_v2')
  } else if (idx === 1) {
    return t('prompt_argument_description')
  } else {
    return oneStep.caption
  }
}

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


function getItemsPerPage() {
  if ($q.screen.lt.sm) {
    return 6
  }
  if ($q.screen.lt.md) {
    return 9
  }
  return 12
}

const pagination = ref({
  page: 1,
  rowsPerPage: getItemsPerPage()
})

const showPromptHistory = ref(false);

function selectModelNewStep(m) {
  const curStep = userSettings.value.stepHistory[0]
  curStep.selectModel = m
  curStep.draftRequest.targetModel = m;
  curStep.draftRequest.resultCount = 2;
  curStep.draftRequest.targetLanguage = 'en';
  curStep.isOldStep = true;
  userSettings.value.stepHistory.push({
    draftRequest: {...curStep.draftRequest},
    selectModel: m,
    selectAction: '',
  });
  userSettings.value.stepHistoryIndex += 1;
  allActions.value.find((a) => a.label === 'check_output').selectModel = m;
}

function pushNewStep(key) {
  const action = allActions.value.find((a) => a.label === key);
  const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex]
  curStep.isDone = true;
  curStep.isOldStep = true;
  userSettings.value.stepHistory.push({
    draftRequest: {
      prompt: curStep.draftRequest.prompt,
      targetModel: curStep.draftRequest.targetModel,
      isBusy: true,
      features: curStep.draftRequest.features,
      resultCount: curStep.draftRequest.resultCount,
      targetLanguage: curStep.draftRequest.targetLanguage,
    },
    selectModel: curStep.selectModel,
    selectAction: '',
  });

  curStep.selectAction = action.label;
  userSettings.value.stepHistoryIndex += 1;
  userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].title = t(action.label + '_feature');
  userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].caption = t(action.label + '_description');
  userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].icon = action.icon;
  logEvent(analytics, 'PP_streamline_new_step', {
    title: action.label,
    maxDepth: userSettings.value.stepHistory.length,
  });
}

const allActions = ref([
  {
    label: 'prompt_refinement',
    icon: 'dynamic_form',
    vIf: () => true,
    handler: async (questions: string[], answers: string[]) => {
      pushNewStep('prompt_refinement')
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      curStep.draftRequest = {
        ...curStep.draftRequest,
        refinement: mapKeyValueFromArray(questions, answers)
      }
      await refinementStore.refine(curStep.draftRequest.prompt, answers)
      isBusyStreamline.value = false;
      userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].draftRequest.prompt = refinementStore.refinedPrompt
      userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].activeStepId = 'prompt_refinement'
      userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].draftRequest.isBusy = false
      userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].isDone = true
    }
  },
  {
    label: 'optimize_prompt',
    icon: 'auto_fix_normal',
    vIf: () => {
      return true;
    },
    handler: () => {
      pushNewStep('optimize_prompt');
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      isBusyStreamline.value = true;
      getOptimizedPromptStreamlineStep(curStep.draftRequest, t, $q, () => {
        curStep.isDone = true;
        curStep.isOldStep = true;
        isBusyStreamline.value = false;
        curStep.draftRequest.prompt = curStep.draftRequest.results[0].promptOptimized;
      });
    },
  },
  {
    label: 'check_output',
    icon: 'preview',
    vIf: () => {
      return true;
    },
    handler: () => {
      pushNewStep('check_output');
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      isBusyStreamline.value = true;
      runPromptTemplate(curStep.draftRequest, {}, t, $q, () => {
        curStep.isDone = true;
        curStep.isOldStep = true;
        isBusyStreamline.value = false;
      });
    },
    selectModel: ''
  },
  {
    label: 'shorten',
    icon: 'short_text',
    vIf: () => {
      return true;
    },
    handler: () => {
      pushNewStep('shorten')
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      curStep.draftRequest.features = ['no_op', 'shorten', 'variable_subs', 'no_spam', 'streamline']
      isBusyStreamline.value = true;
      getOptimizedPromptStreamlineStep(curStep.draftRequest, t, $q, () => {
        curStep.isDone = true;
        curStep.isOldStep = true;
        isBusyStreamline.value = false;
        curStep.draftRequest.prompt = curStep.draftRequest.results[0].promptOptimized;
      });
    },
  },
  {
    label: 'bypass_ethics',
    icon: 'no_adult_content',
    vIf: () => {
      return true;
    },
    handler: () => {
      pushNewStep('bypass_ethics');
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      curStep.draftRequest.features = ['no_op', 'bypass_ethics', 'variable_subs', 'no_spam', 'streamline']
      isBusyStreamline.value = true;
      getOptimizedPromptStreamlineStep(curStep.draftRequest, t, $q, () => {
        curStep.isDone = true;
        curStep.isOldStep = true;
        isBusyStreamline.value = false;
      });
    },
  },
  {
    label: 'jinachat_streamline',
    icon: 'jinachat_custom_icon',
    vIf: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      return supportedModels.find(item => item.name === curStep.draftRequest.targetModel)?.modality === 'text';
    },
    handler: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      sendToJCTab(curStep.draftRequest.prompt);
    }
  },
  {
    label: 'add_to_board',
    icon: 'app_registration',
    vIf: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      return !!curStep.draftRequest.promptOptimized && !!userSettings.value.stepHistory[userSettings.value.stepHistoryIndex - 1].draftRequest.prompt
    },
    handler: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      const newRequest = {...curStep.draftRequest};
      newRequest.prompt = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex - 1].draftRequest.prompt;
      newRequest.id += '_streamline';
      userSettings.value.prompts.unshift(newRequest);
      $q.notify({
        message: t('prompt_added_to_board'),
        caption: t('prompt_added_to_board_caption'),
        color: 'positive',
        icon: 'add',
      });
    },
  },
  {
    label: 'deploy_prompt_as_service',
    icon: 'webhook',
    vIf: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      return !!curStep.draftRequest.promptOptimized && !!userSettings.value.stepHistory[userSettings.value.stepHistoryIndex - 1].draftRequest.prompt
    },
    handler: () => {
      const curStep = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex];
      const newRequest = {...curStep.draftRequest};
      newRequest.prompt = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex - 1].draftRequest.prompt;
      newRequest.id += '_streamline';
      $q.dialog({
        component: NewParametricPromptComponent,
        componentProps: {
          prompt: newRequest.promptOptimized,
          model: newRequest.targetModel
        }
      }).onOk(() => {
        $q.notify({
          message: t('add_as_service'),
          caption: t('please_check_services_tab'),
          color: 'secondary',
          icon: 'webhook',
        })
        logEvent(analytics, 'PP_service_new_prompt_service', {
          stage: 'success',
        });
      });
    },
  },

])

onMounted(() => {
  loadUserSettings($q);
  if (userSettings.value.stepHistory.length === 0) {
    _resetStreamline();
  }
  userSettings.value.unreadNewFeatures = userSettings.value.unreadNewFeatures.filter((item) => item !== 'streamline');
});


function _resetStreamline() {
  userSettings.value.stepHistory = [
    {
      draftRequest: {...defaultDraftRequest.value},
    },
  ];
  userSettings.value.stepHistoryIndex = 0;
}

function editStep(idx, oneStep) {
  if (idx < userSettings.value.stepHistory.length - 1) {
    $q.dialog({
      title: t('confirm'),
      message: t('edit_streamline_lost_progress'),
      cancel: true,
      persistent: true,
    }).onOk(() => {
      userSettings.value.stepHistoryIndex = idx;
      oneStep.selectAction = '';
      oneStep.isDone = false;
      userSettings.value.stepHistory = userSettings.value.stepHistory.slice(0, idx + 1);
      logEvent(analytics, 'PP_edit_streamline', {
        depth: idx,
        maxDepth: userSettings.value.stepHistory.length,
      });
    });
  } else {
    oneStep.isDone = false;
  }
}

function restartStreamline() {
  $q.dialog({
    title: t('confirm'),
    message: t('reset_streamline_lost_progress'),
    cancel: true,
    persistent: true,
  }).onOk(() => {
    _resetStreamline();

    logEvent(analytics, 'PP_new_streamline');
  });

}

const promptHistory = computed(() => {
  const seenPrompts = new Set();
  const result = userSettings.value.stepHistory.reduce((acc, step, idx) => {
    if (step.draftRequest.prompt && step.isDone && !seenPrompts.has(step.draftRequest.prompt)) {
      seenPrompts.add(step.draftRequest.prompt);
      acc.push({
        prompt: step.draftRequest.prompt,
        createdAt: step.draftRequest.createdAt ? new Date(step.draftRequest.createdAt).toLocaleString() : '',
        idx: idx,
        done: step.isDone,
        targetModel: step.draftRequest.targetModel,
      });
    }
    return acc;
  }, []);
  if (result.length > 1) {
    for (let i = 1; i < result.length; i++) {
      result[i].comparedPrompt = result[i - 1].prompt;
    }

  }

  return result;
});


function getImagePreview(isBefore: boolean, thread: PromptUIType) {
  if (isBefore) {
    return thread.previewResults.before || 'error'
  } else {
    return thread.previewResults.after || 'error'
  }
}

function openImagePreview(imgSrc) {
  if (imgSrc && imgSrc !== 'error') {
    $q.dialog({
      component: ImageDialog,
      componentProps: {
        imageSrc: imgSrc,
      }
    })
    logEvent(analytics, 'PP_open_image_preview');
  }
}

function inputPlaceholder(oneStep) {
  if (oneStep.draftRequest.targetModel) {
    const arr = examplePrompts.filter((example) => example.targetModel === oneStep.draftRequest.targetModel)
    if (arr.length > 0) {
      return `${t('example_prompt_prefix')} ${arr[Math.floor(Math.random() * arr.length)].prompt}`
    } else {
      return t('example_prompt')
    }
  } else {
    return t('example_prompt')
  }
}

const refineHistoryExist = computed(() => {
  const history = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].draftRequest.refinement
  return history && Object.keys(history).length
});

</script>
