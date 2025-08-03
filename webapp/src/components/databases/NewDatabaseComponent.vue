<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon :name="database?._id ? 'edit' : 'note_add'" class="q-mr-sm"/>
          {{ database?._id ? $t("edit_database_service") : $t("create_new_database_service") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        <q-input
          v-model="databaseModel.name"
          :label="$t('create_database_name')"
          :maxlength="30"
          autofocus
          :loading="isLoading"
          type="text"
          clearable
          lazy-rules
          :rules="[ val => val && val.length > 0]"
        >
          <template v-slot:prepend>
            <q-btn-dropdown
              flat
              :color="databaseModel.model ? '': 'negative'"
              :label="$t(supportedModels.find(model => model.name === databaseModel.model)?.name || 'select_model_v3')"
              :icon="supportedModels.find(model => model.name === databaseModel.model)?.icon || 'view_in_ar'"
            >
              <q-list>
                <q-item
                  clickable v-close-popup
                  v-for="(item, index) in supportedModels.filter(model => model.modality === 'text')"
                  :key="item.name"
                  @click="databaseModel.model = item.name"
                >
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
      <!-- save database -->
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn
          flat
          :label="database?._id ? $t('save') : $t('add')"
          color="primary"
          @click="addDatabase"
          :disable="notValid"
          :loading="isLoading"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>


import {computed, defineProps, ref} from 'vue';
import {useDialogPluginComponent} from 'quasar';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {DatabaseResponse, DatabaseRequest} from 'src/types/database';
import {useDatabaseStore} from 'src/stores/database';
import { supportedModels } from 'stores/prompts';

const analytics = getAnalytics();
const databaseStore = useDatabaseStore();
const props = defineProps<{
  database?: DatabaseResponse,
}>();

const {dialogRef, onDialogOK} = useDialogPluginComponent();

const databaseModel = ref<DatabaseRequest>({
  _id: props.database?._id || '',
  name: props.database?.name || '',
  model: props.database?.model || '',
});


const notValid = computed(() => {
  return !databaseModel.value.name ||
  databaseModel.value.name.trim() === '' ||
  databaseModel.value.model === '';
});

const isLoading = ref(false);
const addDatabase = async () => {
  let result = {};
  try {
    isLoading.value = true;
    if (props.database?._id) {
      // check if the value is changed
      if (props.database.name === databaseModel.value.name &&
        props.database.model === databaseModel.value.model) {
        onDialogOK(result);
        return;
      }
      // update the database name and model
      await databaseStore.updateDatabase(databaseModel.value);
      logEvent(analytics, 'PP_database_update_database_info');
    } else {
      await databaseStore.createDatabase(databaseModel.value);
      logEvent(analytics, 'PP_database_create_database_info');
    }
  } catch(e) {
    console.log(e);
  } finally {
    isLoading.value = false;
  }
  onDialogOK(result);
};
</script>
