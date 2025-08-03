<template>
  <!-- input query -->
  <q-select
    ref="inputRef"
    :model-value="userInput"
    class="q-pa-md q-pa-md-xl"
    flat
    use-input
    hide-dropdown-icon
    hide-selected
    fill-input
    autocomplete="true"
    input-debounce="0"
    :options="options"
    :autofocus="false"
    :placeholder="$t('function_result_input')"
    :loading="running"
    :disable="running"
    :readonly="running"
    :label="$t('input_your_prompt_here')"
    @keyup.enter.stop="runProject"
    @filter="filterQuery"
    @input-value="(val) => userInput = val"
    :hint="$t('function_input_hint')"
  >
    <template v-slot:append>
      <div>
        <template v-if="(functionStore.results[projectId]?.debugMode || debugMode) && messages?.length && !runError">
          <q-btn v-if="!isFinalResult" flat color="primary" icon="skip_next"
                 :disable="running" @click="runProject" :label="$t('run_function_next_step')">
          </q-btn>
        </template>
        <template v-if="!messages || isFinalResult || runError">
          <q-btn flat icon="play_circle" :disable="running || !userInput" @click="debugMode=false; runProject()" :label="$t('run')"
                 color="primary">
            <q-tooltip>{{$t('run_explanation')}}</q-tooltip>
          </q-btn>
          <q-btn flat icon="not_started" :disable="running || !userInput" @click="debugMode=true; runProject()" color="secondary"
                 :label="$t('run_step1')">
            <q-tooltip>{{$t('run_step_explanation')}}</q-tooltip>
          </q-btn>
        </template>
      </div>
    </template>
    <template v-slot:prepend>
      <q-icon :name="projectModel.icon"/>
    </template>
  </q-select>
  <!-- show messages -->
  <template v-if="messages">
    <q-tabs
      v-model="tab"
      align="justify"
      class="text-grey"
      active-color="primary"
      indicator-color="primary"
      inline-label
      outside-arrows
    >
      <q-tab no-caps name="trace" :label="$t('function_result_trace')" icon="track_changes"/>
      <q-tab no-caps name="chat_result" :label="$t('function_result_chat')" icon="chat"/>
      <q-tab no-caps name="result" :label="$t('function_result_output')" icon="bug_report"/>
    </q-tabs>
    <q-separator/>

    <q-tab-panels v-model="tab">
      <q-tab-panel name="trace">
        <q-table
          flat
          :rows="rows"
          :columns="columns"
          row-key="name"
          :no-data-label="$t('no_function_trace')"
          :loading="running"
        />

      </q-tab-panel>
      <q-tab-panel name="chat_result" class="q-pa-none">
        <q-card-section>
          <q-chat-message
            v-for="(item, index) in messages"
            :key="index"
            :sent="item.role === CHAT_GPT_ROLE.USER"
            :bg-color="item.role === CHAT_GPT_ROLE.USER ? '':'msg-bubble'"
          >
            <template v-slot:name>
              <div v-if="item.role === CHAT_GPT_ROLE.FUNCTION">
                <code>{{ item.name }}</code>
              </div>
              <div v-else>
                {{ item.role }}
              </div>
            </template>
            <template v-slot:avatar>
              <template v-if="item.role === CHAT_GPT_ROLE.USER">
                <q-avatar v-if="user && user.photoURL" class="q-ml-sm">
                  <img :src="user.photoURL" referrerpolicy="no-referrer"
                       :alt="user.displayName || user.email">
                </q-avatar>
                <q-avatar v-else icon="person"/>
              </template>
              <template v-else-if="item.role === CHAT_GPT_ROLE.FUNCTION">
                <q-avatar class="q-mr-sm">
                  <q-icon name="mdi-function-variant"/>
                </q-avatar>
              </template>
              <template v-else>
                <q-avatar class="q-mr-sm">
                  <img :src="projectModel.logo"/>
                </q-avatar>
              </template>
            </template>
            <span v-if="item.function_call">
                  <q-markdown class="text-black" no-html>{{ formatFunction(item.function_call) }}</q-markdown>
            </span>
            <span v-else>
                  <q-markdown :src="`\`\`\`json\n${item.content}\n\`\`\``"
                              v-if="item.role === CHAT_GPT_ROLE.FUNCTION" no-html/>
                  <template v-else>
                  {{ item.content }}
                  </template>
            </span>

          </q-chat-message>
          <q-chat-message v-if="running" :avatar="projectModel.logo" bg-color="msg-bubble">
            <q-spinner-dots size="2rem" color="white"/>
          </q-chat-message>
        </q-card-section>

      </q-tab-panel>
      <q-tab-panel name="result" class="q-pa-none">
        <CodeEditComponent
          v-if="messages"
          v-model:code="codeSnippet"
          :show-copy="true"
          :show-save="false"
          :editable="true"
          :is-linting="true"
          class="result-detail non-selectable full-width "
        >
        </CodeEditComponent>
      </q-tab-panel>
    </q-tab-panels>
  </template>
