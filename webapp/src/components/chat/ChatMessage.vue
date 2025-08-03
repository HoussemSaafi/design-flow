<template>
  <q-chat-message
    :class="message.role === 'assistant' ? 'chat-assistant' : 'chat'"
    class="q-pa-md relative-position"
    :sent="message.role === 'user'"
    :bg-color="message.role !== 'user' ? 'msg-bubble' : ''"
    @mouseover="showReactions(message.id)"
    @mouseleave="hideReactions"
  >
    <template #name>
      <div v-if="message.role !== 'user'"> JinaChat </div>
      <div v-else>{{ user?.displayName || user?.email || t('user') }}</div>
    </template>
    <template #avatar>
      <img
        v-if="message.role !== 'user'"
        class="q-message-avatar q-message-avatar--received"
        :src="supportedModels.find(model => model.name === 'jinachat')?.logo"
      />
      <img
        v-else-if="user?.photoURL"
        :src="user?.photoURL"
        referrerpolicy="no-referrer"
        :alt="user?.displayName || user?.email || ''"
        class="q-message-avatar q-message-avatar--sent"
      />
      <q-avatar
        v-else
        color="primary"
        text-color="white"
        class="q-message-avatar q-message-avatar--sent"
        >
        <template v-if="user?.displayName || user?.email">
          {{ (user?.displayName || user?.email || '')[0] }}
        </template>
        <q-icon v-else name="person"></q-icon>
      </q-avatar>
    </template>
    <template #stamp v-if="message.content">
      <span>{{ dayjs(message.createdAt).fromNow() }}</span>
    </template>

    <template #default>
      <div style="position: relative; max-width: 500px">
        <!-- assistant reply -->
        <q-spinner-dots v-if="!message.content && !message.images?.length && !message.chunks?.length" size="2rem" />
        <TypingText v-else-if="message.chunks?.length" :text="message.chunks" :speed-time="speedTime" @done="onTypeDone(message)"></TypingText>
        <div v-else>
          <q-markdown v-if="message.content" :src="message.content" no-line-numbers no-html />
          <!-- supports only single image at the moment -->
          <q-img
            v-if="message.images?.length"
            :width="imageWidth"
            :class="`${message.content?.length ? 'q-mt-sm': ''} cursor-pointer rounded-borders`"
            :src="message.images[0]"
            @click="openImagePreview(message.images[0])"
            @load="emit('onImageLoaded', message.images[0])"
          />
        </div>
        <ChatReaction
          v-if="showReaction && message.content"
          @copy-chat-content="onContentCopy(message.content)"
          :token-length="message.tokenCount"
          :show-reaction="message.role === 'assistant'"
        />

        <!-- <q-badge rounded v-if="message.feedback || savingFeedback" color="secondary" text-color="black" style="position: absolute; right: -1rem; bottom: -2.3rem; opacity: 1">
          <q-spinner v-if="savingFeedback" :thickness="3" size="1rem" />
          <q-icon v-else size="1rem" :name="message.feedback === FEEDBACK.POSITIVE ? REACTION.LIKE : REACTION.DISLIKE"></q-icon>
          </q-badge> -->
      </div>
    </template>
  </q-chat-message>
</template>

<style lang="scss">
.q-markdown {
  line-height: 1.5;

  pre {
    margin-bottom: 1rem;
  }

  a {
    color: $primary;
  }

  :last-child {
    margin-bottom: 0;
  }

  &--token {
    padding: 2px 4px;
    font-size: 12px;
    border-radius: 5px;
    border: 0px !important;
    background: #ffffff !important;
  }
}

.body--light .q-markdown {
  &--table {
    color: $dark;
    border-color: $dark;
  }
}

.body--light .q-message-text--sent .q-markdown {
  a {
    color: $accent;
  }
}

.body--dark .q-markdown {
  color: $dark
}

</style>

<script setup lang="ts">

import { type UserInfo } from '@firebase/auth';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { copyToClipboard, useQuasar } from 'quasar';
import dayjs from 'dayjs';
import { MessageProps } from '../../stores/chat-store'
// import { logEvent } from 'firebase/analytics';
// import { analytics } from '../../fb';
import ImageDialog from '../ImageDialog.vue';
import { supportedModels } from 'stores/prompts';
import TypingText from './TypingText.vue';
import ChatReaction from './ChatReaction.vue';

const emit = defineEmits<{
  (event: 'onTypeDone'): void;
  (event: 'onImageLoaded', image: string): void
}>();

const props = withDefaults(defineProps<{
  chatId?: string;
  message: MessageProps;
  showFeedback?: boolean;
  user?: UserInfo | null;
  speedTime?: number;
}>(), {
  showFeedback: true,
});

const $q = useQuasar();
const { t } = useI18n();

const showReaction = ref(false);
// const savingFeedback = ref(false);
const imageWidth = ref('0');

const showReactions = (messageId: string) => {
  if (!props.showFeedback || !messageId) {
    showReaction.value = false;
    return;
  }

  showReaction.value = true;
};

const hideReactions = () => {
  showReaction.value = false;
};

const onContentCopy = async (content: string) => {
  try {
    copyToClipboard(content)

    $q.notify({
      message: t('chat.copy_message_success'),
      color: 'positive',
      textColor: 'black',
      icon: 'done',
    });
  } catch (err) {
    $q.notify({
      message: t('chat.copy_message_error'),
      color: 'negative',
      icon: 'error',
    });
  }

  // logEvent(analytics, 'PP_copy_message');
};

const onTypeDone = (message: MessageProps) => {
  if (message.chunks) {
    message.content = message.chunks.join('');
    delete message.chunks;
  }
  emit('onTypeDone');
};

// const onFeedback = async (reaction: REACTION) => {
//   if (!props.chatId || !props.message.id) return;

//   logEvent(analytics, 'JC_save_feedback', {
//     reaction,
//   });
//   savingFeedback.value = true;
//   chatStore.saveFeedback(props.chatId, props.message.id, reaction === REACTION.LIKE ? FEEDBACK.POSITIVE: FEEDBACK.NEGATIVE).finally(() => {
//     savingFeedback.value = false;
//   });
// };

const computeImageSize = (image: string) => {
  if (!image) return;

  const img = new Image();
  img.onload = () => {
    const { width} = img;
    imageWidth.value = `${width > 300 ? 300 : width}px`;
  };

  img.onerror = (err) => {
    console.error(err)
  }
  img.src = image;
};


const openImagePreview = (imgSrc: string) => {
  if (imgSrc) {
    $q.dialog({
      component: ImageDialog,
      componentProps: {
        imageSrc: imgSrc,
      },
    });
    // logEvent(analytics, 'PP_open_image_preview');
  }
}

watch(() => props.message, async (message) => {
  const image = message.images?.[0];
  if (!image) return;
  computeImageSize(image);
}, {
  immediate: true,
  deep: true,
});
</script>
