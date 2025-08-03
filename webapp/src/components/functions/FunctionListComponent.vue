<template>
  <q-card flat class="full-height">
    <q-table
      flat bordered
      :rows="Object.values(project.functions)"
      :columns="columns"
      row-key="name"
      selection="multiple"
      :filter="filterQuery"
      v-model:pagination="pagination"
      v-model:selected="selectedFunctions"
      :rows-per-page-options="rowsPerPageOptions"
      :loading="functionStore.addingFunctions > 0 || !isEmpty(pickBy(functionStore.deletingFunctions, item => item))"
      @row-click="(evt, row, index) => emit('open', row)"
    >
      <template v-slot:top>
        <q-btn-group flat>
          <q-btn flat
                 dense
                 icon="add"
                 @click="emit('add', project._id)"
                 :label="$t('new_function')"
          >
            <q-tooltip>{{ $t('new_function') }}</q-tooltip>
          </q-btn>
          <q-btn
            v-if="selectedFunctions.length"
            icon="delete_forever"
            color="negative"
            dense
            flat
            :loading="deletingFunctions['functions']"
            @click="emit('remove', project._id, selectedFunctions)"
          >
          <q-tooltip>{{ $t('delete_function') }}</q-tooltip>
          </q-btn>
        </q-btn-group>
        <q-space/>

        <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')" v-if="Object.keys(project.functions).length>3">
          <template v-slot:append>
            <q-icon name="search"/>
          </template>
        </q-input>

      </template>

    </q-table>

  </q-card>
</template>

<script setup lang="ts">
import {ref, computed} from 'vue';
import {storeToRefs} from 'pinia';
import {FunctionObject, FunctionProject} from 'src/types/function';
import {useFunctionStore} from 'src/stores/functions';
import {useI18n} from 'vue-i18n';
import {useQuasar} from 'quasar';
import { isEmpty, pickBy } from 'lodash';

const functionStore = useFunctionStore();
const {deletingFunctions} = storeToRefs(functionStore);
const props = defineProps<{
  activeFunction: FunctionObject,
  selections: FunctionObject[],
  project: FunctionProject,
}>();

const emit = defineEmits<{
  (e: 'add', projectId: string): void
  (e: 'open', func: FunctionObject): void
  (e: 'remove', projectId: string, selectedFunctions: FunctionObject[]): void
  (e: 'rerun', projectId: string, func: FunctionObject): void
  (e: 'update:selections', selectedFunctions: FunctionObject[]): void
}>();

const {t} = useI18n({useScope: 'global'});
const $q = useQuasar();
const selectedFunctions = computed({
  get: () => props.selections,
  set: (value) => emit('update:selections', value),
});

const columns = [
  {
    name: 'name',
    required: true,
    label: t('function_name'),
    align: 'left',
    field: row => row.name,
    format: val => `${val}`,
    sortable: true,
    classes: row => props.activeFunction?.name === row.name ? 'text-primary' : '',
  },
  {
    name: 'language',
    required: true,
    label: t('function_language'),
    align: 'left',
    field: row => row.language,
    format: val => `${val}`,
    sortable: true,
    classes: row => props.activeFunction?.name === row.name ? 'text-primary' : '',
  }
];

const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: 6,
});
const pagesNumber = computed(() => {
  return Math.ceil(Object.values(props.project.functions).length / pagination.value.rowsPerPage);
})

const rowsPerPageOptions = computed(() => {
  return $q.screen.gt.xs
    ? $q.screen.gt.sm ? [3, 6, 9] : [3, 6]
    : [3]
});;

</script>
