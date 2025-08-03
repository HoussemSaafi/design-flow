<template>
  <transition
    appear
    enter-active-class="animated zoomIn"
    leave-active-class="animated zoomOut"
  >
    <q-expansion-item
      group="topgroup"
      :label="bigHeader"
      :caption="bigExamples"
      :icon="isComplete?'mdi-script-text-outline':'edit'"
      :label-lines="2"
      :caption-lines="2"
      v-if="draftFewShotPrompt"
      popup
      :header-class="`q-pa-lg text-bold ${isComplete? '': 'text-negative'}`"
      :default-opened="isOpen"
    >
      <q-separator/>
      <q-card-section horizontal :class="$q.screen.lt.sm ? 'column' : 'row'">
        <!--        <q-card-actions vertical> -->
        <!--          <q-btn flat round icon="save" /> -->
        <!--          <q-btn flat round icon="unfold_less" /> -->
        <!--          <q-btn flat round color="red" icon="delete_forever" /> -->
        <!--        </q-card-actions> -->
        <!--        <q-separator vertical/> -->
        <q-card
          :id="`thread-${draftFewShotPrompt.id}`" flat
          class="col"
        >
          <q-list>
            <q-expansion-item
              group="somegroup"
              icon="directions"
              :label="$t('instruction_prompt')"
              :caption="$t('instruction_prompt_description')"
              default-opened
              :header-class="!!draftFewShotPrompt.prompt.instruction ? '': 'text-negative'"
            >
              <q-card>
                <q-card-section>
                  <q-input
                    ref="inputRef"
                    outlined
                    counter
                    :rules="[val => val.trim().length >= 5 || $t('prompt_too_short')]"
                    lazy-rules
                    v-model="draftFewShotPrompt.prompt.instruction"
                    :label="$t('instruction_prompt')"
                    type="textarea"
                    :loading="previewRequest && previewRequest.isBusy"
                    @keydown="handleCtrlEnter"
                    @keyup="triggerAutoComplete"
                    @focus="handleCtrlEnter"
                    :shadow-text="autoCompletePrompt()"
                    :readonly="previewRequest && previewRequest.isBusy"
                  >
                    <template v-slot:counter>
                      <div v-if="countTokens(draftFewShotPrompt.prompt.instruction) > 1">
                        {{ countTokens(draftFewShotPrompt.prompt.instruction) }}
                        {{ $t('tokens') }}
                      </div>
                    </template>
                  </q-input>
                  <PromptsTab :thread="previewRequest" @tab-switch="onTabSwitch" v-if="previewRequest && !previewRequest.isBusy && ((previewRequest.results && previewRequest.results.length > 1) || previewRequest.previewResults)"/>
                </q-card-section>
                <q-card-actions>
                  <q-btn color="primary" flat
                         :label="$t('optimize_instruction_prompt')"
                         :icon="`img:${$q.dark.isActive?'PromptPerfect-dark.svg':'PromptPerfect-light.svg'}`"
                         :disable="countTokens(draftFewShotPrompt.prompt.instruction)===0"
                         @click="optimizeInstruction"
                         :loading="previewRequest && previewRequest.isBusy"
                         class="full-width"
                  />
                </q-card-actions>
                <q-list>
                  <q-item>
                    <q-item-section avatar>
                      <q-icon name="translate"/>
                    </q-item-section>
                    <q-item-section>
                      <q-item-label>
                        {{ $t(`targetLanguage`) }}
                      </q-item-label>
                      <q-item-label caption>
                        {{ $t(`targetLanguage_description`) }}
                      </q-item-label>
                    </q-item-section>
                    <q-item-section side>
                      <q-select
                        v-model="draftFewShotPrompt.targetLanguage"
                        :options="languageMap"
                        emit-value
                        map-options
                        borderless
                        use-chips
                        stack-label
                        dense
                      >
                        <template v-slot:selected-item="scope">
                          <q-chip
                            removable
                            dense
                            @remove="scope.removeAtIndex(scope.index)"
                            :tabindex="scope.tabindex"
                            class="q-ma-none"
                            v-if="scope.opt.label"
                          >
                            <q-avatar icon="toll" v-if="scope.opt.label !== 'English'"/>
                            {{ scope.opt.label }}
                            <q-tooltip>{{ $t('language_code_is') }} "{{ scope.opt.value }}"</q-tooltip>
                          </q-chip>
                        </template>
                      </q-select>
                    </q-item-section>
                  </q-item>
                  <q-item>
                    <q-item-section avatar>
                      <q-icon name="o_casino"/>
                    </q-item-section>
                    <q-item-section>
                      <q-item-label>
                        {{ $t(`resultCount_feature`) }}
                      </q-item-label>
                      <q-item-label caption>
                        {{ $t(`resultCount_description_v1`) }}
                      </q-item-label>
                    </q-item-section>
                    <q-item-section side>
                      <q-input v-model="draftFewShotPrompt.resultCount" type="number" min="1" max="4"
                               :rules="[val => 5 > val > 0 || $t('resultCount_val_error')]"/>
                    </q-item-section>
                  </q-item>
                </q-list>

              </q-card>
            </q-expansion-item>
            <q-separator/>
            <q-expansion-item
              group="somegroup"
              icon="category"
              :label="$t('examples_prompt')"
              :caption="$t('examples_prompt_description')"
              :header-class="!!examplePrompt ? '': 'text-negative'"
            >
              <q-table

                ref="decisionTable"
                :columns="columns"
                flat
                :no-data-label="$t('no_example')"
                :rows="draftFewShotPrompt.prompt.examples"
                :filter="filterQuery"
                v-model:pagination="pagination"
                row-key="id">
                <template v-slot:top>
                  <q-btn-group flat>
                    <q-btn-dropdown flat :label="$t('add_examples')" dense icon="add">
                      <q-list>
                        <q-item clickable v-close-popup @click="manualAddExample">
                          <q-item-section>
                            <q-item-label>{{ $t('manual_input') }}</q-item-label>
                          </q-item-section>
                        </q-item>
                        <q-item clickable v-close-popup @click="uploadCSV">
                          <q-item-section>
                            <q-item-label>{{ $t('upload_csv') }}</q-item-label>
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </q-btn-dropdown>
                    <q-btn icon="delete_forever" color="negative" flat @click="deleteAllExamples"/>
                  </q-btn-group>
                  <q-space/>

                  <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')">
                    <template v-slot:append>
                      <q-icon name="search"/>
                    </template>
                  </q-input>

                </template>
                <template v-slot:body="props">
                  <q-tr :props="props">
                    <q-td key="input" :props="props">
                      {{ props.row.input }}
                      <q-popup-edit
                        :ref="(el) => { props.row.input === NEW_DATA_INPUT && attachInputRef(el as QPopupEdit) }"
                        :model-value="props.row.input"
                        v-slot="scope"
                        buttons
                        @save="(nVal, oVal) => { updateDatasetInput(nVal, oVal, props.row) }
                        "
                        @hide="clearNewRow(props.row.input)"
                        :validate="validateInput"
                      >
                        <q-input
                          v-model="scope.value"
                          dense
                          autofocus
                          counter
                          @keyup.enter="scope.set"
                          :error="errorInput"
                          :error-message="errorMessageInput"
                        />
                      </q-popup-edit>
                    </q-td>
                    <q-td key="output" :props="props">
                      {{ props.row.output }}
                      <q-popup-edit
                        :ref="(el) => { props.row.output === NEW_DATA_OUTPUT && attachOutputRef(el as QPopupEdit) }"
                        :model-value="props.row.output"
                        v-slot="scope"
                        buttons
                        @save="(nVal, oVal) => { updateDatasetOutput(nVal, oVal, props.row)}"
                        @hide="clearNewRow(props.row.output)"
                        :validate="validateOutput"
                      >
                        <q-input
                          v-model="scope.value"
                          dense
                          autofocus
                          counter
                          @keyup.enter="scope.set"
                          :error="errorOutput"
                          :error-message="errorMessageOutput"
                        />
                      </q-popup-edit>

                    </q-td>
                  </q-tr>
                </template>

              </q-table>

            </q-expansion-item>
            <q-separator/>
            <q-expansion-item
              group="somegroup"
              icon="mode_standby"
              :label="$t('target_prompt')"
              :caption="$t('target_prompt_description')"
              :header-class="!!targetPrompt ? '': 'text-negative'"
            >
              <q-card>
                <q-card-section>
                  <q-input counter
                           minlength="5"
                           v-model="draftFewShotPrompt.prompt.target" filled
                           :label="$t('target_prompt')"
                           type="textarea">
                    <template v-slot:counter>
                      <div v-if="countTokens(draftFewShotPrompt.prompt.target) > 1">
                        {{ countTokens(draftFewShotPrompt.prompt.target) }}
                        {{ $t('tokens') }}
                      </div>
                    </template>
                  </q-input>

                </q-card-section>
              </q-card>

            </q-expansion-item>
            <q-separator/>
            <q-item>
              <q-item-section avatar>
                <q-icon name="straighten"/>
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t('token_length_stats') }}</q-item-label>
                <q-item-label caption>{{ $t('token_length_stats_description') }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-card-section style="line-height: 0">

              <span v-for="(blockNum, blockType) in numBlocks" :key="blockType" class="cursor-pointer">
                <span :class="`token-block token-block-${blockType}`" v-for="_ in blockNum" :key="_">
                  <q-tooltip>{{ $t(`token_for_${blockType}`) }}</q-tooltip>
                </span>
              </span>
            </q-card-section>
            <q-card-section>
              <q-chip :label="`${$t('token_for_instruct')}: ${countTokens(draftFewShotPrompt.prompt.instruction)}`"
                      color="primary" text-color="white" size="sm" icon="directions"/>
              <q-chip :label="`${$t('token_for_examples')}: ${countTokens(examplePrompt)}`" color="secondary"
                      text-color="black" size="sm" icon="category"/>
              <q-chip :label="`${$t('token_for_target')}: ${countTokens(targetPrompt)}`" color="warning"
                      text-color="black" size="sm" icon="mode_standby"/>
              <q-chip
                :label="`${$t('token_for_free')}: ${4000-countTokens(targetPrompt)-countTokens(examplePrompt)-countTokens(draftFewShotPrompt.prompt.instruction)}`"
                size="sm" icon="crop_free"/>
            </q-card-section>
          </q-list>

        </q-card>
        <q-separator vertical/>
        <transition
          appear
          enter-active-class="animated slideInRight"
          leave-active-class="animated slideOutRight"
        >

          <q-card class="col">
            <q-item>
              <q-item-section avatar>
                <q-icon name="sports_score"/>
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t('Final') }} {{ $t('fewshot_prompt') }}</q-item-label>
                <q-item-label caption>{{ $t('fewshot_prompt_description_short') }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-card-section>
              <q-input counter
                       minlength="5"
                       readonly standout
                       :model-value="generatedFinalPrompt"
                       :label="$t('generated_prompt')"
                       type="textarea" @click="copyPromptToClipboard(generatedFinalPrompt)"
              >
                <template v-slot:counter>
                  <div v-if="countTokens(generatedFinalPrompt) > 1">{{ countTokens(generatedFinalPrompt) }}
                    {{ $t('tokens') }}
                  </div>
                </template>
                <q-tooltip>{{ $t("copy_to_clipboard") }}</q-tooltip>
              </q-input>
            </q-card-section>
            <q-list>
              <q-item>
                <q-item-section avatar>
                  <q-icon name="view_in_ar"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`check_output_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`check_output_description`) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-btn-dropdown flat
                                  :icon="supportedModels.find(item=> item.name===draftFewShotPrompt.targetModel).icon"
                                  :label="$t(draftFewShotPrompt.targetModel)" auto-close>
                    <q-list>
                      <q-item clickable v-for="model in supportedModels.filter(item=>item.modality==='text')"
                              :key="model.name" @click="draftFewShotPrompt.targetModel=model.name">
                        <q-item-section avatar>
                          <q-icon :name="model.icon"/>
                        </q-item-section>
                        <q-item-section>
                          {{ $t(model.name) }}
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-btn-dropdown>
                </q-item-section>
                <q-item-section side>
                  <q-btn icon="play_arrow" round flat color="primary"
                         @click="showPreview"
                  ></q-btn>
                </q-item-section>
              </q-item>
              <q-item clickable v-ripple @click="sendToJCTab(generatedFinalPrompt)">
                <q-item-section avatar>
                  <q-icon :name="$q.dark.isActive ? 'img:JinaChatWhite.svg' : 'img:JinaChatBlack.svg'"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`jinachat_streamline_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`jinachat_streamline_description`) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item clickable v-ripple @click="addPromptService">
                <q-item-section avatar>
                  <q-icon name="webhook" :color="isServicePromptAlready?'primary':''"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`deploy_prompt_as_service_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`deploy_prompt_as_service_description`) }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-separator/>
              <q-item clickable v-for="(item, index) in supportedFeatures"
                      v-ripple
                      :key="item.name" tag="label">
                <q-item-section avatar>
                  <q-icon :name="`o_${item.icon}`"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`${item.name}_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`${item.name}_description`) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side top>
                  <q-toggle v-model="draftFewShotPrompt.features" :val="item.name">
                  </q-toggle>
                </q-item-section>
              </q-item>
              <q-item clickable>
                <q-item-section avatar>
                  <q-icon name="format_list_numbered"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`max_num_example_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`max_num_example_description`) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side top>
                  <q-input v-model.number="draftFewShotPrompt.maxNumExamples" dense type="number" :min="1"
                           :max="draftFewShotPrompt.prompt.examples.length"/>
                </q-item-section>
              </q-item>
              <q-item clickable>
                <q-item-section avatar>
                  <q-icon name="o_start"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`inject_start_text_feature`) }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t(`inject_start_text_description`) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side top>
                  <q-input v-model="draftFewShotPrompt.injectStartText" dense
                           placeholder="Let's think step by step."/>
                </q-item-section>
              </q-item>

            </q-list>
            <q-inner-loading :showing="!draftFewShotPrompt.prompt.instruction || !examplePrompt"
                             class="lock-blur" size="0">
              <template v-slot>
                <q-list dense class="q-pa-lg">
                  <q-item-label header>{{ $t('fill_instruct_example') }}</q-item-label>
                  <q-item :class="draftFewShotPrompt.prompt.instruction?'':'text-negative'">
                    <q-item-section avatar>
                      <q-icon :name="draftFewShotPrompt.prompt.instruction?'task_alt':'radio_button_unchecked'"/>
                    </q-item-section>
                    <q-item-section>
                      {{ $t('instruction_prompt') }}
                    </q-item-section>
                  </q-item>
                  <q-item :class="!!examplePrompt?'':'text-negative'">
                    <q-item-section avatar>
                      <q-icon :name="!!examplePrompt?'task_alt':'radio_button_unchecked'"/>
                    </q-item-section>
                    <q-item-section>
                      {{ $t('examples_prompt') }}
                    </q-item-section>
                  </q-item>
                  <q-item :class="!!targetPrompt?'':'text-negative'">
                    <q-item-section avatar>
                      <q-icon :name="!!targetPrompt?'task_alt':'radio_button_unchecked'"/>
                    </q-item-section>
                    <q-item-section>
                      {{ $t('target_prompt') }}
                    </q-item-section>
                  </q-item>
                </q-list>
              </template>
            </q-inner-loading>
          </q-card>
        </transition>
        <q-separator vertical v-if="!!previewRequest"/>
        <transition
          appear
          enter-active-class="animated slideInRight"
          leave-active-class="animated slideOutRight"
        >
          <q-card class="col" ref="previewResultRef" v-if="!!previewRequest && !!previewRequest.previewResults">
            <q-card-actions align="right">
              <q-btn icon="close" flat round @click="previewRequest=null"/>
            </q-card-actions>
            <q-card-section>
              <text-preview-component
                class="q-mx-md"
                v-if="previewRequest && supportedModels.find(model => model.name === previewRequest.targetModel).modality === 'text'"
                :user-input="previewRequest.prompt"
                :model-output="previewRequest.previewResults.after"
                :model-name="previewRequest.targetModel"
                :timeElapsed="previewRequest.timeElapsed"
                :show-model-avatar="true"
                :stream="!previewRequest.previewResults.after"
                :stream-messages="previewRequest.previewResults?.afterStream"
                :show-as-dialog="true"
              />
            </q-card-section>

          </q-card>
        </transition>
      </q-card-section>
      <q-separator/>
      <q-card-actions align="right">
        <q-btn icon="delete_forever" color="negative" flat round @click="deleteThread"/>
      </q-card-actions>
    </q-expansion-item>
  </transition>
</template>

<script lang="ts" setup>
import {computed, PropType, Ref, ref, watch, nextTick} from 'vue';
import {
  countTokens,
  FewShotPromptResponseType, getOptimizedPromptStreamlineStep,
  PromptUIType,
  runPromptTemplate,
  supportedModels,
  FewShotExampleType,
} from 'stores/prompts';
import {useI18n} from 'vue-i18n';
import {copyToClipboard, event, extend, useQuasar} from 'quasar';
import type { QPopupEdit } from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import BulkCSVFewShotDialogComponent from 'components/BulkCSVFewShotDialogComponent.vue';
import {userSettings} from 'stores/user-store';
import NewParametricPromptComponent from 'components/NewParametricPromptComponent.vue';
import {useRouter} from 'vue-router';
import useJinaChatUtils from '../composables/useJinaChatUtils';
import {findOverlap, languageMap, updateAutoCompletePrompt} from 'stores/common';
import debounce from 'lodash/debounce';
import stopAndPrevent = event.stopAndPrevent;
import PromptsTab from 'components/prompts/PromptsTab.vue';

const emit = defineEmits(['update', 'delete']);

const analytics = getAnalytics();
const $q = useQuasar();

const {t} = useI18n({useScope: 'global'})
const props = defineProps({
  thread: {
    type: Object as PropType<FewShotPromptResponseType>,
    required: true,
  },
  isOpen: {
    type: Boolean,
    default: false,
  }
});

const {sendToJCTab} = useJinaChatUtils()

const draftFewShotPrompt: Ref<FewShotPromptResponseType> = ref(props.thread)

const examplePrompt = computed(() => {
  let examples = draftFewShotPrompt.value.prompt.examples;
  if (draftFewShotPrompt.value.features?.includes('random_example')) {
    // shuffle examples
    examples = examples.sort(() => Math.random() - 0.5);
  }
  if (draftFewShotPrompt.value.maxNumExamples) {
    examples = examples.slice(0, draftFewShotPrompt.value.maxNumExamples);
  }
  const examplePromptSingleLine = examples.map((example) => {
    return `${example.input}: ${example.output}`
  }).join('\n')

  const examplePromptMultiLine = examples.map((example, idx) => {
    return `
