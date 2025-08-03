<template>
  <q-card-section class="q-pa-none q-pt-md">
    <q-splitter
      v-model="splitterModel"
      :limits="[0, 100]"
      :horizontal="isHorizontal"
      :before-class="`overflow-hidden pp-custom-area-before-${threadId}`"
      :after-class="`overflow-hidden pp-custom-area-after-${threadId}`"
    >
      <template v-slot:before>
        <preview-bar :title="t('before_prompt_result_v1')" @close-preview="splitterModel=0" @max-preview="showDialogBefore=!showDialogBefore"></preview-bar>

        <text-preview-component
          :user-input="userPrompt"
          :stamp="expandLine3()"
          :model-output="previewResults?.before"
          :model-name="targetModel"
          :time-elapsed="previewResults?.beforeTimeElapsed"
          :show-model-avatar="false"
          :error="error"
          :thread-id="`before-${threadId}`"
          :stream="!previewResults?.before"
          :stream-messages="previewResults?.beforeStream"
          v-if="
              supportedModels.find((model) => model.name === targetModel)
                ?.modality === 'text'
            "
          :show-as-dialog="showDialogBefore"
        />
        <image-preview-component
          v-else-if="
              supportedModels.find((model) => model.name === targetModel)
                ?.modality === 'image'
            "
          :user-input="userPrompt"
          :stamp="expandLine3()"
          :model-output="previewResults?.before"
          :model-name="targetModel"
          :time-elapsed="previewResults?.beforeTimeElapsed"
          :show-model-avatar="true"
          :error="error"
          :is-busy="previewResults?.beforeLoading"
        />
      </template>

      <template v-slot:separator>
        <q-avatar
          color="info"
          text-color="white"
          size="2em"
          :icon="isHorizontal ? 'vertical_align_center' : 'sync_alt'"
          v-if="previewResults"
        />
      </template>

      <template v-slot:after>
        <preview-bar :title="t('after_prompt_result_v1')"
                     @close-preview="splitterModel=100"
                     @max-preview="showDialogAfter=!showDialogAfter"
        ></preview-bar>
        <text-preview-component
          :user-input="promptOptimized"
          :stamp="expandLine3()"
          :model-output="previewResults?.after"
          :model-name="targetModel"
          :time-elapsed="previewResults?.afterTimeElapsed"
          :show-model-avatar="false"
          :error="error"
          :thread-id="`after-${threadId}`"
          :stream="!previewResults?.after"
          :stream-messages="previewResults?.afterStream"
          v-if="
              supportedModels.find((model) => model.name === targetModel)
                ?.modality === 'text'
            "
          :show-as-dialog="showDialogAfter"
        />
        <image-preview-component
          v-else-if="
              supportedModels.find((model) => model.name === targetModel)
                ?.modality === 'image'
            "
          :user-input="promptOptimized"
          :stamp="expandLine3()"
          :model-output="previewResults?.after"
          :model-name="targetModel"
          :time-elapsed="previewResults?.afterTimeElapsed"
          :show-model-avatar="true"
          :error="error"
          :is-busy="previewResults?.afterLoading"
        />
      </template>
    </q-splitter>
<!--    <div class="text-caption text-grey-6 cursor-pointer q-pa-sm">-->
<!--      <template-->
<!--        v-if="-->
<!--          previewSettings &&-->
<!--          !isDeepStrictEqual(-->
<!--            previewSettings,-->
<!--            defaultUserSettings.previewSettings[targetModel]-->
<!--          )-->
<!--        "-->
<!--      >-->
<!--        <q-icon name="tune" class="q-mr-xs"/>-->
<!--        {{ t('preview_result_customized') }}-->
<!--        <q-tooltip>{{ previewSettings }}</q-tooltip>-->
<!--      </template>-->
<!--      <template v-else>-->
<!--        <q-icon name="info" class="q-mr-xs"/>-->
<!--        {{ t('preview_result_explain') }}-->
<!--      </template>-->
<!--    </div>-->
  </q-card-section>
</template>

<script setup lang="ts">
import {PropType, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {PromptUIType, supportedModels} from '../../stores/prompts';
import {defaultUserSettings} from '../../stores/user-store';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import PreviewBar from "components/prompts/PreviewBar.vue";
import {useQuasar} from "quasar";
const $q = useQuasar();
const props = defineProps({
  isHorizontal: {
    type: Boolean,
    default: false
  },
  targetModel: {
    type: String,
    required: true
  },
  userPrompt: {
    type: String,
    required: true
  },
  promptOptimized: {
    type: String,
    required: true
  },
  previewResults: {
    type: Object as PropType<PromptUIType['previewResults']>,
    required: true
  },
  previewVariables: {
    type: Object as PropType<PromptUIType['previewVariables']>
  },
  timeElapsed: {
    type: Number,
  },
  error: {
    type: Object as PropType<PromptUIType['error']>
  },
  isBusy: {
    type: Boolean
  },
  previewSettings: {
    type: Object as PropType<PromptUIType['previewSettings']>
  },
  threadId: {
    type: String,
    default: '',
    rquired: false
  }
});

const splitterModel = ref(50);
const showDialogBefore = ref(false);
const showDialogAfter = ref(false);
const {t} = useI18n({useScope: 'global'});

function expandLine3() {

  return props.previewVariables
    ? Object.entries(props.previewVariables)
      .map(([key, value]) => `${key}="${value}"`)
      .join(', ')
    : '';
}


function isDeepStrictEqual(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}
</script>
