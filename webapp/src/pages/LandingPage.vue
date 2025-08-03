<!-- Landing page that the user arrives at if they are not logged in. Once they are logged in, they will be redirected to the Thread page -->
<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-dialog :model-value="selectedExample !== null" @hide="hideExampleCard">
      <card-component :thread="selectedExample" :with-toolbar="false"/>
    </q-dialog>

    <AuthSection id="authSection" v-bind="authSectionProps" :title="$t('landing_tagline_v3')">
      <template #logo>
        <div :class="{
            'my-font align-middle': true,
            'text-h2': $q.screen.md,
            'text-h3': $q.screen.sm,
            'text-h4': $q.screen.xs,
            'text-left': true
          }" class="row items-center no-wrap">
          <q-icon name="img:PromptPerfect-light.svg" class="q-mr-sm"/>
          PromptPerfect
        </div>
      </template>

      <template #product>
        <InfiniteCarousel ref="topCarousel" :items="examplePrompts.slice(0, examplePrompts.length / 2)"
                          :items-to-show="3">
          <template #item="{item}">
            <landing-page-carousel-card :item="item" @on-click="openCarouselItem(item, 0)"/>
          </template>
        </InfiniteCarousel>

        <InfiniteCarousel ref="bottomCarousel" :items="examplePrompts.slice(examplePrompts.length / 2)" :items-to-show="3" direction="rtl">
          <template #item="{item}">
            <landing-page-carousel-card :item="item" @on-click="openCarouselItem(item, 1)"/>
          </template>
        </InfiniteCarousel>
      </template>

      <template #statistic>
        <q-card flat class="bg-transparent" :class="`q-ma-${$q.screen.name}`">
          <q-card-section class="text-center text-overline">
            {{ $t("since_its_launching_v2") }}
          </q-card-section>
          <q-card-section class="text-center text-h6 q-pa-none q-pb-lg">
            {{
              $t("landing_page_counter", {
                numUsers: statsRationale.userCount.toLocaleString(),
                numPrompts: statsRationale.promptCount.toLocaleString()
              })
            }}
            <q-inner-loading :showing="statsRationale.userCount===0"/>
          </q-card-section>
        </q-card>
      </template>
    </AuthSection>

    <div class="row q-px-lg q-pb-md non-selectable justify-center">
      <q-banner dense rounded class="bg-negative text-white q-mb-sm" v-if="false">
        <template v-slot:avatar>
          <q-icon name="redeem"/>
        </template>
        {{ $t("banner_buy_credit_v2") }}
        <span v-for="(item, idx) in countdownTimer" :key="item.id" class="q-mr-xs text-bold">
          {{ item.time }} {{ $t(item.text) }}{{ idx === countdownTimer.length - 1 ? '!' : '' }}
        </span>
        <div class="q-mt-sm text-caption">
          {{ $t("banner_buy_credit_explain") }}
        </div>
        <template v-slot:action>
          <q-btn no-caps flat :label="`${$t('coupon')}: 1STRELEASE`" @click="copyCoupon">
            <q-tooltip>{{ $t("copy_to_clipboard") }}</q-tooltip>
          </q-btn>
        </template>
      </q-banner>
    </div>

    <q-separator inset/>
    <div class="row justify-center q-pt-xl">
      <q-card flat class="col-12 bg-transparent">
        <q-card-section class="row justify-center q-pa-xl">
          <div class="premium-hero-title col-11 col-md-8 col-xl-6" :class="{
              'text-h1': $q.screen.xl || $q.screen.lg,
              'text-h2': $q.screen.md,
              'text-h3': $q.screen.sm,
              'text-h4': $q.screen.xs,
            }">
            {{ $t("landing_welcome1_v5") }}
          </div>
        </q-card-section>

        <q-card-section class="q-pa-none">
          <q-tabs v-model="tabScreen"
                  no-caps
                  class="text-primary"
          >
            <q-tab v-for="sc in screens" :key="sc.image" :name="sc.image" :label="$t(sc.title)"/>
          </q-tabs>
          <q-tab-panels
            v-model="tabScreen"
            animated
            style="background: none"
          >
            <q-tab-panel v-for="sc in screens" :key="sc.image" :name="sc.image" class="row justify-center q-my-xl">
              <glow-image-component class="col-12 col-md-9 shadow-10 q-my-xl"
                                    :image="$q.dark.isActive?`screenshots/${tabScreen}-dark.png`:`screenshots/${tabScreen}-light.png`"
                                    :video="sc.video"
              />
            </q-tab-panel>
          </q-tab-panels>
        </q-card-section>
        <q-card-section>
          <div class="row justify-center q-gutter-xl items-center">
            <features-list-component :title-only="true" class="col-auto"/>
            <div class="col-10 col-md-5 premium-description">
              <span style="white-space: pre-line">{{ $t("landing_welcome2_v6") }}</span>
            </div>
          </div>
        </q-card-section>
        <q-card-actions align="center" class="q-gutter-md q-ma-xl">
          <q-btn class="premium-cta-button" padding="lg" size="lg" unelevated color="secondary" @click="scrollToAuthSection" icon-right="login"
                 :label="$t('login_to_get_started')" text-color="black">
          </q-btn>
          <q-btn class="premium-secondary-button" padding="lg" size="lg" outline color="primary" href="#how-does-it-work" icon-right="o_contact_support"
                 :label="$t('how_does_it_work')">
          </q-btn>
        </q-card-actions>
      </q-card>
    </div>
    <div class="row items-center justify-center q-gutter-lg q-my-xl">
      <div
        :class="{'col-12 col-md-4 premium-section-title text-gradient3': true, 'text-right': !$q.screen.lt.md, 'text-center': $q.screen.lt.md}">
        {{ $t("full_ide_prompt_v2") }}
      </div>
      <q-separator vertical v-if="!$q.screen.lt.md" color="secondary"/>

      <div class="col-12 col-md-7">
        <tutorial-component class="row justify-center q-ma-lg"/>
      </div>
    </div>
    <div class="row items-center justify-center q-gutter-lg q-my-xl">
      <div
        :class="{'col-11 col-md-4 premium-section-title text-gradient1': true, 'text-right': !$q.screen.lt.md, 'text-center': $q.screen.lt.md}">
        {{ $t("optimized_for_models_v2") }}
      </div>
      <q-separator vertical v-if="!$q.screen.lt.md" color="accent"/>

      <div class="col-11 col-md-7">
        <q-list class="row q-ma-xl" v-for="modality of ['text', 'image']" :key="modality">
          <q-item-label header class="text-overline col-12 q-ma-none">{{ $t(`${modality}_models`) }}</q-item-label>
          <q-card flat v-for="m in supportedModels.filter(model => model.modality === modality)" :key="m.name"
                  class="col-6 col-md-4 col-lg-3 cursor-pointer non-selectable q-hoverable"
          >
            <span class="q-focus-helper"></span>
            <q-item>
              <q-item-section avatar>
                <q-icon :name="m.icon"/>
              </q-item-section>
              <q-item-section>
                <q-item-label lines="1">
                  {{ $t(m.name) }}
                </q-item-label>
              </q-item-section>
              <q-tooltip max-width="200px">{{ $t(m.name + '_description') }}</q-tooltip>
            </q-item>
          </q-card>
        </q-list>
        <div class="row items-start justify-center q-mx-xl">
          <q-item-label header class="text-overline col-12 q-ma-none">{{ $t("see_before_and_after") }}</q-item-label>
          <q-scroll-area style="height: 300px; width: 100%" class="row">
            <example-card-component :prompt="item" v-for="item in examplePrompts" :key="item"
                                    :click-callback="(prompt)=>{selectedExample=prompt}"/>
          </q-scroll-area>
        </div>
      </div>
    </div>

    <div class="row items-center justify-center q-gutter-lg q-my-xl">
      <div
        :class="{'col-11 col-md-4 premium-section-title text-gradient4': true, 'text-right': !$q.screen.lt.md, 'text-center': $q.screen.lt.md}">
        {{ $t("deploy_prompt_as_service") }}
      </div>
      <q-separator vertical v-if="!$q.screen.lt.md" color="negative"/>
      <div class="col-11 col-md-7">
        <div class="row items-center justify-center q-gutter-md">
          <prompt-service-card-component :thread="promptExampleService" class="col-10 col-md-5" :with-toolbar="false"
                                         :read-only="true"/>
          <div class="col-10 col-md-5">
            <CodeTabs :codes="sourceCode"/>
          </div>
        </div>
      </div>
    </div>

    <div class="row items-center justify-center q-gutter-lg q-my-xl">
      <div
        :class="{'col-11 col-md-4 premium-section-title text-gradient2': true, 'text-right': !$q.screen.lt.md, 'text-center': $q.screen.lt.md}">
        {{ $t("fast_batch_processing_v2") }}
      </div>
      <q-separator vertical v-if="!$q.screen.lt.md" color="negative"/>
      <div class="col-11 col-md-7">
        <div class="q-ma-xl">
          {{ $t('fast_batch_details') }}
        </div>
        <Line :data="chartData" :options="chartOptions" class="q-ma-xl"/>
      </div>
    </div>

    <div class="row items-center justify-center q-gutter-lg q-my-xl">
      <div
        id="feature-list"
        :class="{'col-11 col-md-4 premium-section-title text-gradient4': true, 'text-right': !$q.screen.lt.md, 'text-center': $q.screen.lt.md}">
        {{ $t("rich_features") }}
      </div>
      <q-separator vertical v-if="!$q.screen.lt.md" color="secondary"/>
      <div class="col-12 col-md-7">
        <features-list-component class="q-ma-xl" :title-only="false"/>
      </div>
    </div>


    <div class="row q-px-lg q-mt-xl q-pb-md non-selectable justify-center">
      <div id="how-does-it-work" class="premium-section-header">
        {{ $t("how_does_it_work") }}
      </div>
    </div>
    <div class="row q-px-lg q-pb-md non-selectable justify-center">
      <q-card flat class="col-12 col-md-6 bg-transparent">
        <q-card-section>
          <q-timeline color="primary">
            <q-timeline-entry
              :subtitle="$t('select_target_model')"
            >
              <form>
                <q-btn-dropdown flat
                                :label="$t(targetModel.name || 'select_model_v3')"
                                :icon="targetModel? supportedModels.find(model => model.name === targetModel.name).icon: 'view_in_ar'"
                >
                  <q-list>
                    <q-item clickable v-close-popup v-for="(item, index) in supportedModels"
                            :key="item.name" @click="targetModel=item">
                      <q-item-section avatar>
                        <q-icon :name="item.icon"/>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>
                          {{ $t(item.name) }}
                        </q-item-label>
                        <q-item-label caption style="max-width: 300px">
                          {{ $t(`${item.name}_description`) }}
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-btn-dropdown>
              </form>
            </q-timeline-entry>
            <q-timeline-entry
              :subtitle="$t('landing_input_pending_v2')"
            >
              <form>
                <q-select
                  v-model="selectedItem"
                  :options="availableExamples.map((item, index) => {return {label: item.prompt, value: item}})"
                  outlined
                  :label="$t('original_prompt')"
                  emit-value
                  map-options
                  class="q-mt-auto q-mb-md"
                >
                </q-select>
              </form>
            </q-timeline-entry>

            <q-timeline-entry
              :subtitle="$t('compare_side_by_side')"
              color="secondary"
            >
              <card-component :thread="selectedItem" v-if="selectedItem" :with-toolbar="false"/>

            </q-timeline-entry>
            <q-timeline-entry
              :subtitle="$t('landing_make_rational_v2')"
            >
            </q-timeline-entry>
          </q-timeline>
        </q-card-section>
      </q-card>
    </div>


    <div class="q-my-xl row justify-center">
      <q-tabs
        v-model="tabUser"
        no-caps
        class="text-primary col-12 col-md-6"
      >
        <q-tab :name="item.name" :label="item.target" v-for="item in userStories" :key="item.name"/>
      </q-tabs>
    </div>

    <div class="q-pb-md row justify-center">
      <q-tab-panels
        v-model="tabUser"
        animated
        transition-prev="jump-up"
        transition-next="jump-up"
        class="col-12 col-sm-9 col-md-6"
      >
        <q-tab-panel v-for="item in userStories" :key="item.name" :name="item.name">
          <q-card flat>
            <q-card-section horizontal>
              <q-img
                class="col-4"
                :src="item.image"
              />

              <q-card-section>
                <div class="text-overline">{{ item.name }}</div>
                <div class="text-caption">{{ item.userTitle }}</div>
                <div :class="`text-h3 q-mt-sm q-mb-xs ${item.font} non-selectable`">{{ item.userTagline }}</div>
                <div style="white-space: pre-line">
                  {{ item.userStory }}
                </div>
              </q-card-section>
            </q-card-section>

          </q-card>
        </q-tab-panel>
      </q-tab-panels>
    </div>


    <div class="row q-px-lg q-mt-xl q-pb-md non-selectable justify-center">
      <div class="premium-section-header">
        {{ $t("faq") }}
      </div>
      <br>
    </div>
    <div class="q-pa-xl row items-start q-gutter-xl justify-center">
      <q-list style="max-width: 500px">
        <q-expansion-item
          group="somegroup"
          popup
          :label="item.question"
          :default-opened="index===0"
          header-class="text-primary"
          v-for="(item, index) in faqComputed" :key="item.title"
        >
          <q-card>
            <q-card-section>
              {{ item.answer }}
            </q-card-section>
          </q-card>
        </q-expansion-item>
      </q-list>
    </div>
    <div class="q-mx-xl">
      <PaywallComponent/>
    </div>

    <div class="row q-px-lg q-my-xl q-pb-md non-selectable justify-center">
      <q-btn class="premium-cta-button" padding="lg" size="lg" unelevated color="secondary" @click="scrollToAuthSection" icon-right="login"
             :label="$t('login_to_get_started')" text-color="black">
      </q-btn>
    </div>
    <div class="row q-px-lg q-mt-xl q-pb-md non-selectable justify-center">
      <div class="premium-section-header">
        {{ $t("other_products") }}
      </div>
      <br>
    </div>
    <CrossSelling
      :row-class="'row items-start q-pa-md q-gutter-md q-my-lg non-selectable justify-center'"/>
  </q-page>
