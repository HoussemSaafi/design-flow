<template>
  <div class="carousel" :class="{'is-dark': $q.dark.isActive}">
    <Splide
      ref="mySplider"
      :options="options"
      :extensions="extensions"
      :has-track="false"
    >
      <SplideTrack>
        <SplideSlide v-for="(item, index) in items" :key="index">
        <slot name="item" :item="item"></slot>
      </SplideSlide>
      </SplideTrack>
    </Splide>
  </div>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import { PropType, ref } from 'vue';
import { Splide, SplideSlide, SplideTrack } from '@splidejs/vue-splide';
import { AutoScroll } from '@splidejs/splide-extension-auto-scroll';
import '@splidejs/vue-splide/css';

const $q = useQuasar();

const props = defineProps({
  items: {
    type: Array,
    required: true
  },
  itemsToShow: {
    type: Number,
    default: 1
  },
  direction: {
    type: String as PropType<'ltr' | 'rtl'>,
    default: 'ltr',
  },
  breakpoints: {
    type: Object,
    default: () => ({
      1440: {
        perPage: 2,
      },
      640: {
        perPage: 1,
      }
    })
  },
  autoWidth: {
    type: Boolean,
    default: false,
  }
});

const mySplider = ref<InstanceType<typeof Splide>>();

const options = {
  type: 'loop',
  gap: '0.25rem',
  arrows: false,
  pagination: false,
  pauseOnHover: true,
  pauseOnFocus: true,
  perPage: props.itemsToShow,
  direction: props.direction,
  breakpoints: props.breakpoints,
  autoWidth: props.autoWidth,
  autoScroll: {
    speed: 1,
    autoStart: true,
    rewind: true,
    pauseOnHover: true,
    pauseOnFocus: true,
  }
};

const extensions = { AutoScroll };

const pause = () => {
  mySplider.value?.splide?.Components?.AutoScroll?.pause();
}
const play = () => {
  mySplider.value?.splide?.Components?.AutoScroll?.play();
}

const isPaused = () => {
  return mySplider.value?.splide?.Components?.AutoScroll?.isPaused();
};

defineExpose({
  pause,
  play,
  isPaused,
});

</script>

<style lang="scss">
.carousel {
  position: relative;
  box-sizing: border-box;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 0;
    height: 100%;
    width: 5%;
    pointer-events: none;
    z-index: 3;
  }

  &.is-dark::before {
    left: 0;
    background: rgb(18, 18, 18);
    background: linear-gradient(to left, rgba(18, 18, 18, 0) 0%, rgba(18, 18, 18, 1) 100%);
  }

  &.is-dark::after {
    right: 0;
    background: linear-gradient(to right, rgba(18, 18, 18, 0) 0%, rgba(18, 18, 18, 1) 100%);
  }

  &:not(.is-dark)::before {
    left: 0;
    background: linear-gradient(to left, rgba(255, 255, 255, 0) 0%, rgb(255, 255, 255) 100%);
  }

  &:not(.is-dark)::after {
    right: 0;
    background: linear-gradient(to right, rgba(255, 255, 255, 0) 0%, rgb(255, 255, 255) 100%);
  }


  .splide__track {
    box-sizing: border-box;
    .splide__list {
      transition-timing-function: linear !important;

      box-sizing: border-box;
    }
  }

  li.splide__slide {
    text-align: initial;
  }
}
</style>
