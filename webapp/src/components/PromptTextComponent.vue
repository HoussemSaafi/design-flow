<template>
  <div class="row text-caption q-my-sm q-px-sm" v-if="comparedPrompt && prompt && comparedPrompt!==prompt">
    <div class="col-6">
      <div >
        <span class="text-green q-mr-xs"> +{{ diffResult.add }}</span><span
        class="text-red q-mr-xs">-{{ diffResult.delete }}</span>
        <span class="diffstat-block-added" v-for="_ of (diffResult.visualAdd)" :key="_"></span>
        <span class="diffstat-block-deleted" v-for="_ of (diffResult.visualDelete)" :key="_"></span>
        <span class="diffstat-block-neutral" v-for="_ of (diffResult.visualNeutral)" :key="_"></span>
        <q-tooltip>
          {{ $t('diffstat_tooltip') }}
        </q-tooltip>
      </div>
    </div>
    <div class="col-6">
      <div class="flex justify-end items-center">
        <span v-if="countTokens(comparedPrompt)>1" class="text-info">
          {{ countTokens(comparedPrompt) }}
          {{ $t('tokens') }}
          ➝
        </span>
        <span v-if="prompt && countTokens(prompt)>1" class="q-ml-xs">
          {{ countTokens(prompt) }}
          {{ $t('tokens') }}
        </span>
        <q-icon v-if="optimizedExplain && optimizedExplain.length" name="help_outline" class="q-ml-xs" size="xs" color="grey">
          <q-tooltip max-width="15%">
            {{ optimizedExplain }}
          </q-tooltip>
        </q-icon>
      </div>
    </div>
  </div>
  <div class="ellipsis-3-lines" v-if="simple && prompt">
    {{ prompt }}
  </div>
  <div
    v-else-if="prompt"
    :class="`cursor-pointer q-pa-md ${$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'}`"
    style="white-space: pre-line"
    @click="copyPromptToClipboard(prompt)"
  >
    <template v-for="(item, index) in parsePromptToRichPrompt(prompt, previewVariables)"
              :key="index">
      <span v-if="item.type === 'text'">{{ item.content }}</span>
      <q-chip v-else-if="item.type === 'badge'" :label="item.content" icon="data_object" size="sm"
              :color="item.filled? 'primary':'' " :text-color="item.filled? 'white': ''"/>
    </template>
    <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
  </div>
</template>
<script setup lang="ts">
import {countTokens, parsePromptToRichPrompt, stringDiff} from 'stores/prompts';
import {PropType} from 'vue';
import {copyToClipboard, useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {getAnalytics, logEvent} from 'firebase/analytics';

const $q = useQuasar();
const {t} = useI18n({useScope: 'global'});
const analytics = getAnalytics();


const props = defineProps({
  modelName: {
    type: String,
    required: false,
  },
  prompt: {
    type: String,
    required: true,
  },
  comparedPrompt: {
    type: String,
    required: true,
  },
  previewVariables: {
    type: Object as PropType<{ [key: string]: string | number | boolean }>,
  },
  simple: {
    type: Boolean,
    default: false,
  },
  optimizedExplain: {
    type: String,
    required: false
  }
});

function copyPromptToClipboard(prompt: string) {
  return copyToClipboard(prompt).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
    logEvent(analytics, 'PP_copy_prompt_from_promptbox_to_clipboard', {
      'original_prompt': props.comparedPrompt,
      'optimized_prompt': props.prompt,
      'target_model': props.modelName,
    });
  });
}

if (!props.comparedPrompt || !props.prompt) {
  console.warn('comparedPrompt or prompt is not defined');
}

const diffResult = stringDiff(props.comparedPrompt || '', props.prompt || '');
</script>

<style lang="scss">

.diffstat-block-deleted, .diffstat-block-added, .diffstat-block-neutral {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 1px;
  outline-offset: -1px;
  outline: 1px solid $grey-5;
}

.diffstat-block-deleted {
  background-color: $red;
}

.diffstat-block-added {
  background-color: $green;
}
.diffstat-block-neutral {
  background-color: $grey-1;
}
</style>
