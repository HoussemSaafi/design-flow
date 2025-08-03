<template>
  <div class="full-height">
    <q-bar class="bg-transparent" v-if="showBar">
      <q-btn-group flat dense>
        <q-btn v-if="showSave" flat dense icon="save" :loading="loading"
               @click="emit('save', model)">
          <q-tooltip>{{ $t('save_shortcut') }}</q-tooltip>
        </q-btn>
        <q-btn v-if="showReRun" flat dense icon="refresh" @click="emit('rerun', model)">
          <q-tooltip>{{ $t('regenerate_function_json_schema') }}</q-tooltip>
        </q-btn>
        <q-btn v-if="showCopy" flat dense icon="content_copy" @click="emit('copy', model)">
          <q-tooltip>{{ $t('copy_to_clipboard') }}</q-tooltip>
        </q-btn>
        <q-btn v-if="showPreview" flat dense :icon="previewMode ? 'code' : 'preview'" @click="previewMode = !previewMode"></q-btn>
      </q-btn-group>
      <q-badge v-if="autoGenSource" color="black" style="font-size: .5rem" outline>
        <q-icon name="autorenew" size="1em" class="q-mr-xs" color="primary"/>
        {{ $t('this_content_is_auto_generated', {source: autoGenSource}) }}
      </q-badge>
    </q-bar>
    <codemirror
      v-if="!previewMode"
      v-model="model"
      :autofocus="true"
      :indent-with-tab="true"
      :tab-size="2"
      :extensions="extensions"
      :disabled="!editable"
      @keyup.ctrl.stop="onKeyup"
    />
    <template v-else>
      <slot name="preview"></slot>
    </template>
  </div>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Codemirror} from 'vue-codemirror';
import {useQuasar} from 'quasar';
import {oneDark} from '@codemirror/theme-one-dark';
import {linter, lintGutter} from '@codemirror/lint';
import {json, jsonParseLinter} from '@codemirror/lang-json';
import {javascript} from '@codemirror/lang-javascript';
import {python} from '@codemirror/lang-python';
import {rust} from '@codemirror/lang-rust';
import {java} from '@codemirror/lang-java';
import {StreamLanguage} from '@codemirror/language';
import {c} from '@codemirror/legacy-modes/mode/clike';
import {go} from '@codemirror/legacy-modes/mode/go';
import {FunctionLanguage} from 'src/types/function';

const props = withDefaults(defineProps<{
  code: string,
  showCopy?: boolean,
  showSave?: boolean,
  showBar?: boolean,
  showPreview?: boolean,
  showReRun?: boolean,
  editable?: boolean,
  loading?: boolean,
  radius?: number,
  isLinting?: boolean,
  language?: string,
  autoGenSource?: string
}>(), {
  showCopy: true,
  showSave: true,
  showBar: true,
  showPreview: false,
  showReRun: false,
  editable: true,
  loading: false,
  radius: 0,
  isLinting: false,
  language: 'json'
});
const emit = defineEmits<{
  (e: 'save', model: string): void
  (e: 'copy', model: string): void
  (e: 'update:code', model: string): void
  (e: 'rerun'): void
}>();


const $q = useQuasar();
const previewMode = ref<boolean>(false);

const model = computed({
  get () {
    return props.code
  },
  set (value) {
    emit('update:code', value);
  }
});

const extensions = computed(() => {
  const exts: any[] = [];
  if ($q.dark.isActive) {
    exts.push(oneDark);
  }
  if (props.isLinting) {
    exts.push(linter(jsonParseLinter()));
    exts.push(lintGutter());
  }
  switch (props.language.toLowerCase()) {
    case FunctionLanguage.C:
      exts.push(StreamLanguage.define(c));
      break;
    case FunctionLanguage.Go:
      exts.push(StreamLanguage.define(go));
      break;
    case FunctionLanguage.Java:
      exts.push(java());
      break;
    case FunctionLanguage.JavaScript:
      exts.push(javascript());
      break;
    case FunctionLanguage.Python:
      exts.push(python());
      break;
    case FunctionLanguage.Rust:
      exts.push(rust());
      break;
    default:
      exts.push(json());
      break;
  }

  return exts;
});

const onKeyup = (event: KeyboardEvent) => {
  if (event.code === 'KeyS' && event.ctrlKey) {
    emit('save', model.value);
  }
  if (event.code === 'KeyC' && event.ctrlKey) {
    emit('copy', model.value);
  }
}

</script>