</template>

<script setup lang="ts">
import {auth, functions} from 'src/fb';
import {useRouter} from 'vue-router';
import {computed, ref, watch} from 'vue';
import PaywallComponent from 'components/PaywallComponent.vue';
import {useI18n} from 'vue-i18n';
import {useQuasar, getCssVar} from 'quasar';
import {httpsCallable} from 'firebase/functions';
import {examplePrompts, supportedModels} from 'stores/prompts';
import CardComponent from 'components/CardComponent.vue';
import {Line} from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler
} from 'chart.js'
import CrossSelling from 'src/shared/components/cross-selling/CrossSelling.vue';
import TutorialComponent from 'components/TutorialComponent.vue';
import ExampleCardComponent from 'components/ExampleCardComponent.vue';
import GlowImageComponent from 'components/GlowImageComponent.vue';
import PromptServiceCardComponent from 'components/services/PromptServiceCardComponent.vue';
import CodeTabs from 'components/CodeTabs.vue';
import AuthSection from 'src/shared/components/auth/AuthSection.vue';
import InfiniteCarousel from 'src/shared/components/InfiniteCarousel.vue';
import {scrollToAuthSection} from 'src/shared/utils';
import {useUserStore, loadUserSettings} from '../stores/user-store';
import {storeToRefs} from 'pinia';
import LandingPageCarouselCard from 'components/LandingPageCarouselCard.vue';

