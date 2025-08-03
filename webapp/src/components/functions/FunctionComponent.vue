<template>
  <q-expansion-item
    :id="project._id"
    group="functionProject"
    expand-separator
    popup
    class="full-width"
    @click="changeProject(project)"
    :header-class="`q-pa-lg text-bold ${Object.keys(project.functions).length > 0? '': 'text-negative'}`"
    :caption="Object.keys(project.functions).length > 0? `${$t('defined_functions', {'number': Object.keys(project.functions).length})}` : $t('no_functions')"
    :icon="Object.keys(project.functions).length > 0?'terminal':'edit'"
    :label="project.name"
  >
    <q-card>
      <q-separator/>
      <template v-if="project.functions && Object.keys(project.functions).length > 0">
        <q-card-section class="q-pa-none">
          <FunctionResultComponent
            :project-id="project._id"
            :project-model="functionModels.find(model => model.value === project.model)"
            @run="runProject"
          />
        </q-card-section>
        <q-separator/>
      </template>
      <q-card-section :horizontal="$q.screen.gt.sm">

        <!-- function list -->
        <template v-if="project.functions">
          <q-card-section class="q-pa-none" :class="$q.screen.gt.sm ? 'col-3' : 'col'">
            <FunctionListComponent
              :project="project"
              :active-function="currentFunc"
              v-model:selections="selectedFunctions"
              @remove="deleteFunction"
              @rerun="reRunFunction"
              @add="addFunction"
              @open="openFunction"
            />
          </q-card-section>

          <q-separator :vertical="$q.screen.gt.sm"/>
        </template>

        <!-- function details -->
        <q-card-section class="col q-pa-none">
          <FunctionDetailComponent
            v-if="currentFunc?.name && project?.functions?.[currentFunc.name || 'null']"
            :function-object="currentFunc"
            :project-id="project._id"
            :key="currentFunc.name"
            @update="updateFunction"
            @copy="copyFunction"
            @rerun="reRunFunction"
          />
          <!-- empty screen -->
          <div class="row justify-center items-center full-height q-gutter-x-lg q-pa-xl" v-else>
            <q-btn flat icon="add" @click="addFunction(project._id)" :label="$t('new_function')"
                   padding="xl" class="col-auto"/>
            <div v-if="Object.keys(project.functions).length>0" class="col-auto">
              {{ $t('select_function_see_details') }}
            </div>
            <div v-else class="col-auto">
              <p>{{ $t('what_happens_next') }}</p>
              <q-list dense>
                <q-item v-for="(next, idx) in ['generate_schema', 'test_query', 'show_traces']" :key="idx">
                  <q-item-section avatar>
                    <q-avatar color="primary" text-color="white" size="xs">{{ idx }}</q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-caption">
                      {{ $t(next) }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </div>
          </div>
          <q-inner-loading
            :label="$t('wait_process_request')"
            v-if="currentFunc?.name"
            :showing="updatingFunctions[currentFunc.name]"
            class="non-selectable lock-blur">
          </q-inner-loading>
        </q-card-section>
      </q-card-section>

      <q-separator/>

      <!-- actions(edit, delete) on project -->
      <q-card-actions align="right">

        <q-btn
          icon="delete_forever" round flat
          color="negative"
          :loading="deletingFunctions[project._id]"
          @click="deleteProject(project._id)"
        >
          <q-tooltip>{{ $t('delete_project') }}</q-tooltip>
        </q-btn>
        <q-space/>

        <q-btn
          icon="edit" round flat
          @click="openProjectSettings(project)"
        >
          <q-tooltip>{{ $t('project_settings') }}</q-tooltip>
        </q-btn>
        <q-btn flat icon="download" :loading="exporting" @click="downloadProject(project.name)"
               :label="$t('download_as_local_project')">
          <q-tooltip>{{ $t('export_as_python_project_description') }}</q-tooltip>
        </q-btn>


      </q-card-actions>
    </q-card>
    <q-inner-loading
      :label="$t('wait_process_request')"
      :showing="deletingFunctions[project._id]"
      class="non-selectable lock-blur">
    </q-inner-loading>
  </q-expansion-item>
</template>

<script lang="ts" setup>

import {FunctionObject, FunctionProject, ChatGPTMessage, CHAT_GPT_ROLE} from 'src/types/function';
import {getAnalytics, logEvent} from 'firebase/analytics';
import NewProjectDialog from 'components/functions/NewProjectDialog.vue';
import NewFunctionDialog from 'components/functions/NewFunctionDialog.vue';
import {saveUserSettings, userSettings} from 'stores/user-store';
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {computed, onMounted, ref} from 'vue';
import {functionModels, useFunctionStore} from 'stores/functions';
import {storeToRefs} from 'pinia';
import FunctionResultComponent from 'components/functions/FunctionResultComponent.vue';
import FunctionListComponent from 'components/functions/FunctionListComponent.vue';
import FunctionDetailComponent from 'components/functions/FunctionDetailComponent.vue';
import {last} from 'lodash';

const functionStore = useFunctionStore();
const {updatingFunctions, deletingFunctions, running, exporting, addingFunctions} = storeToRefs(functionStore);
const $q = useQuasar();
const analytics = getAnalytics();
const {t} = useI18n();
const currentFunc = ref<FunctionObject>();
const selectedFunctions = ref<FunctionObject[]>([]);
const projects = computed(() => userSettings.value.projects);

defineProps({
  project: Object
});

const openProjectSettings = (project: FunctionProject) => {
  logEvent(analytics, 'PP_function_open_project_settings');
  $q.dialog({
    component: NewProjectDialog,
    componentProps: {
      project: project,
    },
  });
};


const resetSelectedFunctions = (project: FunctionProject) => {
  selectedFunctions.value = Object.values(project?.functions);
};

const addFunction = (projectId: string) => {
  logEvent(analytics, 'PP_function_add_function');
  const project = projects.value.find(p => p._id === projectId);
  $q.dialog({
    component: NewFunctionDialog,
    componentProps: {
      project: project
    },
  }).onOk(async (functionPayload) => {
    let result;
    addingFunctions.value++;
    try {
      if (projectId === 'example') {
        result = await functionStore.saveExampleProject(project, functionPayload);
      } else {
        result = await functionStore.addOrUpdateFunction(projectId, functionPayload);
      }
    } finally {
      addingFunctions.value--;
    }
    selectedFunctions.value.push(result.project.functions[result.functionName]);
  });
};

const changeProject = (project: FunctionProject) => {
  currentFunc.value = undefined;
  resetSelectedFunctions(project);
  logEvent(analytics, 'PP_function_switch_project');
};

const deleteProject = (id: string) => {
  logEvent(analytics, 'PP_function_delete_project', {
    stage: 'start',
  });
  $q.dialog({
    title: t('confirm'),
    message: t('delete_project_confirm'),
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    if (id === 'example') {
      userSettings.value.projects = userSettings.value.projects.filter(i => i._id !== id);
    } else {
      await functionStore.deleteProject(id);
    }
    currentFunc.value = undefined;
    selectedFunctions.value = [];
    logEvent(analytics, 'PP_function_delete_project', {
      stage: 'success',
    });
    saveUserSettings($q);
  });
};


const runProject = async (
  projectId: string,
  messages: ChatGPTMessage[],
  debugMode?: boolean,
  query?: string,
  callback?: any
) => {
  let id = projectId;
  const selectedFunctionNames = selectedFunctions.value.map(item => item.name);
  if (!selectedFunctionNames.length) {
    $q.notify({
      message: t('no_function_selected'),
      type: 'negative',
    });
    return;
  }
  logEvent(analytics, 'PP_function_run_project', {
    stage: 'start',
  });

  try {
    if (projectId === 'example') {
      $q.notify({
        message: t('creating_example_project'),
        textColor: 'white',
      });
      running.value = true;
      const project = await functionStore.saveExampleProject();
      id = project._id;
      functionStore.results[id] = {
        ...(functionStore.results[id] || {}),
        debugMode: debugMode,
      };
      $q.notify({
        message: t('example_project_created'),
        type: 'positive',
      });
    }

    const q = [...(messages || [])];
    if (query) {
      q.push({role: 'user', content: query})
    }
    let result = await functionStore.runFunctions(
      id,
      q,
      selectedFunctionNames,
    );

    if (!debugMode && last(result)?.role === CHAT_GPT_ROLE.FUNCTION) {
      await runProject(id, result, debugMode, '');
    }
    logEvent(analytics, 'PP_function_run_project', {
      stage: 'success',
    });
    saveUserSettings($q);
  } catch (e) {
    if (callback) {
      callback();
    }
  }
}

const openFunction = (func: FunctionObject) => {
  currentFunc.value = func;
};

const updateFunction = async (projectId: string, func: FunctionObject, type: any) => {
  updatingFunctions.value[func.name] = true;
  try {
    const project = projects.value.find(item => item._id === projectId);
    const oldFunctionNames = Object.keys(project?.functions || {});
    logEvent(analytics, 'PP_function_update_function', {
      target: type,
    });
    let result;
    if (projectId === 'example') {
      project!.functions[func.name] = func;
      result = await functionStore.saveExampleProject(project!);
    } else {
      result = await functionStore.updateFunction(projectId, func);
    }
    const functionNames = Object.keys(result.functions);
    const newFunctionName = functionNames.find((f) => !oldFunctionNames.includes(f));
    // the function is renamed
    if (newFunctionName) {
      currentFunc.value = result.functions[newFunctionName];
      selectedFunctions.value.push(result.functions[newFunctionName]);
    }
  } finally {
    updatingFunctions.value[func.name] = false;
  }
};

const deleteFunction = async (projectId: string, funcs: FunctionObject[]) => {
  if (selectedFunctions.value.length === 0) {
    $q.notify({
      message: t('no_function_selected'),
      type: 'negative',
    });
    return;
  }
  const deletedFunctionNames = funcs.map(item => item.name);
  logEvent(analytics, 'PP_function_delete_function', {
    stage: 'start',
  });
  $q.dialog({
    title: t('confirm'),
    message: t('delete_function_confirm'),
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    if (projectId === 'example') {
      delete userSettings.value.projects.find(i => i._id == projectId)!.functions[funcs[0].name];
    } else {
      await functionStore.deleteFunction(projectId, deletedFunctionNames);
    }
    if (deletedFunctionNames.includes(currentFunc.value?.name || '')) {
      currentFunc.value = undefined;
    }
    selectedFunctions.value = selectedFunctions.value.filter(item => !deletedFunctionNames.includes(item.name));

    logEvent(analytics, 'PP_function_delete_function', {
      stage: 'success',
    });
  });
};

const reRunFunction = async (projectId: string, func: FunctionObject) => {
  let id = projectId;
  logEvent(analytics, 'PP_function_rerun_function');
  addingFunctions.value++;
  try {
    if (projectId === 'example') {
      const result = await functionStore.saveExampleProject();
      id = result._id;
    }
    const result = await functionStore.addOrUpdateFunction(id, func);
    currentFunc.value = result.project.functions[result.functionName];
    const index = selectedFunctions.value.findIndex(item => item.name === func.name);
    if (index >= 0) {
      selectedFunctions.value.splice(index, 1, result.project.functions[result.functionName])
    }
  } finally {
    addingFunctions.value--;
  }
}

const copyFunction = (code: string, type: string) => {
  logEvent(analytics, 'PP_function_copy_function', {
    value: code,
    type: type,
  });
}

const downloadProject = (projectName: string) => {
  if (!selectedFunctions.value.length) {
    $q.notify({
      message: t('no_function_selected'),
      type: 'negative',
    });
    return;
  }
  logEvent(analytics, 'PP_function_download_function', {
    project: projectName,
    functions: selectedFunctions.value.map(item => item.name).join(','),
  });
  functionStore.exportFunctions(projectName, selectedFunctions.value);
}

onMounted(async () => {
  resetSelectedFunctions(projects.value[0]);
  currentFunc.value = Object.values(projects.value[0]?.functions || {})[0];
});
</script>
