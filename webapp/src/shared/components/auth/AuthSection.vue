<template>
  <q-card id="auth-section" flat :class="`bg-transparent row justify-center auth-section ${cardClass}`" ref="authSectionRef">
    <q-card-section class="col-12 row items-start"  :horizontal="horizontal">
      <q-img class="auth-section-background" fit="fill" :style="`right: ${horizontal ? '-10rem': '0'}; top: -1.5rem; max-width: 1000px; height: 100%;`" v-if="backgroundPath" :src="backgroundPath"></q-img>
      <!-- left side -->
      <q-card-section class="col-md-7 col-lg-8 auth-section-content" style="max-width: 100%">
        <!-- logo -->
        <div class="text-h3">
          <slot name="logo"></slot>
        </div>
        <!-- title -->
        <slot name="title">
          <div class="q-mt-sm q-ml-xl text-weight-light" style="fontSize: 19px">
            {{ title }}
          </div>
        </slot>

        <!-- products arena -->
        <div class="q-my-xl">
          <slot name="product">
            products
          </slot>
        </div>

        <!-- statistic -->
        <div class="q-mt-xl">
          <slot name="statistic">
            statistic
          </slot>
        </div>

        <!-- partners logo -->
        <div class="partner-logos flex">
          <slot name="partners">
            <q-img v-for="(logo, index) in partnerLogos"
            :key="index" :src="logo" fit="contain"
            :width="$q.screen.lt.lg ? '100%' : '85%'">
            </q-img>
          </slot>
        </div>
      </q-card-section>

      <!-- right side -->
      <q-card-section class="col-md-5 col-lg-4 column items-center q-pa-none q-pt-xl" style="max-width: 100%; margin: 0 auto">
        <slot name="right">
          <AuthComponent :auth="auth" :custom-params="customParams" @on-event="event => emit('onEvent', event)"></AuthComponent>
        </slot>
      </q-card-section>

    </q-card-section>

    <Transition name="bounce">
      <div v-if="downHintVisible" class="fixed q-my-none q-mx-auto z-top" style="bottom: 4rem;">
        <q-btn fab icon="expand_more" class="bg-transparent lock-blur" text-color="primary" flat @click="scroll" />
      </div>
    </Transition>
  </q-card>
</template>

<script setup lang="ts">
import { PropType, computed, onMounted, onUnmounted, ref } from 'vue';
import AuthComponent from './AuthComponent.vue';
import { Auth } from 'firebase/auth';
import { QCard, useQuasar } from 'quasar';
import { PARTNER_LOGOS } from './types';
import { throttle } from 'quasar';

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  backgroundPath: {
    type: String,
  },
  auth: {
    type: Object as PropType<Auth>,
    required: true,
  },
  partners: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  customParams: {
    type: Object,
  }
});

const emit = defineEmits(['onEvent']);

const $q = useQuasar();

const authSectionRef = ref<QCard>();

const horizontal = computed(() => {
  if ($q.screen.width < 1080) {
    return false;
  }
  return true;
});

const cardClass = computed(() => {
  if ($q.screen.gt.sm) {
    return 'q-px-xl q-py-lg';
  }
  return 'q-px-sm q-py-xs';
})

const getRandomIndices = (length: number, count: number) => {
  const indices: number[] = [];
  while (indices.length < count) {
    const index = Math.floor(Math.random() * length);
    if (!indices.includes(index)) {
      indices.push(index);
    }
  }
  return indices;
}

const partnerLogos = computed(() => {
  const { partners } = props;
  const logos = [];
  const AllPartners = !partners || partners.length === 0 ?  Object.values(PARTNER_LOGOS) : partners;
  const indices = getRandomIndices(AllPartners.length, 10);

  for (const index of indices) {
    logos.push(AllPartners[index]);
  }
  return logos;
});

const downHintVisible = ref(true);
const updateHintVisibility = throttle(() => {
  const el: HTMLElement = authSectionRef.value?.$el;
  if (!el) {
    return;
  }

  const {bottom, height} = el.getBoundingClientRect();
  if (bottom < height/2) {
    downHintVisible.value = false;
  } else {
    downHintVisible.value = true;
  }
}, 200);

const scroll = () => {
  const el: HTMLElement = authSectionRef.value?.$el;
  if (!el) {
    return;
  }

  const {height} = el.getBoundingClientRect();
  window.scrollTo({
    top: height,
    behavior: 'smooth',
  });
}

onMounted(() => {
  const el = authSectionRef.value?.$el;
  if (el) {
    document.addEventListener('scroll', updateHintVisibility);
    window.addEventListener('resize', updateHintVisibility);
  }
});

onUnmounted(() => {
  const el = authSectionRef.value?.$el;
  if (el) {
    document.removeEventListener('scroll', updateHintVisibility);
    window.removeEventListener('resize', updateHintVisibility);
  }
});

</script>

<style scoped lang="scss">
.auth-section {
  position: relative;
  overflow: hidden;
  // padding: 4rem 4rem;

  &-background {
    position: absolute;
    z-index: -1;
  }

  .partner-logos {
    display: grid;
    gap: 1rem;
    width: 85%;
    margin: 0 auto;
    grid-template-columns: repeat(5, 1fr);
  }
}

.bounce-enter-active {
  animation: bounce-in 0.5s;
}
.bounce-leave-active {
  animation: bounce-in 0.5s reverse;
}
@keyframes bounce-in {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.25);
  }
  100% {
    transform: scale(1);
  }
}
</style>