ChartJS.register(Title, Tooltip, Legend, LineElement, CategoryScale, LinearScale, PointElement, Filler)

const targetModel = ref(supportedModels[0]);
const availableExamples = computed(() => {
  return examplePrompts.filter((item) => item.targetModel === targetModel.value.name)
})

const selectedItem = ref(availableExamples.value[0]);

const selectedExample = ref(null);
const topCarousel = ref(null);
const bottomCarousel = ref(null);

watch(targetModel, (newVal) => {
  selectedItem.value = availableExamples.value[0]
})

const {t, te} = useI18n({useScope: 'global'})
const {locale, availableLocales} = useI18n({useScope: 'global'})
const $q = useQuasar();
if (availableLocales.includes($q.lang.getLocale())) {
  locale.value = $q.lang.getLocale()
}

const router = useRouter();

const authSectionProps = computed(() => {
  return {
    backgroundPath: 'login-background.svg',
    auth: auth,
    customParams: {
      app: 'promptperfect',
      provider: 'wechat-promptperfect',
    }
  }
});

function getFAQs() {
  const faq = ref<FAQType[]>([])
  type FAQType = { question: string, answer: string, topic: string }

  for (let i = 0; i < 10; i++) {
    if (te('faq_pp_q' + i)) {
      faq.value.push({
        question: t('faq_pp_q' + i),
        answer: t('faq_pp_a' + i),
        topic: t('topic_pp_' + i)
      })
    }
  }
  return faq
}

