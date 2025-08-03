<template>
  <q-tabs
    v-model="tab"
    align="justify"
    class="text-grey"
    active-color="primary"
    indicator-color="primary"
    inline-label
    outside-arrows
  >
    <q-tab name="json" :label="$t('function_json')" icon="schema"/>
    <q-tab name="code" :label="$t('function_code')" icon="data_object" />
    <q-tab name="examples" :label="$t('function_examples')" icon="output" />
  </q-tabs>
  <q-separator/>

  <q-tab-panels
    v-model="tab" animated
    :class="$q.dark.isActive ? 'bg-dark': 'bg-blue-grey-0'"
  >
    <!-- function json schema -->
    <q-tab-panel name="json" class="q-pa-none">
      <CodeEditComponent
        v-model:code="jsonSchemaString"
        :is-linting="true"
        :language="funcRequest.language"
        :loading="updatingFunctions[funcRequest.name]"
        :auto-gen-source="$t('function_code')"
        @save="updateFunction($event, CONTENT_TYPES.JSON)"
        @copy="copyCodeToClipboard($event, CONTENT_TYPES.JSON)"
      ></CodeEditComponent>
    </q-tab-panel>

    <!-- function source code -->
    <q-tab-panel name="code" class="q-pa-none">
      <CodeEditComponent
        v-model:code="funcRequest.sourceCode"
        :language="funcRequest.language"
        :loading="updatingFunctions[funcRequest.name]"
        :show-re-run="true"
        @save="updateFunction($event, CONTENT_TYPES.CODE)"
        @copy="copyCodeToClipboard($event, CONTENT_TYPES.CODE)"
        @rerun="emit('rerun', projectId, funcRequest)"
      ></CodeEditComponent>
    </q-tab-panel>

    <!-- function example outputs -->
    <q-tab-panel name="examples" class="q-pa-none">
      <CodeEditComponent
        v-model:code="exampleOutputsString"
        :language="funcRequest.language"
        :loading="updatingFunctions[funcRequest.name]"
        :auto-gen-source="$t('function_code')"
        @save="updateFunction($event, CONTENT_TYPES.EXAMPLE)"
        @copy="copyCodeToClipboard($event, CONTENT_TYPES.EXAMPLE)"
      ></CodeEditComponent>

    </q-tab-panel>
  </q-tab-panels>
</template>

<script setup lang="ts">
import { ref, watch, toRefs } from 'vue';
import { storeToRefs } from 'pinia';
import { copyToClipboard, useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { FunctionObject } from 'src/types/function';
import { useFunctionStore } from 'src/stores/functions';
import CodeEditComponent from '../CodeEditComponent.vue';

const functionStore = useFunctionStore();
const { updatingFunctions } = storeToRefs(functionStore);
const $q = useQuasar();
const { t } = useI18n();
const props = defineProps<{
  functionObject: FunctionObject,
  projectId: string,
}>();

const emit = defineEmits<{
  (e: 'update', projectId: string, func: FunctionObject, type: CONTENT_TYPES): void
  (e: 'remove', projectId: string, func: FunctionObject): void
  (e: 'rerun', projectId: string, func: FunctionObject): void
  (e: 'copy', value: string, type: string): void
}>();

const { functionObject, projectId } = toRefs(props);

enum CONTENT_TYPES {
  'JSON' = 'jsonSchema',
  'CODE' = 'sourceCode',
  'EXAMPLE' = 'pseudo_return_examples',
}

const funcRequest = ref<FunctionObject>({...functionObject.value});
const jsonSchemaString = ref(JSON.stringify(funcRequest.value.jsonSchema, null, 2));
const exampleOutputsString = ref(funcRequest.value.exampleOutputs?.map((x)=> {
  if (typeof x === 'string') {
    return x;
  }
  return JSON.stringify(x, null, 2);
}).join(',\n\n') || '');
const tab = ref('json');

const copyCodeToClipboard = (value: any, type: CONTENT_TYPES) => {
  return copyToClipboard(value).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });

    emit(
      'copy',
      value,
      type
    );
  });
}

const updateFunction = async (value: string, type: CONTENT_TYPES) => {
  const payload = {
    ...funcRequest.value,
  };
  switch (type) {
    case CONTENT_TYPES.JSON:
      try {
        const result = JSON.parse(value);
        if (!result.name) {
          $q.notify({
            message: t('invalid_json') + ': ' + t('missing_function_name'),
            type: 'negative',
          });
          return;
        }
        payload.jsonSchema = result;
      } catch (e) {
        $q.notify({
          message: t('invalid_json'),
          type: 'negative',
        });
        return;
      }
      break;
    case CONTENT_TYPES.CODE:
      payload.sourceCode = value;
      break;
    case CONTENT_TYPES.EXAMPLE:
      payload.exampleOutputs = value.split(',\n\n');
      break;
  }
  emit('update', projectId.value, payload, type);
}

watch(functionObject, () => {
  funcRequest.value = {...functionObject.value};
  jsonSchemaString.value = JSON.stringify(funcRequest.value.jsonSchema, null, 2);
  exampleOutputsString.value = funcRequest.value.exampleOutputs?.map((x)=> {
    if (typeof x === 'string') {
      return x;
    }
    return JSON.stringify(x, null, 2);
  }).join(',\n\n') || '';
});
</script>
<style>
.snippet-content pre {
  min-height: 100px;
}
</style>
