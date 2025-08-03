<template>
  <q-page
    :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`"
    :style-fn="calculatePageHeight"
  >
    <div class="row full-height" style="min-height: inherit;">
      <div class="fit" style="min-height: inherit;">
        <div class="top-section" ref="topSectionRef">
          <div class="wrap">
            <q-banner dense inline-actions rounded class="bg-secondary text-dark q-mb-sm" v-if="!isSubscriber">
              <template v-slot:avatar>
                <q-icon name="o_savings"/>
              </template>
              {{ $t("chat.subscribe_to_waive") }}
              <template v-slot:action>
                <q-btn flat :label="$t('read_more_v2')" to="/billing"/>
              </template>
            </q-banner>
            <q-banner dense inline-actions rounded class="bg-negative text-dark q-mb-sm" v-if="creditData.remaining! <= 3">
              <template v-slot:avatar>
                <q-icon name="monetization_on"/>
              </template>
              {{ $t("you_have") }} {{ creditData.remaining }} {{ $t("you_have2") }}
              <template v-slot:action>
                <q-btn flat :label="$t('buy_more')" to="/billing"/>
              </template>
            </q-banner>
          </div>
          <q-card-section>
            <div class="text-h6 q-mb-md">
              {{ $t("chat.title") }}
              <badge-component badge-type="llm"/>
            </div>
            {{ $t("chat.description") }}
          </q-card-section>
          <q-btn-group flat class="q-mb-sm">
            <q-btn
              icon="maps_ugc"
              flat
              color="primary"
              :label="$t('chat.new_chat')"
              padding="lg"
              @click="onResetConversation"
              :disabled="!chatStore.messages.length"
            >
              <q-tooltip>{{ t('chat.reset_chat_session') }}</q-tooltip>
            </q-btn>
            <q-btn
              flat
              :label="$t('chat.try_full_version')"
              icon="open_in_new"
              padding="lg"
              @click="openURL('https://chat.jina.ai/')"
            >
            </q-btn>
          </q-btn-group>
        </div>
        <transition
          appear
          enter-active-class="animated zoomIn"
          leave-active-class="animated zoomOut"
        >
        <q-card
          flat
          class="column no-wrap col-md col-sm-12 col-xs-12 transparent justify-between"
          style="min-height: inherit;"
        >
          <transition
            appear
            enter-active-class="animated fadeIn"
            leave-active-class="animated fadeOut"
            :duration="50"
          >
            <div class="chat-wrapper">
              <q-virtual-scroll
                ref="scrollTarget"
                :style="`max-height: ${virtualScrollHeight}px;`"
                @scroll="debouncedScroll"
                :items="computedMessageGroups.length ? computedMessageGroups : [{messages: welcomeMessage}]"
                v-slot="{ item }"
              >
                <ChatMessage v-if="!computedMessageGroups.length" :message="welcomeMessage" :speed-time="20" :show-feedback="false"/>
                <template v-else>
                  <ChatDateLabel :date="item.date.toDateString()" />
                  <ChatMessage
                    v-for="message in item.items"
                    :key="message.id"
                    :message="message.value"
                    @on-image-loaded="handleImageLoaded"
                    :user="user"
                  />
                </template>
              </q-virtual-scroll>
            </div>
          </transition>
          <q-form ref="form" @submit.prevent="onSubmit">
            <div class="row full-width items-center">
              <div class="image-upload">
                <q-file
                  :model-value="null"
                  style="display: none"
                  ref="chatImageUploaderRef"
                  @update:model-value="onChatImageUpload"
                  accept="image/*"
                  max-file-size="5242880"
                  @rejected="onChatImageRejected"
                />
              </div>
              <div class="col">
                <q-input
                  filled
                  square
                  class="q-pb-none"
                  v-model="inputtingMessage"
                  :placeholder="t('chat.chat_prompt')"
                  autofocus
                  autogrow
                  bottom-slots
                  lazy-rules="ondemand"
                  :rules="[validateInput]"
                  :disable="isRunOutOfCredits"
                  @keydown.enter.exact.prevent
                  @keyup.enter.exact="form?.submit($event)"
                  ref="inputAnchor"
                >
                  <template v-slot:prepend>
                    <q-btn-group flat>
                      <q-avatar rounded class="position-relative" v-if="chatImage">
                        <q-img :src="chatImage" :class="$q.dark.isActive ? 'dimmed' : ''"/>
                        <q-icon
                          name="cancel"
                          :color="$q.dark.isActive ? 'text-white' : 'text-dark'"
                          class="absolute-top-right cursor-pointer z-top"
                          style="margin-top: -7px; margin-right: -7px"
                          @click="chatImage = ''"
                        />
                      </q-avatar>
                      <!-- <q-btn v-else flat icon="add_photo_alternate" @click="onChatImageBtnClick">
                        <q-tooltip anchor="top middle" self="bottom middle" >
                        {{ t('chat.image_size_tooltip') }}
                        </q-tooltip>
                        </q-btn> -->
                      <q-btn v-if="isVoiceToTextSupported" flat icon="mic" @click="onChatMicBtnClick" :color="isUserSpeaking ? 'red-6' : ''">
                        <q-tooltip anchor="top middle" self="bottom middle">
                          {{ !isUserSpeaking ? t('chat.mic_info_tooltip') : t('chat.mic_is_open_tooltip') }}
                        </q-tooltip>
                        <q-spinner-puff
                          v-if="isUserSpeaking"
                          color="red-6"
                          size="2em"
                          class="absolute"
                        />
                      </q-btn>
                    </q-btn-group>
                  </template>
                  <template v-slot:append>
                    <q-btn
                      flat
                      icon="send"
                      :disable="!sendable"
                      @click="form?.submit($event)"
                    >
                      <q-tooltip v-if="sendable">
                        ~{{ countTokens(inputtingMessage) }} {{ t('chat.tokens') }}
                        <br/>
                        {{ t('you_have') }} {{ t('used') }}
                        {{ creditData.total - creditData.remaining! }}/{{ creditData.total }}
                        {{ t('credits') }}
                      </q-tooltip>
                    </q-btn>
                  </template>
                </q-input>
                <q-tooltip
                  v-if="isRunOutOfCredits"
                  anchor="top middle"
                >
                {{ t('chat.tooltip_disabled_input_run_out_credit') }}
                </q-tooltip>
              </div>
            </div>
          </q-form>
        </q-card>
        </transition>
      </div>
    </div>
  </q-page>
</template>
<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { QForm, QVirtualScroll, debounce, QRejectedEntry, useQuasar, QFile, openURL } from 'quasar';
import { useI18n } from 'vue-i18n';
import ChatMessage from 'src/components/chat/ChatMessage.vue';
import ChatDateLabel from 'src/components/chat/ChatDateLabel.vue'
import { MessageProps, useChatStore } from '../stores/chat-store';
import { useDaily } from 'src/composables/useDaily'
import { groupByDate } from '../utils/date';
import { useUserStore } from 'src/stores/user-store';
import { countTokens } from 'src/stores/prompts'
import { storeToRefs } from 'pinia';
import { useSpeechRecognition } from 'src/composables/useSpeechRecognition';
import BadgeComponent from '../components/BadgeComponent.vue';
import { getAnalytics, logEvent } from 'firebase/analytics';

const scrollTarget = ref<QVirtualScroll>();
const topSectionRef = ref<HTMLDivElement>()
const form = ref<QForm>();
const inputtingMessage = ref('');
const virtualScrollHeight = ref<number>(0);
const chatImageUploaderRef = ref<QFile>()
const chatImage = ref();
const imageStatus = ref<Record<string, boolean>>({});
const analytics = getAnalytics()

let autoScrollTimerId: number | null = null;
let isAutoScroll = false;
let previousScrollTop = 0;

type MessageGroup = {
  id: string,
  value: MessageProps,
};

const $q = useQuasar();
const { t } = useI18n({useScope: 'global'});
const { dailyDate } = useDaily();
const chatStore = useChatStore()
const { messages } = storeToRefs(chatStore)
const userStore = useUserStore()
const {user, credit: creditData, isSubscriber} = storeToRefs(userStore);

const { toggle, isUserSpeaking, isVoiceToTextSupported, inputNote  } = useSpeechRecognition({
  continuous:  true,
  interimResults: true,
  maxAlternatives: 1
});

const welcomeMessage = ref<MessageProps>({
  chunks: t('chat.greeting_new_convo').includes(' ') ? t('chat.greeting_new_convo').split(/(\s+)/) : [...t('chat.greeting_new_convo')],
  role: 'assistant',
  createdAt: new Date(),
  id: 'temp' + Math.random(),
  content: ''
});

const computedMessageGroups = computed(() => {
  if(!dailyDate.value) return [];

  const originalMessages: MessageProps[] = messages.value ?? [];
  const group = groupByDate<MessageProps, MessageGroup>({
    list: originalMessages ?? [],
    dateKey: 'createdAt',
    dateInterval: 'day',
    mapper: (item) => {
      return {
        id: new Date(item.createdAt).toISOString(),
        value: item,
      }
    }
  });

  return Object.keys(group).sort((a, b) => {
    return new Date(a).getTime() - new Date(b).getTime();
  }).map((key) => {
    return group[key];
  });
});

const MAX_TOKENS = 4096;
const validateInput = (value: string) => {
  if (!chatImage.value && value.trim().length === 0) {
    return t('chat.input_cant_be_empty');
  }

  if (countTokens(value) > MAX_TOKENS) {
    return t('chat.input_too_long');
  }

  return true;
};

const isRunOutOfCredits = computed(() => {
  // user run out of credits and not in infinite subscription
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  return creditData.value.remaining! <= 0 && (creditData.value.memberLevel || 0) < 99;
})

enum SCROLL_POSITION {
  TOP = 0,
  BOTTOM = 1,
}

const scrollTo = (position: SCROLL_POSITION) => {
  // Wait for DOM update
  setTimeout(() => {
    if (scrollTarget.value) {
      const moveY = position === SCROLL_POSITION.TOP ? 0 : scrollTarget.value.$el.scrollHeight;
      scrollTarget.value.$el.scrollTo({
        top: moveY,
        behavior: 'smooth',
      });
    }
  }, 100);
}

const onScroll = (event: Event): void => {
  const target = event.target as HTMLElement;

  // if user already cancel auto scroll
  if (!isAutoScroll) {
    return ;
  }
  const scrollTop = target.scrollTop;

  // Scrolling up
  if (scrollTop < previousScrollTop) {
    // clear the the auto scroll operation when user autonomously scroll up
    resetScrollTimer();
  }
  // Update the previous scroll position
  previousScrollTop = scrollTop;

};

const debouncedScroll = debounce(onScroll, 30);

const resetScrollTimer = () => {
  autoScrollTimerId && clearInterval(autoScrollTimerId);
  autoScrollTimerId = null;
  isAutoScroll = false;
  previousScrollTop = 0;
}

const onSubmit = async () => {
  if (!sendable.value) {
    return;
  }

  try {
    chatStore.sendMessage({ prompt: inputtingMessage.value, image: chatImage.value ?? []})
  } catch (error) {
    console.log(error)
  }
  inputtingMessage.value = ''
  isAutoScroll = true;
}

const onChatImageUpload = (imageFile: File) => {
  if (!imageFile) return

  const imageFileReader = new FileReader()
  imageFileReader.readAsDataURL(imageFile)
  imageFileReader.onloadend = () => {
    chatImage.value = imageFileReader.result
  }
}

const onChatImageRejected = (rejectedEntries: QRejectedEntry[]) => {
  const isMaxFileSizeError = rejectedEntries.find(entry => entry.failedPropValidation)
  if (isMaxFileSizeError) {
    $q.notify({
      message: t('chat.image_size_rejected_error'),
      color: 'negative',
      icon: 'error',
    });
    return
  }
  $q.notify({
    message: t('chat.image_rejected_error'),
    color: 'negative',
    icon: 'error',
  });
}

const handleImageLoaded = (image: string) => {
  imageStatus.value[image] = true;
};

const sendable = computed(() => {
  const isImageInvalid = !chatImageUploaderRef.value?.validate(chatImage.value)
  const isTextInvalid = typeof validateInput(inputtingMessage.value) === 'string'

  return !(isRunOutOfCredits.value || isTextInvalid || isImageInvalid);
});

// const onChatImageBtnClick = () => {
//   chatImageUploaderRef.value?.pickFiles()
// }

const onChatMicBtnClick = () => {
  toggle();
}

const onResetConversation = () => {
  logEvent(analytics, 'PP_jinachat_new_message')
  chatStore.resetChatSession();
}

onMounted(async () => {
  if(!messages.value.length) {
    await chatStore.getChatMessages();
    await nextTick();
  }
  scrollTo(SCROLL_POSITION.BOTTOM);
});

onUnmounted(async () => {
  resetScrollTimer();
});

watch(
  () => chatStore.messages,
  (newMessages) => {
    if (!newMessages || newMessages.length === 0) {
      return;
    }
    // new message is on typing, adding an interval to scroll to bottom
    if (
      !autoScrollTimerId &&
      isAutoScroll &&
      newMessages?.[newMessages.length - 1].chunks
    ) {
      autoScrollTimerId = window.setInterval(() => {
        scrollTo(SCROLL_POSITION.BOTTOM);
      }, 1000);
    }
    // message typing is finish once content is receive
    if (newMessages?.[newMessages?.length - 1]?.content && isAutoScroll) {
      // reset auto scroll operation
      resetScrollTimer();
      scrollTo(SCROLL_POSITION.BOTTOM);
    }
  },
  {deep: true, immediate: true}
);

const calculatePageHeight = (offset: number, height: number) => {
  const topSectionHeight = topSectionRef.value?.offsetHeight ? topSectionRef.value.offsetHeight : 0

  const calculatedHeight = topSectionHeight ? Math.floor(height - topSectionHeight - offset - 50) : height - offset
  // slightly less than the wrapper height
  virtualScrollHeight.value = calculatedHeight - 50
  return `min-height: ${calculatedHeight}px`
}

watch(inputNote, () => {
  inputtingMessage.value = inputNote.value;
})

</script>