const faqComputed = computed(() => {
  return getFAQs().value
})

const userStories = computed(() => {
  return [
    {
      image: 'userstories/deepankar-florian.png',
      name: 'Deepankar & Florian',
      target: t('target1_v2'),
      userTitle: t('userTitle1_v2'),
      font: 'handwritten1',
      userTagline: t('userTagline1_v2'),
      userStory: t('userStory1_v2'),
    },
    {
      image: 'userstories/kelly.png',
      name: 'Kelly',
      target: t('target2_v2'),
      userTitle: t('userTitle2_v2'),
      font: 'handwritten2',
      userTagline: t('userTagline2_v2'),
      userStory: t('userStory2_v2'),
    },
    {
      image: 'userstories/alaeddine.png',
      name: 'Alaeddine',
      target: t('target3_v2'),
      font: 'handwritten3',
      userTitle: t('userTitle3_v2'),
      userTagline: t('userTagline3_v2'),
      userStory: t('userStory3_v2'),
    }
  ]
})

const screens = ref([{
  image: 'Prompts',
  title: 'optimized_for_models',
  video: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-first-optimize.mp4',
},
  {
    image: 'streamline',
    title: 'home_streamline',
    video: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-streamline-mode.mp4'
  },
  {
    image: 'fewshot_prompt',
    title: 'home_fewshot',
    video: 'https://jina-ai-gmbh.ghost.io/content/media/2023/06/promptperfect-fewshot.mp4',
  },
  {
    image: 'services',
    title: 'Prompt_as_service',
    video: 'https://jina-ai-gmbh.ghost.io/content/media/2023/06/promptperfect-paas-1.mp4'
  },
  {
    image: 'arena',
    title: 'compare_multiple_models_in_arena',
    video: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-arena.mp4'
  }])

