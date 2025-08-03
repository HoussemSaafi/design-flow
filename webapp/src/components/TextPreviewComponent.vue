<template>
  <q-scroll-area style="height: 200px; min-width: 200px" :delay="1200" class="q-pa-xs"
                 :style="showAsDialog?'height: 500px;':''"
                 :thumb-style="thumbStyle"
                 :bar-style="barStyle"
  >
    <div v-if="previewStyle==='simple'">
      <q-chat-message
        :name="$t(modelName)"
        bg-color="msg-bubble"
        v-if="modelOutput"
        :stamp="timeElapsed ? `${timeElapsed} ${$t('seconds')}` : null"
      >

        <div>
          <q-btn icon="launch" flat dense size="xs" class="absolute-top-right" @click.prevent="showFullMsg"/>
          <q-markdown :src="modelOutput.trim()" class="text-black cursor-pointer" no-html
                      @click.prevent="copyPromptToClipboard(modelOutput)"/>
          <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
        </div>
      </q-chat-message>
      <q-chat-message
        :name="$t(modelName)"
        bg-color="msg-bubble"
        :stamp="timeElapsed && typeDone ? `${timeElapsed} ${$t('seconds')}` : null"
        v-else-if="stream && streamMessages.length"
      >
        <div>
          <q-btn icon="launch" flat dense size="xs" class="absolute-top-right" @click.prevent="showFullMsg"/>
          <TypingText :text="streamMessages" @done="onTypeDone" :force-dark="true"></TypingText>
        </div>
      </q-chat-message>

      <q-chat-message
        :name="$t(modelName)"
        :avatar="supportedModels.find(model => model.name === modelName).logo"
        bg-color="msg-bubble"
        v-else
      >
        <span v-if="timeElapsed || error" class="text-black">{{ $t('empty_result', {model: $t(modelName)}) }}</span>
        <q-spinner-dots v-else size="2rem" color="black"/>
      </q-chat-message>
    </div>
    <div v-else-if="previewStyle==='plain'">
      <div class="row justify-between items-center text-grey">
        <div class="text-caption col">
          {{ $t(modelName) }}
        </div>
        <q-chip v-if="timeElapsed" class="col-auto bg-transparent" icon="access_time"
                :label="`${timeElapsed} ${$t('seconds')}`" size="xs"></q-chip>
        <q-btn icon="launch" flat dense size="xs" class="col-auto" @click.prevent="showFullMsg"/>
      </div>
      <div class="row q-mt-sm">
        <div class="col-12 cursor-pointer" @click.prevent="copyPromptToClipboard(modelOutput)" v-if="modelOutput" style="white-space: pre-wrap;">
          {{ modelOutput.trim() }}
          <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
        </div>
        <TypingText v-else-if="streamMessages.length" :text="streamMessages" @done="onTypeDone"></TypingText>
        <div class="col-12" v-else>
          <q-spinner-dots size="2rem" :color="$q.dark.isActive?'white': 'black'"/>
        </div>
      </div>
    </div>
    <div v-else @mouseleave="showFullUserInput = false">
      <q-chat-message
        :name="$t('user')"
        @mouseover="showFullUserInput=true"
        sent
        :stamp=stamp
        v-if="shortUserInput"
      >
        <template v-slot:avatar v-if="showModelAvatar">
          <q-avatar v-if="user && user.photoURL" round class="q-ml-sm">
            <img :src="user.photoURL" referrerpolicy="no-referrer"
                 :alt="user.displayName || user.email">
          </q-avatar>
          <q-avatar v-else icon="person"/>
        </template>
        <div>
          <template v-for="(item, index) in parsePromptToRichPrompt(shortUserInput, {})"
                    :key="index">
            <span v-if="item.type === 'text'">{{ item.content.trim() }}</span>
            <q-chip v-else-if="item.type === 'badge'" :label="item.content" icon="data_object" size="sm"
                    :color="item.filled? 'primary':'' " :text-color="item.filled? 'white': ''" class="q-ma-none"/>

          </template>
        </div>
      </q-chat-message>
      <q-chat-message
        :name="$t('user')"
        sent
        v-else
      >
        <template v-slot:avatar v-if="showModelAvatar">
          <q-avatar>
            <q-icon name="person"/>
          </q-avatar>
        </template>
        <q-spinner-dots size="2rem" color="black"/>
      </q-chat-message>
      <q-chat-message
        :name="$t(modelName)"
        bg-color="msg-bubble"
        :avatar="showModelAvatar?supportedModels.find(model => model.name === modelName).logo:undefined"
        :stamp="timeElapsed ? `${timeElapsed} ${$t('seconds')}` : null"
        v-if="modelOutput"
        @mouseover="onChatMessageHover()"
      >
        <div>
          <q-btn icon="launch" flat dense size="xs" class="absolute-top-right" @click.prevent="showFullMsg"/>
          <q-markdown :src="modelOutput.trim()" class="text-black cursor-pointer" no-html
                      @click.prevent="copyPromptToClipboard(modelOutput)"/>
          <q-tooltip :target="qTooltipRef" @hide="onChatMessageLeave()">{{ $t('click_to_copy') }}</q-tooltip>
        </div>
      </q-chat-message>
      <q-chat-message
        :name="$t(modelName)"
        :avatar="supportedModels.find(model => model.name === modelName).logo"
        bg-color="msg-bubble"
        :stamp="timeElapsed && typeDone ? `${timeElapsed} ${$t('seconds')}` : null"
        v-else-if="stream && streamMessages.length"
      >
        <div>
          <q-btn icon="launch" flat dense size="xs" class="absolute-top-right" @click.prevent="showFullMsg"/>
          <TypingText :text="streamMessages" @done="onTypeDone" :force-dark="true"></TypingText>
        </div>
      </q-chat-message>
      <q-chat-message
        :name="$t(modelName)"
        :avatar="supportedModels.find(model => model.name === modelName).logo"
        bg-color="msg-bubble"
        v-else
      >
        <span v-if="timeElapsed || error" class="text-black">{{ $t('empty_result', {model: $t(modelName)}) }}</span>
        <q-spinner-dots v-else size="2rem" color="white"/>
      </q-chat-message>
    </div>
  </q-scroll-area>
