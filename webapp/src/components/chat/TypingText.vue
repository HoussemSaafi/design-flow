<template>
  <q-markdown :src="displayText" no-line-numbers no-html :class="forceDark?'text-black':($q.dark.isActive? 'text-white': '')"/>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue';
import { useContinuableWatcher } from 'src/composables/useContinuableWatcher';

interface Props {
  /**
   * The text to be displayed.
   */
  text: string[];
  /**
   * The speed of the text to be displayed (unit: ms).
   */
  speedTime?: number;
  /**
   * control is animated or not
   */
  isAnimated?: boolean;
  forceDark?: boolean;
}

const emit = defineEmits<{
  (event: 'done'): void;
}>();

const props = withDefaults(defineProps<Props>(), {
  text: () => [],
  speedTime: 100,
  isAnimated: true,
});

// text to be displayed
let displayText = ref('');

// current index of the text to be displayed
let currentIndex = 0;

// interval timer id
let intervalId = <number | null>null;

const resetPrint = () => {
  currentIndex = 0;
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};

const printText = () => {
  intervalId = window.setInterval(() => {
    if (currentIndex < props.text.length) {
      displayText.value += props.text[currentIndex];
      currentIndex++;
    } else {
      clearInterval(intervalId!);
      intervalId = null;
      emit('done');
    }
  }, props.speedTime);
};

useContinuableWatcher(() =>
  watch(
    props.text,
    (nVal) => {
      // If the new text has all been printed, do nothing
      if (displayText.value.length === nVal.length) {
        resetPrint()
        return;
      }
      // If the new text is different from the old one, start to print
      if (!intervalId && currentIndex <= nVal.length - 1) {
        printText();
      }
    },
    {
      immediate: true,
    }
  )
);
</script>
