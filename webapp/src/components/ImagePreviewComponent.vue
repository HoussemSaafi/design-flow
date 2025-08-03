<template>
  <div v-if="previewStyle==='simple'">
    <q-chat-message
      :name="$t(modelName)"
      bg-color="msg-bubble"
      v-if="modelOutput"
      :stamp="timeElapsed ? `${timeElapsed} ${$t('seconds')}` : null"
      :avatar="showModelAvatar?supportedModels.find(model => model.name === modelName).logo:undefined"

      class="row"
      size="12"
    >
      <q-img
        :src="modelOutput || 'error'"
        :ratio="1"
        @click="openImagePreview(modelOutput)"
        class="cursor-pointer text-black"
      >
        <template v-slot:error>
          <div class="absolute-full flex flex-center text-caption">
            <div v-if="isBusy">
              <q-spinner-grid size="xl" color="white"/>
            </div>

            <div v-else-if="!modelOutput && !!error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="error_outline" size="lg" class="col-auto"/>
              <span class="col-auto">{{ error }}</span>
            </div>
            <div v-else-if="!modelOutput && !error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="no_adult_content" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable') }}</span>
            </div>
            <div v-else class="row justify-center items-center q-gutter-md">
              <q-icon name="broken_image" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable_broken') }}</span>
            </div>

          </div>
        </template>
      </q-img>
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
  <div v-else-if="previewStyle==='plain'">
    <div class="row justify-between items-baseline text-grey">
      <div class="text-caption col-6">
        {{ $t(modelName) }}
      </div>
      <div class="text-caption col-6 text-right" v-if="timeElapsed">
        <q-icon name="access_time"/>
        {{ `${timeElapsed} ${$t('seconds')}` }}
      </div>
    </div>
    <div class="row q-mt-sm">
      <q-img
        :src="modelOutput || 'error'"
        :ratio="1"
        @click="openImagePreview(modelOutput)"
        class="cursor-pointer text-black"
      >
        <template v-slot:error>
          <div class="absolute-full flex flex-center text-caption">
            <div v-if="isBusy">
              <q-spinner-grid size="xl" color="white"/>
            </div>

            <div v-else-if="!modelOutput && !!error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="error_outline" size="lg" class="col-auto"/>
              <span class="col-auto">{{ error }}</span>
            </div>
            <div v-else-if="!modelOutput && !error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="no_adult_content" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable') }}</span>
            </div>
            <div v-else class="row justify-center items-center q-gutter-md">
              <q-icon name="broken_image" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable_broken') }}</span>
            </div>

          </div>
        </template>
      </q-img>
    </div>
  </div>
  <div v-else>

    <q-chat-message
      :name="$t('user')"
      @mouseover="showFullUserInput=true"
      @mouseout="showFullUserInput=false"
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
          <q-chip v-else-if="item.type === 'badge'" :label="item.content" icon="data_object" size="sm" class="q-ma-none"
                  :color="item.filled? 'primary':'' " :text-color="item.filled? 'white': ''"/>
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
      <q-spinner-dots size="2rem" color="white"/>
    </q-chat-message>
    <q-chat-message
      :name="$t(modelName)"
      bg-color="msg-bubble"
      :avatar="showModelAvatar?supportedModels.find(model => model.name === modelName).logo:undefined"
      :stamp="timeElapsed ? `${timeElapsed} ${$t('seconds')}` : null"
      v-if="modelOutput"
      class="row"
      size="12"
    >
      <q-img
        :src="modelOutput || 'error'"
        :ratio="1"
        @click="openImagePreview(modelOutput)"
        class="cursor-pointer text-black"
      >
        <template v-slot:error>
          <div class="absolute-full flex flex-center text-caption">
            <div v-if="isBusy">
              <q-spinner-grid size="xl" color="white"/>
            </div>

            <div v-else-if="!modelOutput && !!error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="error_outline" size="lg" class="col-auto"/>
              <span class="col-auto">{{ error }}</span>
            </div>
            <div v-else-if="!modelOutput && !error"
                 class="row justify-center items-center q-gutter-md">
              <q-icon name="no_adult_content" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable') }}</span>
            </div>
            <div v-else class="row justify-center items-center q-gutter-md">
              <q-icon name="broken_image" size="lg" class="col-auto"/>
              <span class="col-auto">{{ $t('preview_unavailable_broken') }}</span>
            </div>

          </div>
        </template>
      </q-img>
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
</template>
<script setup lang="ts">
import {computed, ref} from 'vue';
import {storeToRefs} from 'pinia';
import {copyToClipboard, useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {userSettings, useUserStore} from 'stores/user-store';
import {parsePromptToRichPrompt, PromptUIType, supportedModels} from 'stores/prompts';
import {getAnalytics, logEvent} from 'firebase/analytics';
import ImageDialog from "components/ImageDialog.vue";

const userStore = useUserStore();
const {user} = storeToRefs(userStore);

const {t} = useI18n();
const $q = useQuasar();
const analytics = getAnalytics();

const props = defineProps({
    modelName: String,
    modelOutput: String,
    userInput: String,
    isBusy: Boolean,
    stamp: String,
    showModelAvatar: {
      type: Boolean,
      default: false,
    },
    disableImagePreview: {
      type: Boolean,
      default: false,
    },
    forcedTextPreviewStyle: String,
    timeElapsed: Number,
    error: {
      type: String,
      default: '',
    }
  }
);

const previewStyle = computed(() => {
  return props.forcedTextPreviewStyle || userSettings.value.imagePreviewStyle;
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


function openImagePreview(imgSrc) {
  if (props.disableImagePreview) {
    return;
  }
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

</script>
