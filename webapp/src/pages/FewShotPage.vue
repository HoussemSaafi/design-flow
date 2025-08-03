<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-banner dense inline-actions rounded class="bg-negative text-dark" v-if="creditData.remaining<=3">
      <template v-slot:avatar>
        <q-icon name="monetization_on"/>
      </template>
      {{ $t("you_have") }} {{ creditData.remaining }} {{ $t("you_have2") }}
      <template v-slot:action>
        <q-btn flat :label="$t('buy_more')" to="/billing"/>
      </template>
    </q-banner>
    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("fewshot_prompt") }}
        <badge-component badge-type="llm"/>
      </div>
      {{ $t("fewshot_prompt_description") }}
    </q-card-section>
    <q-card-section>
    <q-btn-group flat>
    <q-btn color="primary" flat :label="$t('create_new_prompt')" icon="note_add" @click="addNewFewShot" padding="lg"></q-btn>
    <q-btn flat :label="$t('watch_tutorial')" icon="o_smart_display" @click="tutorialStore.openVideo(tutorialVideos.find(item=> item.image==='fewshot.svg'))" padding="lg"></q-btn>
      </q-btn-group>
    </q-card-section>
    <div class="row justify-center">
      <q-list class="col-12 q-my-md">
        <few-shot-card-component
          :thread="item"
          v-for="item in userSettings.fewShotPrompts"
          :key="item.id"
          @delete="deleteStore"
          @update="writeStore"
          :is-open="justCreatedId===item.id"
        />
      </q-list>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import {onMounted, ref, watch,} from 'vue';
import {
  userSettings,
  saveUserSettings, useUserStore,
} from 'stores/user-store';
import {useTutorialStore} from 'src/stores/tutorial';
import {useQuasar} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import FewShotCardComponent from 'components/FewShotCardComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import { storeToRefs } from 'pinia';

// connectFunctionsEmulator(functions, "localhost", 5001);
const analytics = getAnalytics();
const $q = useQuasar();
const userStore = useUserStore();
const tutorialStore = useTutorialStore();
const { videos: tutorialVideos } = storeToRefs(tutorialStore);
const justCreatedId = ref('');

const { credit: creditData } = storeToRefs(userStore);


watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});


function writeStore(data) {
  userSettings.value.fewShotPrompts[userSettings.value.fewShotPrompts.findIndex((el) => el.id === data.id)] = data;
}

function deleteStore(id: string) {
  userSettings.value.fewShotPrompts = userSettings.value.fewShotPrompts.filter((el) => el.id !== id);
}

function addNewFewShot() {
  const newFewShot = {
    prompt: {
      examples: [],
      instruction: '',
      target: '',
    },
    features: [],
    targetModel: 'chatgpt',
    targetLanguage: userSettings.value.lastPromptSettings.targetLanguage || 'en',
    resultCount: userSettings.value.lastPromptSettings.resultCount || 2,
    id: uuidv4(),
    createdAt: new Date().getTime(),
  }
  userSettings.value.fewShotPrompts.unshift(newFewShot);
  justCreatedId.value = newFewShot.id;
  logEvent(analytics, 'PP_new_fewshot', {
    total: userSettings.value.fewShotPrompts.length
  });
}

function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    // eslint-disable-next-line no-mixed-operators
    const r = (Math.random() * 16) | 0,
      // eslint-disable-next-line no-mixed-operators
      v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

onMounted(() => {
  setTimeout(() => {
    if (userSettings.value.fewShotPrompts.length === 0) {
      userSettings.value.fewShotPrompts = [{
        id: 'example1',
        prompt: {
          instruction: 'Convert movie titles into emoji.',
          examples: [
            {
              input: 'Back to the Future',
              output: '👨👴🚗🕒',
            },
            {
              input: 'Batman',
              output: '🤵🦇',
            },
            {
              input: 'Transformers',
              output: '🚗🤖',
            }
          ],
          target: 'Star Wars'
        },
        features: ['singleline_example'],
        targetModel: 'chatgpt',
        createdAt: 1685950083232
      },
        {
          id: 'example2',
          prompt: {
            instruction: 'Please provide translations for "prompt" and "token" in the context of LLMs, leveraging existing translations for reference.',
            examples: [
              {
                input: 'Prompt (de)',
                output: 'Aufforderung',
              },
              {
                input: 'Token (de)',
                output: 'Teilwort',
              },
              {
                input: 'Prompt (ar)',
                output: 'توجيه',
              },
              {
                input: 'Token (ar)',
                output: 'رمز',
              },
              {
                input: 'Prompt (ko)',
                output: '프롬프트',
              },
              {
                input: 'Token (ko)',
                output: '토큰',
              },
              {
                input: 'Prompt (zh-CN)',
                output: '提示词',
              },
              {
                input: 'Token (zh-CN)',
                output: '词元',
              }
            ],
            target: 'Prompt (es)'
          },
          features: ['singleline_example'],
          targetModel: 'gpt-4',
          createdAt: 1685954083232
        }];
      justCreatedId.value = 'example1';
    }
    if (userSettings.value.fewShotPrompts.length === 2 && userSettings.value.fewShotPrompts[0].id === 'example1') {
      justCreatedId.value = 'example1';
    }
  }, 0)
})
</script>