const tabUser = ref(userStories.value[0].name);
const tabScreen = ref(screens.value[0].image);

const userStore = useUserStore();
const {user} = storeToRefs(userStore);
watch(user, (newVal) => {
  if (newVal) {
    loadUserSettings($q, locale);
    router.push({path: '/home'});
  }
}, {immediate: true})

const getStats = httpsCallable(functions, 'stats');

type StatsType = { userCount: number, promptCount: number }
const statsRationale = ref<StatsType>({userCount: 0, promptCount: 0});
getStats({}).then((res) => {
  statsRationale.value = res.data as StatsType;
});


const chartData = ref({
  labels: [1, 8, 16, 32, 64, 128],
  datasets: [
    {
      label: t('hq_off'),
      data: [10025.4,
        14503.8,
        17173.8,
        18599.2,
        20083.8,
        23209.8],
      borderColor: getCssVar('secondary'),
      fill: true,
    },
    {
      label: t('hq_on'),
      data: [29600,
        46520.4,
        51668.8,
        53537.6,
        65371,
        79002.6],
      borderColor: getCssVar('primary'),
      fill: true,
    },
  ],
});

const chartOptions = ref({
  responsive: true,
  maintainAspectRatio: true,

  scales: {
    x: {
      title: {
        display: true,
        text: t('batch_size'),
      },
    },
    y: {
      title: {
        display: true,
        text: t('time_in_seconds')
      },
      ticks: {
        callback: function (value) {
          return (value / 1000).toFixed(0) + 's'; // Convert milliseconds to seconds
        },
      },
    },
  },
  plugins: {
    tooltip: {
      callbacks: {
        label: function (context) {
          const batch_size = context.chart.data.labels[context.dataIndex];
          const value = context.parsed.y;
          const seconds = (value / 1000).toFixed(2);
          const qps = (batch_size / value * 1000).toFixed(2);
          return `${context.dataset.label}: ${seconds}s (QPS: ${qps} ${t('qps')})`;
        },
      },
    },
    title: {
      display: true,
      text: t('benchmark_conditions'),
    },
  }
});

