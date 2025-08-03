<template>
  <q-tr :props="rootProps">
    <q-td key="createdAt" :props="rootProps">
      <q-btn size="sm" flat dense @click="openPromptDialog" icon="open_in_new" :loading="thread.isBusy" :label="formatCreatedAt(thread.createdAt)"/>
    </q-td>
    <q-td :props="rootProps" key="targetModel">
      <div class="row items-center no-wrap">
        <q-icon :name="supportedModels.find(item=> item.name===thread.targetModel).icon" class="q-mr-sm"/>
        {{ $t(thread.targetModel) }}
      </div>
    </q-td>
    <q-td key="prompt" :props="rootProps">
      <q-scroll-area style="height: 200px; max-width: 300px;" @click="copyPromptToClipboard(thread.prompt)">
      {{ thread.prompt }}
        <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
      </q-scroll-area>
    </q-td>
    <q-td :key="`promptOptimized${j+1}`" :props="rootProps" v-for="j in [0,1,2,3]">
      <template v-if="thread.isBusy && j<thread.resultCount">
      <q-skeleton type="text" square :width="i<3?i===1?'30%':'70%':'100%'" v-for="i in [1,2,3,4,5]" :key="i"/>
      </template>
      <template v-else-if="thread?.results && thread.results[j]?.promptOptimized">
        <q-scroll-area style="height: 200px; max-width: 400px;" @click="copyPromptToClipboard(thread.results[j]?.promptOptimized)">
        {{ thread.results[j]?.promptOptimized }}
        </q-scroll-area>
        <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
      </template>
      <template v-else-if="thread.promptOptimized && j===0">
        <q-scroll-area style="height: 200px; max-width: 400px;" @click="copyPromptToClipboard(thread.promptOptimized)">
        {{ thread.promptOptimized }}
        </q-scroll-area>
        <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
      </template>
    </q-td>
    <q-td key="features" :props="rootProps">
      <q-chip v-for="feature in thread.features" :key="feature" :label="$t(`${feature}_feature`)" size="xs"/>
    </q-td>
    <q-td key="previewBefore" :props="rootProps">
      <template v-if="thread.features.includes('preview') && !thread.error && thread.previewResults">
        <q-scroll-area :class="`pp-custom-area-before-${thread.id}`" style="height: 200px; max-width: 300px;">
          <text-preview-component
            v-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'text'"
            :user-input="thread.prompt"
            :stamp="expandLine3(thread)"
            :model-output="thread.previewResults.before"
            :model-name="thread.targetModel"
            :time-elapsed="thread.previewResults?.beforeTimeElapsed"
            :show-model-avatar="false"
            :error="thread.error"
            :thread-id="`before-${thread.id}`"
            :stream="!thread.previewResults?.before"
            :stream-messages="thread.previewResults?.beforeStream"
          />
          <image-preview-component
            v-else-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'image'"
            :user-input="thread.prompt"
            :stamp="expandLine3(thread)"
            :model-output="thread.previewResults.before"
            :model-name="thread.targetModel"
            :time-elapsed="thread.timeElapsed"
            :show-model-avatar="true"
            :error="thread.error"
            :is-busy="thread.previewResults.beforeLoading"
          />
        </q-scroll-area>
      </template>
    </q-td>
    <q-td key="previewAfter" :props="rootProps">
      <template v-if="thread.features.includes('preview') && !thread.error && thread.previewResults">
        <q-scroll-area :class="`pp-custom-area-after-${thread.id}`" style="height: 200px; max-width: 300px;">
          <text-preview-component
            v-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'text'"
            :user-input="(thread.results?.length && thread.results[0] ? thread.results[0].promptOptimized : null) ?? thread.promptOptimized"
            :stamp="expandLine3(thread)"
            :model-output="thread.results?.[0]?.previewResults?.after || thread.previewResults.after"
            :model-name="thread.targetModel"
            :time-elapsed="thread.results?.[0]?.previewResults?.afterTimeElapsed || thread.previewResults?.afterTimeElapsed"
            :show-model-avatar="false"
            :error="thread.error"
            :thread-id="`after-${thread.id}`"
            :stream="!thread.results?.[0]?.previewResults?.after || !thread.previewResults?.after"
            :stream-messages="thread.results?.[0]?.previewResults?.afterStream || thread.previewResults?.afterStream"
          />
          <image-preview-component
            v-else-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'image'"
            :user-input="(thread.results?.length && thread.results[0] ? thread.results[0].promptOptimized : null) ?? thread.promptOptimized"
            :stamp="expandLine3(thread)"
            :model-output="thread.results?.[0]?.previewResults?.after || thread.previewResults.after"
            :model-name="thread.targetModel"
            :time-elapsed="thread.results?.[0]?.previewResults?.afterTimeElapsed || thread.timeElapsed"
            :show-model-avatar="true"
            :error="thread.error"
            :is-busy="thread.results?.[0]?.previewResults?.afterLoading || thread.previewResults?.afterLoading"
          />
        </q-scroll-area>
      </template>
    </q-td>
    <q-td :key="`previewAfter${j+1}`" :props="rootProps" v-for="j in [0,1,2,3]">
      <template v-if="thread.features.includes('preview') && !thread.error && thread.results  && thread.results[j] &&  thread.results[j].previewResults">
        <q-scroll-area style="height: 200px; max-width: 300px;">
          <text-preview-component
            v-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'text'"
            :user-input="thread.results[j].promptOptimized"
            :stamp="expandLine3(thread)"
            :model-output="thread.results?.[j]?.previewResults?.after"
            :model-name="thread.targetModel"
            :time-elapsed="thread.results?.[j]?.previewResults?.afterTimeElapsed"
            :show-model-avatar="false"
            :error="thread.error"
            :stream="!thread.results?.[j]?.previewResults?.after"
            :stream-messages="thread.results?.[j]?.previewResults?.afterStream"
          />
          <image-preview-component
            v-else-if="supportedModels.find(model => model.name === thread.targetModel)?.modality === 'image'"
            :user-input="thread.results[j].promptOptimized"
            :stamp="expandLine3(thread)"
            :model-output="thread.results[j].previewResults.after"
            :model-name="thread.targetModel"
            :time-elapsed="thread.timeElapsed"
            :show-model-avatar="true"
            :error="thread.error"
            :is-busy="thread.results?.[j]?.previewResults?.afterLoading"
          />
        </q-scroll-area>
      </template>
    </q-td>
  </q-tr>
