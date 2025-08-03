<template>
  <div
    class="chat-reaction absolute-top-right rounded-borders shadow-1"
    :class="$q.dark.isActive ? 'bg-black text-white' : 'bg-white text-black'"
  >
    <div class="row" v-if="showReaction">
      <q-btn
        v-for="icon in icons"
        :key="icon"
        :icon="icon === REACTION.COPY && isContentCopied ? 'done' : icon"
        @click="onReaction(icon)"
        square
        size="xs"
        padding="sm"
        unelevated
      />
      <div class="q-pa-sm text-info non-selectable text-caption text-no-wrap" v-if="tokenLength">
        {{tokenLength}} {{t('chat.tokens')}}
      </div>
    </div>
    <div class="row" v-else>
      <div class="q-pa-sm text-info non-selectable text-caption text-no-wrap" v-if="tokenLength">
        {{tokenLength}} {{t('chat.tokens')}}
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-reaction {
  margin-top: -26px;
}
</style>

<script setup lang="ts">
import { ref } from 'vue';
import { REACTION } from 'src/stores/chat-store';
import { useI18n } from 'vue-i18n';

const emit = defineEmits(['copyChatContent', 'feedback']);

const isContentCopied = ref(false);
const { t } = useI18n({useScope: 'global'});
const icons = Object.values(REACTION);

withDefaults(defineProps<{
  tokenLength: number;
  showReaction: boolean;
}>(), {
  tokenLength: 0,
  showReaction: true,
})

const onReaction = (action: REACTION) => {
  switch (action) {
    case REACTION.COPY:
      emit('copyChatContent');
      isContentCopied.value = true;

      setTimeout(() => {
        isContentCopied.value = false;
      }, 1000);
      break;
    default:
      throw new Error('Unknown reaction');
  }
};

</script>
