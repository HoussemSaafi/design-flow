<template>
  <q-form class="row q-px-sm q-my-lg items-start justify-center q-gutter-y-md"
          ref="promptForm"
          @submit="getOptimizedPrompt(draftRequest, t, $q, router, resetAllPrompts);resetAllPrompts();"
          @reset="resetAllPrompts">
    <div class="col-auto q-py-sm" v-if="!isMobileDialog">
      <q-btn-dropdown flat
                      :color="draftRequest.targetModel? '': 'negative'"
                      :loading="isBusyPrompts"
                      :label="$t(draftRequest.targetModel || 'select_model_v3')"
                      :icon="draftRequest.targetModel? supportedModels.find(model => model.name === draftRequest.targetModel).icon: 'view_in_ar'"
      >
        <q-item clickable v-ripple v-if="!userSettings.hasReadStep1"
                @click="userSettings.hasReadStep1=true">
          <q-item-section>
            <q-item-label>
              {{ $t('step_1') }}
            </q-item-label>
            <q-item-label caption style="max-width: 300px">
              {{ $t('select_target_model_to_optimize_v2') }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="close"/>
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
              <q-item clickable v-close-popup
                      v-for="(item, index) in supportedModels.filter(model => model.modality === modality)"
                      :key="item.name" @click="draftRequest.targetModel=item.name">
                <q-item-section avatar>
                  <q-icon :name="item.icon"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="row items-center">
                    {{ $t(item.name) }}
                    <q-avatar v-if="item.credits>0" text-color="primary" icon="toll"
                              class="q-ml-sm bg-primary text-white" size="xs">
                      <q-tooltip>{{ $t('this_model_costs_extra') }} {{ item.credits }}</q-tooltip>
                    </q-avatar>
                  </q-item-label>
                  <q-item-label caption style="max-width: 300px">
                    {{ $t(`${item.name}_description`) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-tab-panel>
        </q-tab-panels>

      </q-btn-dropdown>
    </div>
    <div class="col-auto q-py-sm" v-if="!isMobileDialog">

      <q-btn-dropdown flat
                      :loading="isBusyPrompts"
                      :label="draftRequest.features.length>0? $t('enabled_features') + ` (${draftRequest.features.length})` : $t('add_features')"
                      :icon="draftRequest.features.length>0? 'o_check_box': 'more_horiz'"
      >
        <q-list >
          <q-item clickable v-ripple v-if="!userSettings.hasReadStep2" @click="userSettings.hasReadStep2=true" >

            <q-item-section>
              <q-item-label>
                {{ $t('step_2') }}
              </q-item-label>
              <q-item-label caption style="max-width: 300px">
                {{ $t('select_addons_for_optimization') }}
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="close"/>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-btn flat :label="$t('reset_all')" icon="clear" text-color="primary" @click="resetAllFeatures"
                     :disable="draftRequest.features.length===0 && draftRequest.iterations===1"/>
            </q-item-section>

          </q-item>
        </q-list>
        <q-tabs
          v-model="tabFeature"
          class="text-grey"
          active-color="primary"
          indicator-color="primary"
          align="justify"
        >

          <q-tab :name="key" :label="$t(`${key}_feature_tab`)" :icon="item.icon"
                 v-for="(item, key) in featureCategories" :key="key"
                 :alert="hasChangedSettings(key)"/>
        </q-tabs>

        <q-separator/>

        <q-tab-panels v-model="tabFeature" animated>
          <q-tab-panel :name="key" v-for="(iitem, key) in featureCategories" :key="key" class="q-pa-none">
            <q-list>
              <template v-if="key==='quality'">
                <q-item>
                  <q-item-section avatar>
                    <q-icon name="o_casino"/>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>
                      {{ $t(`resultCount_feature`) }}
                    </q-item-label>
                    <q-item-label caption style="max-width: 300px">
                      {{ $t(`resultCount_description_v1`) }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-input v-model="draftRequest.resultCount" type="number" min="1" max="4"
                             :rules="[val => 5 > val > 0 || $t('resultCount_val_error')]"/>
                  </q-item-section>
                </q-item>
              </template>

              <q-item clickable v-for="(item, index) in supportedFeatures.filter(feature => feature.category === key)"
                      v-ripple
                      :key="item.name" tag="label">
                <q-item-section avatar>
                  <q-icon :name="`o_${item.icon}`"/>
                </q-item-section>
                <q-item-section>
                  <q-item-label>
                    {{ $t(`${item.name}_feature`) }}
                  </q-item-label>
                  <q-item-label caption style="max-width: 300px">
                    {{ $t(`${item.name}_description`) }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side top>
                  <q-toggle v-model="draftRequest.features" :val="item.name" :checked-icon="item.credits>0?'toll':''">
                    <q-tooltip v-if="item.credits>0">{{
                        `${$t("this_addon_cost")} ${item.credits} ${$t("extra_credits")}`
                      }}
                    </q-tooltip>
                  </q-toggle>
                </q-item-section>
              </q-item>
              <template v-if="key==='quality'">
                <q-item>
                  <q-item-section avatar>
                    <q-icon name="o_repeat"/>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>
                      {{ $t(`iteration_feature`) }}
                    </q-item-label>
                    <q-item-label caption style="max-width: 300px">
                      {{ $t(`iteration_description`) }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
                <q-item>
                  <q-item-section side>
                    <q-icon name="o_fiber_manual_record"/>
                  </q-item-section>
                  <q-item-section>
                    <q-slider
                      v-model="draftRequest.iterations"
                      :min="1"
                      :max="5"
                      label
                    />
                  </q-item-section>
                  <q-item-section side>
                    <q-icon name="o_blur_circular"/>
                  </q-item-section>
                </q-item>
              </template>
              <template v-if="key==='preview'">
                <q-item v-for="(iitem, ikey) in draftRequest.previewVariables" :key="ikey">
                  <q-item-section>
                    <q-input
                      v-model="draftRequest.previewVariables[ikey]"
                      type="text"
                      :hint="$t('input_value_for_variable')"
                      :label="ikey"
                      clearable
                    />
                  </q-item-section>
                </q-item>
              </template>
              <template v-if="key==='language'">
                <q-item>
                  <q-item-section avatar>
                    <q-icon name="translate"/>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>
                      {{ $t(`targetLanguage`) }}
                    </q-item-label>
                    <q-item-label caption style="max-width: 300px">
                      {{ $t(`targetLanguage_description`) }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-select
                      v-model="draftRequest.targetLanguage"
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
              </template>
            </q-list>
          </q-tab-panel>
        </q-tab-panels>
      </q-btn-dropdown>
    </div>
    <div :class="isMobileDialog?'col-12':'col-8 q-mx-md'">
      <div class="row q-gutter-x-md justify-center">

        <div class="col-md-auto q-py-sm" v-if="isImageModel">
          <q-toggle v-model="isInputFileUploader" checked-icon="upload" unchecked-icon="drive_file_rename_outline"
                    :label="isMobileDialog?$t('switch_text_image_upload'): null" @click="resetAllPrompts">
            <q-tooltip>{{ $t("switch_text_image_upload") }}</q-tooltip>
          </q-toggle>
        </div>
        <div :class="isMobileDialog?'col-12':'col-10'">
          <q-file
            v-if="isImageModel && isInputFileUploader"
            v-model="file"
            outlined
            counter
            accept=".jpg, .png, .webp, image/*"
            class="col-11 col-md-8 q-mx-md"
            @rejected="onRejected"
            :label="$t('upload_image_get_prompt')"
            :hint="$t('upload_image_hint')"
            :counter-label="counterLabelFn"
            :clearable="file !== null"
          >
            <template v-slot:prepend v-if="draftRequest.imagePrompt">
              <q-avatar>
                <img :src="draftRequest.imagePrompt" @click="openImagePreview(draftRequest.imagePrompt)"
                     class="cursor-pointer">
              </q-avatar>
            </template>
          </q-file>

          <q-input
            v-else
            ref="inputRef"
            v-model="draftRequest.prompt"
            outlined
            :label="$t('original_prompt')"
            counter
            :rules="[val => val.trim().length >= 5 || $t('prompt_too_short'),
            val=> !!draftRequest.targetModel || $t('target_model_not_selected'),]"
            lazy-rules
            :placeholder="inputPlaceholder"
            class="col-11 col-md-8 q-mx-md"
            :loading="isBusyPrompts"
            @keydown="handleCtrlEnter"
            @focus="handleCtrlEnter"
            @keyup="handleExtractAndComplete"
            :shadow-text="draftRequest.features.includes('autocomplete')?autoCompletePrompt:''"
            :type="isMobileDialog?'textarea':'text'"
            autogrow
          >
            <template v-slot:hint>
              <template v-if="!draftRequest.prompt">
                {{ hintInput }}
              </template>
              <template
                v-else-if="draftRequest.prompt && draftRequest.features.includes('autocomplete') && autoCompletePrompt">
                {{ $t('prompt_placeholder_autocomplete_v2') }}
              </template>
              <template v-else-if="draftRequest.prompt">
                <q-icon name="toll"></q-icon>
                {{ $t('this_prompt_costs') }} <b> {{ creditCounter }} </b> {{ $t('credits') }}.
                <span v-if="creditCounter>1">
            {{ $t('turnoff_features_to_save_credits') }}
          </span>
                <span v-if="Object.keys(draftRequest.previewVariables).length>0" class="row items-center">
                  <span>{{ $t('variables_found') }}: </span>
                  <q-chip :color="item? 'secondary': 'primary'" :text-color="item?'black':'white'"
                          class="cursor-pointer col-auto"
                          :icon="item? 'check': 'data_object'"
                          size="sm"
                          v-for="(item, key) in draftRequest.previewVariables" :key="key">
                    {{ key }}
                    <q-popup-edit v-model="draftRequest.previewVariables[key]" v-slot="scope">
                      <q-input v-model="scope.value" dense autofocus counter @keyup.enter="scope.set"
                               :hint="`${$t('input_value_for_variable')} ${key}`" clearable>
                        <template v-slot:append>
                          <q-icon name="edit"/>
                        </template>
                      </q-input>
                    </q-popup-edit>
                    <q-tooltip v-if="item">{{ item }}</q-tooltip>
                    <q-tooltip v-else>{{ $t('click_to_edit') }}</q-tooltip>
                  </q-chip>
                  <span>{{ $t('optimization_will_keep_those_variables') }}</span>
                </span>
              </template>
            </template>
            <template v-slot:counter>
              <div v-if="countTokens(draftRequest.prompt) > 1">{{ countTokens(draftRequest.prompt) }}
                {{ $t('tokens') }}
              </div>
            </template>
            <template v-slot:append>
              <div v-if="draftRequest.prompt !== ''" class="row items-center">
                <div class="row items-center q-mr-sm non-selectable" style="font-size: 10px" v-if="draftRequest.prompt.length < 20">
                  <q-chip square label="⌘/Ctrl" size="xs" outline/>+<q-chip square label="Enter" size="xs" outline/> {{ $t('to_send') }}
                </div>
                <q-icon  name="close" @click="resetAllPrompts"
                        class="cursor-pointer"/>


                <!--                <div v-else-if="!isMobileDialog" class="text-caption"> -->
                <!--                  <q-badge outline color="primary" label="Shift" class="q-mr-xs"/> -->
                <!--                  + -->
                <!--                  <q-badge outline color="primary" label="Enter"/> -->
                <!--                  {{ $t('to_add_new_line') }} -->
                <!--                </div> -->


              </div>
            </template>
          </q-input>
        </div>
        <div class="col" v-if="!isMobileDialog">
          <q-circular-progress
            show-value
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
                   :color="notValid?'grey':'primary'"
                   type="submit">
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
    <q-btn unelevated icon="send" :disable="notValid"
           color="primary"
           class="full-width q-mt-xl"
           size="lg"
           type="submit" v-if="isMobileDialog">
    </q-btn>

  </q-form>

  <q-btn no-caps icon="toll"
         flat
         padding="xl"
         ripple
         to="/billing"
         :label="$t('manage_credits')" class="full-width" v-if="isMobileDialog">
    <q-linear-progress size="25px" :value="(creditData.total-creditData.remaining)/creditData.total"
                       :color="'secondary'">
      <div class="absolute-full flex flex-center">
        <q-badge color="white" text-color="accent"
                 :label="creditData.remaining > 0 ?`${$t('you_have_used')} ${creditData.total-creditData.remaining}/${creditData.total} ${$t('credits')}`: $t('you_have_used2')"/>
      </div>
    </q-linear-progress>
  </q-btn>
  <q-list v-if="isMobileDialog">
    <q-item clickable v-for="(item, index) in supportedFeatures" v-ripple
            :key="item.name" tag="label">
      <q-item-section avatar>
        <q-icon :name="`o_${item.icon}`"/>
      </q-item-section>
      <q-item-section>
        <q-item-label>
          {{ $t(`${item.name}_feature`) }}
        </q-item-label>
        <q-item-label caption style="max-width: 300px">
          {{ $t(`${item.name}_description`) }}
        </q-item-label>
      </q-item-section>
      <q-item-section side top>
        <q-toggle v-model="draftRequest.features" :val="item.name" :checked-icon="item.credits>0?'toll':''">
          <q-tooltip v-if="item.credits>0">{{
              `${$t("this_addon_cost")} ${item.credits} ${$t("extra_credits")}`
            }}
          </q-tooltip>
        </q-toggle>
      </q-item-section>
    </q-item>
    <q-item>
      <q-item-section avatar>
        <q-icon name="o_repeat"/>
      </q-item-section>
      <q-item-section>
        <q-item-label>
          {{ $t(`iteration_feature`) }}
        </q-item-label>
        <q-item-label caption style="max-width: 300px">
          {{ $t(`iteration_description`) }}
        </q-item-label>
      </q-item-section>
    </q-item>
    <q-item>
      <q-item-section side>
        <q-icon name="o_fiber_manual_record"/>
      </q-item-section>
      <q-item-section>
        <q-slider
          v-model="draftRequest.iterations"
          :min="1"
          :max="5"
          label
        />
      </q-item-section>
      <q-item-section side>
        <q-icon name="o_blur_circular"/>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script lang="ts" setup>
import {computed, PropType, Ref, ref, watch} from 'vue';
import {CreditInfoType, isBusyPrompts, userSettings, useUserStore, } from 'stores/user-store';
import {
  PromptRequestType,
  supportedFeatures,
  supportedModels as originalSupportedModels,
  getOptimizedPrompt,
  sharedDraftRequest, examplePrompts, featureCategories, countTokens
} from 'stores/prompts';
import {useI18n} from 'vue-i18n';
import {useRouter} from 'vue-router';
import {event, useQuasar} from 'quasar';
import ImageDialog from 'components/ImageDialog.vue';
import stopAndPrevent = event.stopAndPrevent;
import {findOverlap, languageMap, updateAutoCompletePrompt} from 'stores/common';
import debounce from 'lodash/debounce';
import {getAnalytics, logEvent} from 'firebase/analytics';


const supportedModels = originalSupportedModels.filter(model => !model.noOptimize);
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const $q = useQuasar();
const emit = defineEmits(['sendRequest']);
defineProps({
  creditData: {
    type: Object as PropType<CreditInfoType>,
    required: true,
    mutable: true,
  },
  isMobileDialog: {
    type: Boolean,
    required: false,
    default: false,
  },
  done: {
    type: Function as PropType<() => void>,
    required: false,
  },
});

const defaultDraftRequest: Ref<PromptRequestType> = ref({
  prompt: userSettings.value.lastUnfinishedPrompt,
  targetModel: userSettings.value.lastPromptSettings.targetModel,
  features: userSettings.value.lastPromptSettings.features,
  iterations: userSettings.value.lastPromptSettings.iterations,
  uiLanguage: userSettings.value.language,
  imagePrompt: '',
  previewVariables: {},
  resultCount: userSettings.value.lastPromptSettings.resultCount || 2,
  targetLanguage: userSettings.value.lastPromptSettings.targetLanguage,
});

const promptForm = ref(null);
const file = ref(null);
const draftRequest = ref({...defaultDraftRequest.value});
const isInputFileUploader = ref(false);

const regex = /(?:\$|\{|\[)[\w\p{L}]+(?=\s|\}|\])/gu;

const userStore = useUserStore();

watch(sharedDraftRequest, (val) => {
  draftRequest.value.prompt = sharedDraftRequest.value.prompt;
  draftRequest.value.targetModel = sharedDraftRequest.value.targetModel;
  draftRequest.value.features = sharedDraftRequest.value.features;
}, {deep: true});

watch(draftRequest, (val) => {
  userSettings.value.lastUnfinishedPrompt = draftRequest.value.prompt;
  if (draftRequest.value.prompt.trim().length === 0) {
    inputRef.value?.resetValidation();
  }
  if (draftRequest.value.features.includes('always_en') && draftRequest.value.features.includes('same_language')) {
    if (draftRequest.value.features.indexOf('always_en') > draftRequest.value.features.indexOf('same_language')) {
      draftRequest.value.features.splice(draftRequest.value.features.indexOf('same_language'), 1);
    } else {
      draftRequest.value.features.splice(draftRequest.value.features.indexOf('always_en'), 1);
    }
  }
  if (!!draftRequest.value.targetLanguage) {
    if (draftRequest.value.features.includes('always_en')) {
      draftRequest.value.features.splice(draftRequest.value.features.indexOf('always_en'), 1);
    }
    if (draftRequest.value.features.includes('same_language')) {
      draftRequest.value.features.splice(draftRequest.value.features.indexOf('same_language'), 1);
    }
  }
  if (supportedModels.find((model) => model.name === draftRequest.value.targetModel)?.language === 'en' && !draftRequest.value.features.includes('always_en')) {
    $q.notify({
      message: `${t(draftRequest.value.targetModel)} ${t('works_best_in_english')}`,
      caption: t('language_may_not_match'),
      color: 'negative',
      icon: 'explicit'
    })
  }
}, {deep: true});

const handleExtractAndComplete = (event) => {
  extractVariables();

  if (!inputFillCancelled.value && draftRequest.value.prompt.trim().length > 0 && autoCompleteHolder.value.indexOf(draftRequest.value.prompt) === -1 && draftRequest.value.prompt.endsWith(' ') && draftRequest.value.features.includes('autocomplete')) {
    triggerAutoComplete(event);
  }
}

const triggerAutoComplete = debounce((event) => {
  if (!event) return;
  clearAutoComplete()
  updateAutoCompletePromptPromptPage();
}, 800);

function extractVariables() {
  let match;
  const newVariables = [];
  while ((match = regex.exec(draftRequest.value.prompt)) !== null) {
    const variable = match[0].slice(1);
    newVariables.push(variable);
    if (variable in draftRequest.value.previewVariables) {

    } else {
      draftRequest.value.previewVariables[variable] = '';
    }
  }

  // Remove variables that are no longer in the prompt
  for (const key of Object.keys(draftRequest.value.previewVariables)) {
    if (!newVariables.includes(key)) {
      delete draftRequest.value.previewVariables[key];
    }
  }

  for (const key of Object.keys(draftRequest.value.previewVariables)) {
    if (draftRequest.value.previewVariables[key] && !draftRequest.value.features.includes('variable_subs')) {
      draftRequest.value.features.push('variable_subs')
    }
  }
}

watch(file, (val) => {
  if (val) {
    convertImageToBase64(file.value).then((base64) => {
      draftRequest.value.imagePrompt = base64;
    });
  } else {
    draftRequest.value.imagePrompt = '';
    imageHeight.value = 0;
    imageWidth.value = 0;
    imageResized.value = false;
  }
});

const imageWidth = ref(0);
const imageHeight = ref(0);
const imageResized = ref(false);

function convertImageToBase64(imageFile) {
  return new Promise(function (resolve, reject) {
    var img = document.createElement('img');
    img.onload = function () {
      var canvas = document.createElement('canvas');
      var width = img.width;
      var height = img.height;
      if (width > 1024 || height > 1024) {
        if (width > height) {
          height *= 1024 / width;
          width = 1024;
          imageResized.value = true;
        } else {
          width *= 1024 / height;
          height = 1024;
          imageResized.value = true;
        }
      }
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      var dataURL = canvas.toDataURL('image/png');
      imageWidth.value = Math.floor(width);
      imageHeight.value = Math.floor(height);
      resolve(dataURL);
    };
    img.onerror = function (err) {
      reject(err);
    };
    img.src = URL.createObjectURL(imageFile);
  });
}

function hasChangedSettings(key) {
  const baseResult = draftRequest.value.features.filter(feature => supportedFeatures.find(f => f.name === feature).category === key).length > 0;
  if (key === 'language') {
    return baseResult || (!!draftRequest.value.targetLanguage && draftRequest.value.targetLanguage !== 'en');
  }
  if (key === 'quality') {
    return baseResult || draftRequest.value.iterations > 1 || draftRequest.value.resultCount > 1;
  }
  return baseResult;

}

function counterLabelFn({totalSize, filesNumber, maxFiles}) {
  if (filesNumber === 0) {
    return;
  }
  if (imageResized.value) {
    return `${t('image_has_been_resized')} ${t('image_size')} ${imageWidth.value}x${imageHeight.value} | ${totalSize}`
  }

  return `${t('image_size')} ${imageWidth.value}x${imageHeight.value} | ${totalSize}`
}

const creditCounter = computed(() => {
  let featureCosts = supportedFeatures.filter((feature) => draftRequest.value.features.includes(feature.name)).map((feature) => feature.credits).reduce((a, b) => a + b, 0);
  featureCosts += Math.max(1, Math.floor(draftRequest.value.iterations / 2));
  featureCosts += supportedModels.find((model) => model.name === draftRequest.value.targetModel)?.credits || 0;
  featureCosts += (!!draftRequest.value.targetLanguage && draftRequest.value.targetLanguage !== 'en') ? 1 : 0;
  if (!userStore.credit.memberLevel) {
    featureCosts += Math.min(4, Math.max(1, draftRequest.value.resultCount)) - 1;
  }
  return featureCosts
});

const notValid = computed(() => {
  return (draftRequest.value.prompt.trim() === '' && draftRequest.value.imagePrompt.trim() === '') || draftRequest.value.targetModel === '' || (draftRequest.value.prompt.trim()!=='' && draftRequest.value.prompt.trim().length<5)
})

function getRandomElement(array: any[]) {
  return array[Math.floor(Math.random() * array.length)];
}

const tabModel = ref('text')
const tabFeature = ref('preview')

const hintInput = computed(() => {
  return getRandomElement([
    t('hint_input_1'),
    t('hint_input_2'),
    t('hint_input_3'),
    t('hint_input_4'),
    t('hint_input_5'),
    t('hint_input_6'),
    t('hint_input_7'),
    t('hint_input_8'),
    t('hint_input_9'),
  ]);
})
const analytics = getAnalytics();

function handleCtrlEnter(event: KeyboardEvent) {
  if (!event) return;

  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    promptForm.value.submit(); // Submit the form programmatically
    return;
  }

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
      if (!inputFillCancelled.value && draftRequest.value.prompt.length > 0) {
        stopAndPrevent(event);
        draftRequest.value.prompt += autoCompletePrompt.value;
        clearAutoComplete(true);
        logEvent(analytics, 'PP_autocomplete', {'tab':'mainInput'});
      }
      break;

    default:
      if (inputFillCancelled.value) {
        inputFillCancelled.value = false;
      }
      if (autoCompleteHolder.value.indexOf(draftRequest.value.prompt) === -1) {
        clearAutoComplete();
      }
      break;
  }
}

function clearAutoComplete(force?: boolean) {
  if (force || lastAutoCompletePrompt.value.trim() !== draftRequest.value.prompt.trim()) {
    autoCompleteHolder.value = '';
    autoCompleteAllHolders.value = [];
    lastAutoCompletePrompt.value = draftRequest.value.prompt;
  }
}

const isImageModel = computed(() => {
  return supportedModels.find((model) => model.name === draftRequest.value.targetModel)?.modality === 'image'
})

function onRejected(rejectedEntries) {
  // Notify plugin needs to be installed
  // https://quasar.dev/quasar-plugins/notify#Installation
  $q.notify({
    type: 'negative',
    message: `${rejectedEntries.length} ${t('files_rejected')}`,
  })
}

function resetAllFeatures() {
  draftRequest.value.features = [];
  draftRequest.value.iterations = 1;
  draftRequest.value.resultCount = 1;
}

function resetAllPrompts() {
  emit('sendRequest');
  draftRequest.value.prompt = '';
  draftRequest.value.imagePrompt = '';
  draftRequest.value.previewVariables = {};
  file.value = null;
  inputRef.value?.resetValidation();
}


const inputPlaceholder = computed(
  () => {
    if (draftRequest.value.features.includes('autocomplete')) {
      return t('prompt_placeholder_autocomplete')
    }
    if (draftRequest.value.targetModel) {
      const arr = examplePrompts.filter((example) => example.targetModel === draftRequest.value.targetModel)
      if (arr.length > 0) {
        return `${t('example_prompt_prefix')} ${arr[Math.floor(Math.random() * arr.length)].prompt}`
      } else {
        return t('example_prompt')
      }
    } else {
      return t('example_prompt')
    }
  }
);

function openImagePreview(imgSrc) {
  if (imgSrc && imgSrc !== 'error') {
    $q.dialog({
      component: ImageDialog,
      componentProps: {
        imageSrc: imgSrc,
      }
    })
  }
}

const inputRef = ref<HTMLInputElement | null>(null);
const inputFillCancelled = ref(false);
const autoCompleteHolder = ref('');
const autoCompleteAllHolders = ref([]);
const lastAutoCompletePrompt = ref('');


function updateAutoCompletePromptPromptPage(bypassCache?: boolean) {
  let modelDescription = draftRequest.value.targetModel;
  if (supportedModels.find((model) => model.name === draftRequest.value.targetModel)?.modality === 'image') {
    modelDescription += ' a text2image generation model like DALLE.';
  } else if (supportedModels.find((model) => model.name === draftRequest.value.targetModel)?.modality === 'text') {
    modelDescription += ' a generation model like ChatGPT.';
  }
  lastAutoCompletePrompt.value = draftRequest.value.prompt.trim();
  updateAutoCompletePrompt(modelDescription, lastAutoCompletePrompt.value, autoCompleteHolder, autoCompleteAllHolders, bypassCache);
}


const autoCompletePrompt = computed(() => {
  if (inputFillCancelled.value === true || draftRequest.value.prompt.length === 0 || !autoCompleteHolder.value) {
    return ''
  }
  // Remove draftRequest.value.prompt if it's at the start of the filtered value
  const overlap = findOverlap(draftRequest.value.prompt, autoCompleteHolder.value);
  if (overlap) {
    const incremental = autoCompleteHolder.value.substring(overlap.length)
    if (draftRequest.value.prompt.endsWith(' ')) {
      return incremental.trim();
    } else {
      return incremental;
    }
  } else {
    return ''
  }
})

</script>
<style lang="scss">

.q-field__marginal {
  height: auto;
}
</style>


<style lang="sass">
.flex-break
  flex: 1 0 100% !important

.row
  .flex-break
    height: 0 !important

.column
  .flex-break
    width: 0 !important

</style>