<!--start-example${idx + 1}-input-->
${example.input}
<!--end-example${idx + 1}-input-->
<!--start-example${idx + 1}-output-->
${example.output}
<!--end-example${idx + 1}-output-->`
  }).join('').trim()

  if (draftFewShotPrompt.value.features?.includes('singleline_example')) {
    return examplePromptSingleLine
  } else {
    return examplePromptMultiLine
  }
})

const targetPrompt = computed(() => {
  if (!draftFewShotPrompt.value.prompt.target) {
    return ''
  }
  const targetSingleLine = draftFewShotPrompt.value.prompt.target + ':'

  const targetMultiLine = `
<!--start-input-->
${draftFewShotPrompt.value.prompt.target}
<!--end-input-->
<!--start-output-->
`.trim()

  if (draftFewShotPrompt.value.features?.includes('singleline_example')) {
    return targetSingleLine
  } else {
    return targetMultiLine
  }
})

const generatedFinalPrompt = computed(() => {
  if (!examplePrompt.value || !targetPrompt.value || !draftFewShotPrompt.value.prompt.instruction) {
    return ''
  }

  const injectStart = draftFewShotPrompt.value.injectStartText || ''

  if (draftFewShotPrompt.value.features?.includes('singleline_example')) {
    return `${draftFewShotPrompt.value.prompt.instruction}
