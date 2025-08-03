<template>
  <div class="c-dynamicShadowImage rounded-borders" v-if="showVideo">
    <video controls style="width: 100%; height: auto" autoplay muted>
      <source :src="video"
              type="video/mp4">
      {{ $t('video_not_supported') }}
    </video>
  </div>
  <div class="c-dynamicShadowImage rounded-borders cursor-pointer" v-else @click="showVideo = true">
    <q-img class="feature-image feature-image--object" :src="image" @mouseenter="mouseEnter=true"
           @mouseleave="mouseEnter=false">
      <div class="absolute-center text-subtitle1 text-center lock-blur rounded-borders" v-if="mouseEnter">
        <q-btn flat round icon="play_arrow" @click="showVideo = true"></q-btn>
      </div>
    </q-img>
    <q-img class="feature-image feature-image--shadow" :src="image">
    </q-img>

  </div>
</template>

<script setup lang="ts">
import {ref} from "vue";

const props = defineProps(
  {
    image: String,
    video: String
  }
)

const mouseEnter = ref(false);
const showVideo = ref(false);
</script>
<style scoped lang="scss">

.c-dynamicShadowImage {
  position: relative;

  .feature-image {
    width: 100%;
    -webkit-border-radius: 8px;
    -khtml-border-radius: 8px;
    -moz-border-radius: 8px;
    border-radius: 8px;

    &--object {
      z-index: 2;
      position: relative;
    }

    &--shadow {
      position: absolute;
      bottom: -20px;
      left: 0;
      z-index: 1;
      filter: blur(30px);
      -webkit-filter: blur(30px);
      -webkit-backface-visibility: hidden;
      -moz-backface-visibility: hidden;
      -webkit-transform: translate3d(0, 0, 0);
      -moz-transform: translate3d(0, 0, 0);
    }
  }
}
</style>