</template>
<script setup lang="ts">
import {computed, ref} from 'vue';
import {storeToRefs} from 'pinia';
import {copyToClipboard, getCssVar, useDialogPluginComponent, useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {userSettings, useUserStore} from 'stores/user-store';
import {parsePromptToRichPrompt, supportedModels} from 'stores/prompts';
import {getAnalytics, logEvent} from 'firebase/analytics';
import TypingText from './chat/TypingText.vue';
import FullOutputDialogComponent from "components/prompts/FullOutputDialogComponent.vue";

const userStore = useUserStore();
const {user} = storeToRefs(userStore);

const {t} = useI18n();
const $q = useQuasar();
const analytics = getAnalytics();

const props = defineProps({
    modelName: String,
    modelOutput: String,
    userInput: String,
    stamp: String,
    showModelAvatar: {
      type: Boolean,
      default: false,
    },
    forcedTextPreviewStyle: String,
    timeElapsed: Number,
    error: {
      type: String,
      default: '',
    },
    stream: {
      type: Boolean,
      default: false
    },
    streamMessages: {
      type: Array,
      default: () => []
    },
    threadId: {
      type: String,
      default: '',
      rquired: false
    },
    showAsDialog: {
      type: Boolean,
      default: false,
    },
  }
);

const qTooltipRef = ref<string>()
const typeDone = ref(false);

const emit = defineEmits<{
  (e: 'done',): void,
  (e: 'closeDialog',): void,
}>();

const onChatMessageHover = () => {
  if (props.threadId) {
    qTooltipRef.value = `.pp-custom-area-${props.threadId}`
  }
}

const {dialogRef} = useDialogPluginComponent();
const onChatMessageLeave = () => {
  qTooltipRef.value = ''
}

const previewStyle = computed(() => {
  return props.forcedTextPreviewStyle || userSettings.value.textPreviewStyle;
});

const showFullUserInput = ref(false);

const shortUserInput = computed(() => {
  if (props.userInput && props.userInput.length > 100 && !showFullUserInput.value) {
    return props.userInput.slice(0, 100) + '...';
  } else {
    return props.userInput;
  }
});

const copyPromptToClipboard = (prompt: string) => {
  return copyToClipboard(prompt).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });

    // todo: maybe add another event for copying from the message
    logEvent(analytics, 'PP_copy_prompt_from_promptbox_to_clipboard', {
      'original_prompt': props.userInput,
      'optimized_prompt': props.modelOutput,
      'target_model': props.modelName,
    });
  });
}

const onTypeDone = () => {
  typeDone.value = true;
  emit('done');
}

const thumbStyle = {
  right: '4px',
  borderRadius: '5px',
  backgroundColor: getCssVar('secondary'),
  width: '2px',
  opacity: 0.75
}

const barStyle = {
  right: '2.5px',
  borderRadius: '10px',
  backgroundColor: getCssVar('info'),
  width: '5px',
  opacity: 0.2
}

function showFullMsg() {
  $q.dialog({
    title: t(props.modelName),
    message: props.modelOutput || props.streamMessages.join(''),
    component: FullOutputDialogComponent,
    componentProps: {
      modelName: props.modelName,
      modelOutput: props.modelOutput,
      streamMessages: props.streamMessages,
      stream: props.stream,
      timeElapsed: props.timeElapsed,
    }
  })
}

</script>

