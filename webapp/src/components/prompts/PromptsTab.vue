<template>
  <q-tabs
    v-model="tab"
    class="text-grey"
    active-color="primary"
    indicator-color="primary"
    align="justify"
    inline-label
    outside-arrows
    content-class="no-grow"
    @update:model-value="$emit('tabSwitch', tab)"
  >
    <template v-if="thread.results?.length > 1">
      <q-tab
        v-for="(_, index) in thread.results" :key='index'
        no-caps
        :name="`opt-prompt-${index}`"
        :label="$t(`optimized_prompt_${index}`)"
        class="q-pa-none"
      >
      </q-tab>
    </template>
    <template v-else-if="thread.promptOptimized">
      <q-tab no-caps class="q-px-md" name="opt-prompt-0" :label="$t('optimized_prompt')" />
    </template>
    <q-tab  no-caps name="ori-prompt" :label="$t('original_prompt')" class="q-px-md" />
  </q-tabs>
  <q-separator />
  <q-tab-panels v-model="tab" animated>
    <template v-if="thread.results?.length">
      <q-tab-panel
        v-for="(result, index) in thread.results"
        :key="index"
        :name="`opt-prompt-${index}`"
        class="q-pa-none"
      >
          <prompt-text-component
            :prompt="result.promptOptimized"
            :preview-variables="thread.previewResults"
            :compared-prompt="orgPrompt || thread.prompt"
            :model-name="thread.targetModel"
            :optimized-explain="result.explain"
          />
          <PromptResultPreview
            v-if="Object.keys(thread.previewResults ?? {}).length"
            :is-horizontal="thread.isHorizontal"
            :target-model="thread.targetModel"
            :user-prompt="orgPrompt || thread.prompt"
            :prompt-optimized="result.promptOptimized"
            :preview-results="{...thread.previewResults, ...result.previewResults}"
            :preview-variables="thread.previewVariables"
            :time-elapsed="thread.timeElapsed"
            :error="thread.error"
            :is-busy="thread.isBusy"
            :preview-settings="thread.previewSettings"
            :thread-id="thread.id"
          />
      </q-tab-panel>
    </template>
    <template v-else-if="thread.promptOptimized">
      <q-tab-panel
        :name="`opt-prompt-0`"
        class="q-pa-none"
      >
          <prompt-text-component
            :prompt="thread.promptOptimized"
            :preview-variables="thread.previewResults"
            :compared-prompt="orgPrompt || thread.prompt"
            :model-name="thread.targetModel"
            :optimized-explain="thread.explain"
          />
          <PromptResultPreview
            v-if="Object.keys(thread.previewResults ?? {}).length"
            :is-horizontal="thread.isHorizontal"
            :target-model="thread.targetModel"
            :user-prompt="orgPrompt || thread.prompt"
            :prompt-optimized="thread.promptOptimized"
            :preview-results="thread.previewResults"
            :preview-variables="thread.previewVariables"
            :time-elapsed="thread.timeElapsed"
            :error="thread.error"
            :is-busy="thread.isBusy"
            :preview-settings="thread.previewSettings"
            :thread-id="thread.id"
          />
      </q-tab-panel>
    </template>
    <q-tab-panel name="ori-prompt" class="q-pa-none">
      <prompt-text-component
        :prompt="orgPrompt || thread.prompt"
        :preview-variables="thread.previewVariables"
        :compared-prompt="thread.promptOptimized"
        :model-name="thread.targetModel"
      />
    </q-tab-panel>
  </q-tab-panels>
</template>

<script setup lang="ts">
import { PropType, ref } from 'vue';
import { PromptUIType } from 'src/stores/prompts';
import PromptTextComponent from '../PromptTextComponent.vue';
import PromptResultPreview from './PromptResultPreview.vue';


defineEmits(['tabSwitch'])

defineProps({
  thread: {
    type: Object as PropType<PromptUIType>,
    required: true,
    mutable: true,
  },
  orgPrompt: {
    type: String,
    required: false,
  },
});

const tab = ref('opt-prompt-0');

</script>

<style>

.no-grow {
  flex: 0 1 auto
}
</style>
