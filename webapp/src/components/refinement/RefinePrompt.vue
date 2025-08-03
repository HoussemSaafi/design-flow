<template>
  <q-list class="q-mt-md">
    <q-form
      ref="qAndAForm"
      v-if="history && Object.keys(history).length"
    >
      <template v-for="(_, question) in history" :key="question">
        <q-item>

            <q-input
              class="full-width"
              v-model="history[question]"
              :on-update:model-value="(value) => history[question] = value"
              :label="question"
              :disable="userSettings.stepHistoryIndex < userSettings.stepHistory.length - 1"
            />
        </q-item>
      </template>
    </q-form>
    <q-item v-else>
      <q-item-section caption class="text-center">
        <q-item-label caption>{{ t('prompt_refinement_empty') }}</q-item-label>
      </q-item-section>
    </q-item>
    <q-item class="justify-center">
      <q-btn
        flat
        :label="t('improve_my_prompt_with_answer')"
        icon="auto_fix_high"
        no-caps
        class="full-width"
        @click="onRefinement"
        :disable="userSettings.stepHistoryIndex < userSettings.stepHistory.length - 1"
      />
    </q-item>
  </q-list>
</template>

<script setup lang="ts">
import {PropType, onMounted, ref} from 'vue';
import {QForm} from 'quasar';
import {useI18n} from 'vue-i18n';
import {userSettings} from '../../stores/user-store';

const {t} = useI18n({useScope: 'global'})

const props = defineProps({
  action: {
    type: Object as PropType<{
      label: string,
      icon: string,
      vIf: () => boolean,
      handler: (questions: string[], answers: string[]) => void
    }>
  },
})

const history = ref()
const qAndAForm = ref<QForm>()

const onRefinement = () => {
  const questions = history.value ? Object.keys(history.value) : []
  const answers = history.value ? Object.values<string>(history.value) : []
  props.action?.handler(questions, answers)
}

onMounted(() => {
  history.value = userSettings.value.stepHistory[userSettings.value.stepHistoryIndex].draftRequest.refinement
})
</script>