${examplePrompt.value}
${targetPrompt.value} ${injectStart}
    `.trim()
  } else {
    return `${draftFewShotPrompt.value.prompt.instruction}
${examplePrompt.value}
${targetPrompt.value}
${injectStart}
    `.trim()
  }

});

const supportedFeatures = ref([
  {
    name: 'singleline_example',
    icon: 'space_bar'
  },
  {
    name: 'random_example',
    icon: 'casino'
  }

])
const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: 6,
})
const pagesNumber = computed(() => {
  return Math.ceil(draftFewShotPrompt.value.prompt.examples.length / pagination.value.rowsPerPage);
})
const columns = [
  {name: 'input', label: t('Input'), field: 'input', align: 'left', sortable: true},
  {name: 'output', label: t('Output'), field: 'output', align: 'left', sortable: true},
]

function copyPromptToClipboard(prompt: string) {
  return copyToClipboard(prompt).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
    logEvent(analytics, 'PP_copy_prompt_from_promptbox_to_clipboard', {
      'original_prompt': draftFewShotPrompt.value.prompt.instruction,
      'optimized_prompt': JSON.stringify(props.thread.prompt),
      'target_model': props.thread.targetModel,
    });
  });
}

const previewRequest: Ref<PromptUIType> = ref(null);

const numBlocks = computed(() => {
  const maxToken = 4000;
  const maxBlocks = 400;
  const result = {
    instruct: Math.ceil(countTokens(draftFewShotPrompt.value.prompt.instruction) / maxToken * maxBlocks),
    examples: Math.ceil(countTokens(examplePrompt.value) / maxToken * maxBlocks),
    target: Math.ceil(countTokens(targetPrompt.value) / maxToken * maxBlocks),
    free: 0,
  }
  result.free = maxBlocks - result.instruct - result.examples - result.target;
  return result
})

const previewResultRef = ref<HTMLDivElement>();

function showPreview() {
  previewRequest.value = {
    prompt: generatedFinalPrompt.value,
    targetModel: draftFewShotPrompt.value.targetModel,
  }
  runPromptTemplate(previewRequest.value, {}, t, $q)
  if ($q.screen.lt.sm) {
    nextTick(() => {
      previewResultRef.value?.$el.scrollIntoView();
    })
  }
}

function optimizeInstruction() {
  previewRequest.value = {
    prompt: draftFewShotPrompt.value.prompt.instruction,
    targetModel: draftFewShotPrompt.value.targetModel,
    targetLanguage: draftFewShotPrompt.value.targetLanguage,
    resultCount: draftFewShotPrompt.value.resultCount,
    features: ['fewshot', 'no_spam']
  }
  getOptimizedPromptStreamlineStep(previewRequest.value, t, $q, () => {
    draftFewShotPrompt.value.prompt.instruction = previewRequest.value.promptOptimized;
  });
}

const bigHeader = computed(() => {
  return draftFewShotPrompt.value.prompt.instruction || t('incompleteFewShot')
})

const bigExamples = computed(() => {
  if (examplePrompt.value) {
    return `${t('includes')} ${draftFewShotPrompt.value.prompt.examples.length} ${t('examples')}`
  } else {
    return ''
  }
})

const isServicePromptAlready = computed(() => {
  return userSettings.value.promptServices.some(service => service.prompt === generatedFinalPrompt.value)
})

const router = useRouter();

function addPromptService() {
  if (isServicePromptAlready.value) {
    router.push('/services');
    return;
  }
  const injectStart = draftFewShotPrompt.value.injectStartText || '';
  const prompt = draftFewShotPrompt.value.features?.includes('singleline_example') ?
`${draftFewShotPrompt.value.prompt.instruction}
${examplePrompt.value}
{targetPrompt} ${injectStart}
`.trim() :
`${draftFewShotPrompt.value.prompt.instruction}
${examplePrompt.value}
{targetPrompt}
${injectStart}
`.trim();

  $q.dialog({
    component: NewParametricPromptComponent,
    componentProps: {
      prompt: prompt,
      model: draftFewShotPrompt.value.targetModel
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
}

const isComplete = computed(() => {
  return !!draftFewShotPrompt.value.prompt.instruction && !!examplePrompt.value;
})

function deleteThread() {
  $q.dialog({
    title: t('delete_decision'),
    message: t('delete_decision_confirm'),
    cancel: true,
    persistent: true
  }).onOk(() => {
    emit('delete', draftFewShotPrompt.value.id);
    logEvent(analytics, 'PP_delete_fewshot_prompt');
  })
}

function deleteAllExamples() {
  $q.dialog({
    title: t('delete_examples'),
    message: t('delete_examples_confirm'),
    cancel: true,
    persistent: true
  }).onOk(() => {
    draftFewShotPrompt.value.prompt.examples = [];
    logEvent(analytics, 'PP_delete_fewshot_examples');
  })
}

// empty string for new row
const NEW_DATA_INPUT = '';
const NEW_DATA_OUTPUT = '';

const newDataInputRef = ref<QPopupEdit | null>(null);
const newDataOutputRef = ref<QPopupEdit | null>(null);
const errorInput = ref(false)
const errorMessageInput = ref('')
const errorOutput = ref(false)
const errorMessageOutput = ref('')

function attachInputRef(el: QPopupEdit) {
  newDataInputRef.value = el;
}

function attachOutputRef(el: QPopupEdit) {
  newDataOutputRef.value = el;
}

function manualAddExample() {
  // Create a new row with empty strings
  const newRow: FewShotExampleType = {
    input: NEW_DATA_INPUT,
    output: NEW_DATA_OUTPUT,
  };

  if (draftFewShotPrompt.value.prompt.examples) {
    // Insert the new row into the table's data
    draftFewShotPrompt.value.prompt.examples?.unshift(newRow);

    // go to first page
    pagination.value.page = 1;

    // Use a timeout to ensure that the row is fully rendered before focusing and opening the popup edit
    nextTick(() => {
      // Access the q-popup-edit component using the ref
      const keyComponentRef = newDataInputRef.value;

      // Activate the key popup edit for the new row
      keyComponentRef?.show();

      // setting creating status
      draftFewShotPrompt.value.isCreatingNewData = true;
    });
  }
}

function validateInput (val: string) {
  // check if empty
  if (val.trim() === '') {
    errorInput.value = true;
    errorMessageInput.value = t('input_cannot_be_empty');
    return false;
  }

  // check if input is already exist
  const isKeyExist = draftFewShotPrompt.value.prompt.examples?.find(item => item.input === val);
  if (isKeyExist) {
    errorInput.value = true;
    errorMessageInput.value = t('input_already_exist');
    return false;
  }

  // everything is correct
  errorInput.value = false;
  errorMessageInput.value = '';
  return true;
}

function validateOutput (val: string) {
  // check if empty
  if (val.trim() === '') {
    errorOutput.value = true;
    errorMessageOutput.value = t('output_cannot_be_empty');
    return false;
  }

  // everything is correct
  errorOutput.value = false;
  errorMessageOutput.value = '';
  return true;
}

function clearNewRow (val: string) {
  // if nothing is set on input area, that mean user want to cancel.
  if (val === '' && draftFewShotPrompt.value.isCreatingNewData) {
    // remove the new row at the top
    draftFewShotPrompt.value.prompt.examples?.shift();
    // reset the status
    draftFewShotPrompt.value.isCreatingNewData = false;
  }
  // reset the input error messages
  errorInput.value = false;
  errorMessageInput.value = '';

  // reset the output error messages
  errorOutput.value = false;
  errorMessageOutput.value = '';
}

async function updateDatasetInput(newInput: string, oldInput: string, row: FewShotExampleType) {
  // the input value is stored locally
  row.input = newInput;
  if (draftFewShotPrompt.value.isCreatingNewData) {
    // popup the output field for user to edit
    const outputComponentRef = newDataOutputRef.value;
    outputComponentRef?.show();
    return;
  }
}

function updateDatasetOutput(newValue: string, oldOutput: string, row: FewShotExampleType) {
  // the output value is stored locally
  row.output = newValue;
  if (draftFewShotPrompt.value.isCreatingNewData) {
    // reset the status
    draftFewShotPrompt.value.isCreatingNewData = false;
  }
}

const onTabSwitch = (id: string) => {
  if(!id.includes('opt-prompt-')) return
  draftFewShotPrompt.value.prompt.instruction = previewRequest.value.results[Number(id.split('-').pop())].promptOptimized;
}

watch(draftFewShotPrompt, () => {
  emit('update', draftFewShotPrompt.value)
}, {deep: true})

function uploadCSV() {
  $q.dialog({
    component: BulkCSVFewShotDialogComponent,
    componentProps: {
      promptID: draftFewShotPrompt.value.id
    }
  })
  logEvent(analytics, 'PP_show_csv_fewshot_dialog');

}

const inputFillCancelled = ref(false);
const autoCompleteHolder = ref('');
const autoCompleteAllHolders = ref([]);
const lastAutoCompletePrompt = ref('');


function handleCtrlEnter(event: KeyboardEvent) {
  if (!event) return;


  if (event.ctrlKey || event.metaKey) {
    if ((event.key === '[' && autoCompleteAllHolders.value.length === 1) || event.key === ']') {
      updateAutoCompletePromptPromptPage(true);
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
      if (!inputFillCancelled.value && draftFewShotPrompt.value.prompt.instruction.length > 0) {
        stopAndPrevent(event);
        draftFewShotPrompt.value.prompt.instruction += autoCompletePrompt();
        clearAutoComplete(true);
        logEvent(analytics, 'PP_autocomplete', {'tab':'fewshot'});
      }
      break;

    default:
      if (inputFillCancelled.value) {
        inputFillCancelled.value = false;
      }
      if (autoCompleteHolder.value.indexOf(draftFewShotPrompt.value.prompt.instruction) === -1) {
        clearAutoComplete(false);
      }
      break;
  }


}

const triggerAutoComplete = debounce((event) => {
  if (!event) return;

  if (!inputFillCancelled.value && draftFewShotPrompt.value.prompt.instruction.trim().length > 0 && draftFewShotPrompt.value.prompt.instruction.endsWith(' ') && autoCompleteHolder.value.indexOf(draftFewShotPrompt.value.prompt.instruction) === -1) {
    clearAutoComplete();
    updateAutoCompletePromptPromptPage();
  }
}, 800);


function clearAutoComplete(force?: boolean) {
  if (force || lastAutoCompletePrompt.value.trim() !== draftFewShotPrompt.value.prompt.instruction.trim()) {
    autoCompleteHolder.value = '';
    autoCompleteAllHolders.value = [];
    lastAutoCompletePrompt.value = draftFewShotPrompt.value.prompt.instruction;
  }
}

function updateAutoCompletePromptPromptPage(bypassCache?: boolean) {
  let modelDescription = draftFewShotPrompt.value.targetModel
  if (supportedModels.find((model) => model.name === draftFewShotPrompt.value.targetModel)?.modality === 'image') {
    modelDescription += ' a text2image generation model like DALLE.';
  } else if (supportedModels.find((model) => model.name === draftFewShotPrompt.value.targetModel)?.modality === 'text') {
    modelDescription += ' a generation model like ChatGPT.';
  }
  updateAutoCompletePrompt(modelDescription, draftFewShotPrompt.value.prompt.instruction.trim(), autoCompleteHolder, autoCompleteAllHolders, bypassCache);
}


function autoCompletePrompt() {
  if (inputFillCancelled.value === true || draftFewShotPrompt.value.prompt.instruction.length === 0 || !autoCompleteHolder.value) {
    return ''
  }

  // Remove draftRequest.value.prompt if it's at the start of the filtered value
  const overlap = findOverlap(draftFewShotPrompt.value.prompt.instruction, autoCompleteHolder.value);
  if (overlap) {
    const incremental = autoCompleteHolder.value.substring(overlap.length)
    if (draftFewShotPrompt.value.prompt.instruction.endsWith(' ')) {
      return incremental.trim();
    } else {
      return incremental;
    }
  } else {
    return ''
  }
}

</script>
<style lang="scss">

.token-block {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 1px;
  outline-offset: -1px;
  outline: 1px solid $grey-5;
}

.token-block-instruct {
  background-color: $primary;
}

.token-block-examples {
  background-color: $secondary;
}

.token-block-target {
  background-color: $warning;
}

.token-block-free {
  background-color: $grey-1;
}
</style>