</template>

<script lang="ts" setup>
import {
  PromptUIType, supportedModels
} from 'stores/prompts';

import {useI18n} from 'vue-i18n';
import {PropType, ref} from 'vue';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {copyToClipboard, useQuasar} from 'quasar';
import {useRouter} from 'vue-router';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';
import PromptCardDialog from 'components/PromptCardDialog.vue';


const analytics = getAnalytics();
const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const tab = ref('opt-prompt')
const width = ref(400);
const props = defineProps({
  thread: {
    type: Object as PropType<PromptUIType>,
    required: true,
  },
  rootProps: {
    type: Object,
    required: true,
  },
});

const formatCreatedAt = (val) => {
  if (!val) {
    return '';
  }
  if (typeof val === 'number') {
    return new Date(val).toLocaleString();
  } else {
    return new Date(val.seconds * 1000 + val.nanoseconds / 1000000).toLocaleString();
  }


}

function copyPromptToClipboard(prompt: string) {
  return copyToClipboard(prompt).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
    logEvent(analytics, 'PP_copy_prompt_from_promptbox_to_clipboard', {
      'original_prompt': props.thread?.prompt,
      'optimized_prompt': props.thread?.promptOptimized,
      'target_model': props.thread?.targetModel,
    });
  });
}

function expandLine3(thread: PromptUIType) {
  return thread.previewVariables ? Object.entries(thread.previewVariables)
    .map(([key, value]) => `${key}="${value}"`)
    .join(', ') : '';
}

function openPromptDialog() {
  $q.dialog({
    component: PromptCardDialog,
    componentProps: {
      thread: props.thread,
    }
  })
  logEvent(analytics, 'PP_open_prompt_from_table');
}

</script>