const promptExampleService = ref({
  model: 'chatgpt',
  prompt: `Create a rap battle in the style of Wild 'N Out between [characterA] and [characterB]. Each participant should have three rounds to showcase their skills, with each round having a specific theme or topic (e.g., meme, lifestyle, pop culture). The lyrics should be clever, witty, and showcase your creativity while also being appropriate for all audiences.

Please note that you should aim to make this an entertaining and engaging experience for both participants and any potential audience members. You may draw inspiration from existing rap battles but try to incorporate unique elements that highlight your individual strengths as rappers.`,
  _id: 'example',
  available: true,
  quota: 20,
  timesRan: 0,
  variableNames: ['characterA', 'characterB'],
})

const prefixUrl = 'https://api.promptperfect.jina.ai/';
const parameters = JSON.stringify(promptExampleService.value.variableNames.reduce((prev, curr) => ({
  ...prev,
  [curr]: 'xxx'
}), {}));
const openToPublic = ref(true);

const sourceCode = computed(() => {
  return openToPublic.value ? {
    'curl': {
      code: `
\`\`\`bash
curl "${prefixUrl}${promptExampleService.value._id}" \\
  -H "content-type: application/json" \\
  --data '{"parameters": ${parameters}}'
\`\`\`
  `, lang: 'bash'
    },
    'javascript': {
      code: `
\`\`\`javascript
resp = fetch('${prefixUrl}${promptExampleService.value._id}', {
  headers: {
    'content-type': 'application/json'
  },
  body: JSON.stringify({
    "parameters": ${parameters},
  }),
  method: 'POST'
});
\`\`\`
  `, lang: 'javascript'
    },
    'python': {
      code: `
\`\`\`python
#!pip install requests
import requests

url = "${prefixUrl}${promptExampleService.value._id}"

headers = {
    "Content-Type": "application/json"
}

response = requests.post(url, headers=headers, json={
    "parameters": ${parameters}
})

print(response.json())
\`\`\`
    `, lang: 'python'
    }
  } : {
    'curl': {
      code: `
\`\`\`bash
curl "${prefixUrl}${promptExampleService.value._id}" \\
  -H "x-api-key: token $YOUR_GENERATED_SECRET" \\
  -H "content-type: application/json" \\
  --data '{"parameters": ${parameters}}'
\`\`\`
  `, lang: 'bash'
    },
    'javascript': {
      code: `
\`\`\`javascript
resp = fetch('${prefixUrl}${promptExampleService.value._id}', {
  headers: {
    'x-api-key': \`token $\{YOUR_GENERATED_SECRET\}\`,
    'content-type': 'application/json'
  },
  body: JSON.stringify({
    "parameters": ${parameters},
  }),
  method: 'POST'
});
\`\`\`
  `, lang: 'javascript'
    },
    'python': {
      code: `
\`\`\`python
#!pip install requests
import requests

YOUR_GENERATED_SECRET = "your_secret_here"

url = "${prefixUrl}${promptExampleService.value.prompt._id}"

headers = {
    "x-api-key": f"token {YOUR_GENERATED_SECRET}",
    "Content-Type": "application/json"
}

response = requests.post(url, headers=headers, json={
    "parameters": parameters
})
print(response.json())
\`\`\`
    `, lang: 'python'
    }
  }
});

const getLineClamp = (id: string) => {
  const container = document.getElementById(id);
  if (container) {
    const style = window.getComputedStyle(container, null);
    const lineHeight = parseInt(style.getPropertyValue('line-height'));
    const height = parseInt(style.getPropertyValue('height'));
    return Math.floor(height / lineHeight) - 1;
  }
  return
}

