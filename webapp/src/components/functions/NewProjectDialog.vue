<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon :name="project?._id ? 'edit' : 'note_add'" class="q-mr-sm"/>
          {{ project?._id ? $t("edit_project") : $t("new_project") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        <p>{{ $t('new_project_description') }}</p>
        <q-input
          v-model="projectModel.name"
          :label="$t('function_project_name')"
          :maxlength="30"
          autofocus
          :loading="functionStore.addingProject"
          type="text"
          clearable
          lazy-rules
          :rules="[ val => val && val.length > 0]"
        >
          <template v-slot:prepend>
            <q-btn-dropdown flat
                            :color="projectModel.model ? '': 'negative'"
                            :label="$t(functionModels.find(model => model.value === projectModel.model)?.name || 'select_model_v3')"
                            :icon="functionModels.find(model => model.value === projectModel.model)?.icon || 'view_in_ar'"
            >
              <q-list>
                <q-item clickable v-close-popup
                        v-for="(item, index) in functionModels.filter(model => model.modality === 'text')"
                        :key="item.name" @click="projectModel.model = item.value">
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
          </template>
        </q-input>
      </q-card-section>
      <q-separator/>
      <!-- save project -->
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat :label="project?._id ? $t('save') : $t('add')" color="primary" @click="addProject"
               :loading="functionStore.addingProject || !!(project?._id && functionStore.updatingFunctions[project._id])"
               :disable="notValid"/>
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {computed, defineProps, ref} from 'vue';
import {useDialogPluginComponent} from 'quasar';
import {FunctionProject} from 'src/types/function';
import {useFunctionStore, functionModels} from 'src/stores/functions';

const functionStore = useFunctionStore();
const props = defineProps<{
  project?: FunctionProject,
}>();

const {dialogRef, onDialogOK} = useDialogPluginComponent();

const projectModel = ref<FunctionProject>({
  uid: props.project?.uid || '',
  name: props.project?.name || '',
  _id: props.project?._id || '',
  description: props.project?.description || '',
  functions: props.project?.functions || {},
  model: props.project?.model || '',
});

const notValid = computed(() => {
  return projectModel.value.name.trim() === '' || projectModel.value.model === '';
});

const addProject = async () => {
  let result = {};
  if (props.project?._id) {
    if (props.project?._id === 'example') {
      result = await functionStore.saveExampleProject(projectModel.value)
    } else {
      result = await functionStore.updateProject(projectModel.value);
    }
  } else {
    result = await functionStore.addProject(projectModel.value);
  }
  onDialogOK(result);
};
</script>
