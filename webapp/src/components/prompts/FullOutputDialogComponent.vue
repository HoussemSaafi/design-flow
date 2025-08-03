<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section class="text-h6 row items-center">
        {{ $t(modelName) }}
        <q-space/>
        <q-chip v-if="timeElapsed" class="col-auto bg-transparent" icon="access_time"
                :label="`${timeElapsed} ${$t('seconds')}`" size="sm"></q-chip>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        <div class="col-12 cursor-pointer" v-if="modelOutput" style="white-space: pre-wrap;" @click="copyToClipboard(modelOutput)">
          {{ modelOutput.trim() }}
          <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
        </div>
        <TypingText v-else-if="streamMessages.length" :text="streamMessages"></TypingText>
        <div class="col-12" v-else>
          <q-spinner-dots size="2rem" :color="$q.dark.isActive?'white': 'black'"/>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps, ref} from 'vue';
import {useDialogPluginComponent, useQuasar} from 'quasar';

import {useI18n} from 'vue-i18n';
import TypingText from 'components/chat/TypingText.vue';

const {t} = useI18n({useScope: 'global'});
const $q = useQuasar();

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const props = defineProps({
  modelName: String,
    modelOutput: String,
  timeElapsed: Number,
      stream: {
      type: Boolean,
      default: false
    },
    streamMessages: {
      type: Array,
      default: () => []
    },
})

const { dialogRef } = useDialogPluginComponent();

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'),
      type: 'positive',
      position: 'top',
      timeout: 2000
    });
  }).catch(() => {
    $q.notify({
      message: 'Failed to copy to clipboard',
      type: 'negative',
      position: 'top',
      timeout: 2000
    });
  });
}


</script>