const openCarouselItem = (prompt: any, index: number) => {
  if (index === 0) {
    topCarousel.value?.pause();
  } else {
    bottomCarousel.value?.pause();
  }
  selectedExample.value = prompt;
}

const hideExampleCard = () => {
  selectedExample.value = null;
  if (topCarousel.value?.isPaused()) {
    topCarousel.value?.play();
  }
  if (bottomCarousel.value?.isPaused()) {
    bottomCarousel.value?.play();
  }
}
</script>

<style lang="scss">
.examples-container {
  columns: 5;
  gap: 1rem;

  .example-cell {
    break-inside: avoid;
    width: calc(100% - 1.25rem);
  }
}

@media screen and (max-width: $breakpoint-xs-max) {
  .examples-container {
    columns: 2;
  }
}

@media screen and (max-width: $breakpoint-sm-max) and (min-width: $breakpoint-sm-min) {
  .examples-container {
    columns: 3;
  }
}

.text-gradient1 {
  background-image: linear-gradient(
      45deg,
      var(--q-warning) 25%,
      var(--q-accent)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  -moz-background-clip: text;
  -moz-text-fill-color: transparent;
}

.text-gradient2 {
  background-image: linear-gradient(
      45deg,
      var(--q-primary) 25%,
      var(--q-negative)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  -moz-background-clip: text;
  -moz-text-fill-color: transparent;
}

.text-gradient3 {
  background-image: linear-gradient(
      45deg,
      var(--q-accent) 25%,
      var(--q-secondary)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  -moz-background-clip: text;
  -moz-text-fill-color: transparent;
}

.text-gradient4 {
  background-image: linear-gradient(
      45deg,
      var(--q-warning) 25%,
      var(--q-secondary)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  -moz-background-clip: text;
  -moz-text-fill-color: transparent;
}

.carousel-item {
  direction: ltr;

  &-content {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    text-overflow: ellipsis;
  }
}

// Premium Apple iOS Typography System
.premium-hero-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, sans-serif;
  font-weight: 700;
  line-height: 1.0625;
  letter-spacing: -0.003em;
  color: #1d1d1f;
  margin-bottom: 24px;
  
  .body--dark & {
    color: #f5f5f7;
  }
}

.premium-section-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, sans-serif;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.125;
  letter-spacing: 0.004em;
  padding: 16px;
  
  @media (max-width: 768px) {
    font-size: 28px;
    line-height: 1.1429;
    letter-spacing: 0.007em;
  }
}

.premium-section-header {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, sans-serif;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.1429;
  letter-spacing: 0.007em;
  color: #1d1d1f;
  
  .body--dark & {
    color: #f5f5f7;
  }
  
  @media (max-width: 768px) {
    font-size: 24px;
    line-height: 1.1667;
    letter-spacing: 0.009em;
  }
}

.premium-description {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;
  font-size: 21px;
  font-weight: 400;
  line-height: 1.381;
  letter-spacing: 0.011em;
  color: #1d1d1f;
  
  .body--dark & {
    color: #a1a1a6;
  }
  
  @media (max-width: 768px) {
    font-size: 19px;
    line-height: 1.421;
    letter-spacing: 0.012em;
  }
}

.premium-cta-button {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;
  font-weight: 500;
  letter-spacing: -0.022em;
  border-radius: 980px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.6, 1);
  box-shadow: 
    0 4px 8px rgba(0, 0, 0, 0.12),
    0 2px 4px rgba(0, 0, 0, 0.08);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 
      0 8px 16px rgba(0, 0, 0, 0.16),
      0 4px 8px rgba(0, 0, 0, 0.12);
  }
  
  &:active {
    transform: translateY(0);
  }
}

.premium-secondary-button {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;
  font-weight: 500;
  letter-spacing: -0.022em;
  border-radius: 980px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.6, 1);
  border-width: 2px;
  
  &:hover {
    transform: translateY(-1px);
    background: rgba(0, 122, 255, 0.04);
  }
  
  &:active {
    transform: translateY(0);
  }
}
</style>