</template>

<script setup lang="ts">
import {ref, computed, watch} from 'vue';
import {storeToRefs} from 'pinia';
import {useI18n} from 'vue-i18n';
import {useQuasar} from 'quasar';
import {useFunctionStore} from 'src/stores/functions';
import {userSettings, useUserStore} from 'src/stores/user-store';
import {CHAT_GPT_ROLE, ChatGPTMessage} from 'src/types/function';
import CodeEditComponent from '../CodeEditComponent.vue';
import {last, toPairs} from 'lodash';

const functionStore = useFunctionStore();
const {running, results} = storeToRefs(functionStore);
const {t} = useI18n();
const $q = useQuasar();

const props = defineProps<{
  projectId: string;
  projectModel: object;
}>();

const emit = defineEmits<{
  (e: 'run', projectId: string, messages?: ChatGPTMessage[], autoRun?: boolean, query?: string, callback?: any): void,
}>();

const inputRef = ref();
const tab = ref('trace');
const columns = [{
  name: 'step',
  label: t('function_trace_step'),
  field: 'step',
  align: 'left',
}, {
  name: 'name',
  label: t('function_trace_name'),
  field: 'name',
  align: 'left',
}, {
  name: 'arguments',
  label: t('function_trace_argument'),
  field: 'arguments',
  align: 'left',
}, {
  name: 'output',
  label: t('function_trace_output'),
  field: 'output',
  align: 'left',
}];

const rows = computed(() => {
  const messages = results?.value?.[props.projectId]?.messages || [];

  return messages.map((x, i) => {
    if (x.role !== CHAT_GPT_ROLE.ASSISTANT) {
      return null;
    }
    if (!x.function_call) {
      return null;
    }

    const functionCall = x.function_call;
    const potentialResult = messages[i + 1];
    const result = potentialResult?.role === 'function' ? potentialResult.content : null;

    return {
      name: functionCall?.name,
      arguments: functionCall?.arguments,
      output: result,
      step: i + 1,
    }
  }).filter(Boolean);
});

const userInput = ref<string>('');
const debugMode = ref<boolean>(false);
const jsonError = ref(false);
const options = ref(userSettings.value.queries[props.projectId] || []);
const runError = ref(false);
const userStore = useUserStore();
const {user} = storeToRefs(userStore);
const messages = computed(() => {
  return results?.value?.[props.projectId]?.messages
});
const isFinalResult = computed(() => {
  const lastMessage = last(results?.value?.[props.projectId]?.messages);
  return lastMessage?.role === CHAT_GPT_ROLE.ASSISTANT && !!lastMessage?.content;
});

watch(isFinalResult, (value) => {
  if (value) {
    if (functionStore.results[props.projectId].debugMode) {
      functionStore.results[props.projectId].debugMode = false;
    }
    $q.notify({
      message: t('function_trace_complete'),
      type: 'positive',
    });
  }
});

const codeSnippet = computed({
  get() {
    return messages.value ? JSON.stringify(messages.value, null, 2) : ''
  },
  set(value) {
    try {
      jsonError.value = false;
      const updateMessages = JSON.parse(value);
      results.value! = {
        ...results.value,
        [props.projectId]: {
          ...results.value?.[props.projectId],
          messages: updateMessages,
        }
      }
    } catch (error: any) {
      jsonError.value = true;
    }
  }
});

const filterQuery = (val: string, update: any, abort: any) => {
  update(() => {
    options.value.filter(item => item.toLowerCase().includes(val.toLowerCase()));
  });
}

const formatFunction = (functionCall: Record<string, any>) => {
  try {
    const name = functionCall.name;
    const argObject = JSON.parse(functionCall.arguments);
    const argString = toPairs(argObject).map(item => `${item[0]}=${JSON.stringify(item[1])}`).join(', ');
    return `${t('calling_function')} \`${name}\` ${t('with_argument')} \`${argString}\``;
  } catch {
    return functionCall;
  }
}

const runProject = () => {
  runError.value = false;
  // when no history messages existing or have got the final result, prevent the empty query.
  if (!userInput.value.trim() && (isFinalResult.value || !messages.value?.length)) {
    return;
  }
  if (jsonError.value) {
    $q.notify({
      message: t('invalid_json'),
      type: 'negative',
    });
    return;
  }
  if (!(functionStore.results[props.projectId]?.debugMode || debugMode) || (userInput.value.trim())) {
    results.value[props.projectId] = {
      messages: [] as ChatGPTMessage[],
      userInput: userInput.value,
    };
  }
  const query = userInput.value;
  userInput.value = '';
  if (query && !options.value.includes(query)) {
    options.value.push(query);
    userSettings.value.queries[props.projectId] = [
      ...(userSettings.value.queries[props.projectId] || []),
      query
    ];
  }

  emit('run', props.projectId, results?.value?.[props.projectId]?.messages, debugMode.value, query, () => {
    runError.value = true;
  });
}
</script>
