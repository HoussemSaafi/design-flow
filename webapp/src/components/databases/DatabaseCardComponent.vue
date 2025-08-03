<template>
  <q-expansion-item
    :id="thread._id"
    group="databaseGroup"
    expand-separator
    popup
    class="full-width"
    header-class="q-pa-lg text-bold"
    icon="source"
  >
    <template v-slot:header>
      <q-item class="q-pa-none full-width">
        <q-item-section avatar>
          <q-btn v-if="thread.available" icon="play_circle" size="lg" color="secondary" round flat
                 @click.stop="changeDatabaseAvailability" :disable="readOnly" :loading="isThreadBusy">
            <q-tooltip>{{ $t('click_to_stop') }}</q-tooltip>
          </q-btn>
          <q-btn v-else icon="stop_circle" size="lg" color="grey" round flat
                 @click.stop="changeDatabaseAvailability" :disable="readOnly"  :loading="isThreadBusy">
            <q-tooltip>{{ $t('click_to_start') }}</q-tooltip>
          </q-btn>
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-bold q-my-md" lines="2">
            {{ thread.name }}
            <q-tooltip max-width="300px">{{ thread.name }}</q-tooltip>
          </q-item-label>
          <q-item-label caption lines="2">
            <q-chip v-if="!isThreadBusy"
                    size="sm"
                    :label="thread.rows && thread.rows.length > 0? `${$t('defined_key_value_pairs', {'numberKeyValue': thread.rows.length})}` : $t('no_key_value_pairs')">
            </q-chip>
            <q-chip
              class="cursor-pointer"
              icon="public"
              size="sm"
              :label="$t('public_access')"
              color="negative"
              text-color="white"
              v-if="openToPublic && thread.available"
            >
              <q-tooltip max-width="200px">{{
                  $t('public_access_hint')
                }}
              </q-tooltip>
            </q-chip>
            <q-chip
              class="cursor-pointer"
              icon="lock"
              color="secondary"
              :label="$t('secret_access')"
              size="sm"
              v-else-if="thread.available"
            >
              <q-tooltip max-width="200px">{{
                  $t('secret_access_hint')
                }}
              </q-tooltip>
            </q-chip>
            <q-chip size="sm" icon="data_usage" :color="$q.dark.isActive? 'info' : ''">
              {{ $t('request_count') }} {{ thread.timesRan }}/{{
                thread.timesRan + thread.quota
              }}
              <q-tooltip>{{ $t('request_tooltip') }}</q-tooltip>
            </q-chip>
          </q-item-label>
        </q-item-section>
      </q-item>
    </template>
    <q-separator/>

    <q-card
      class="decision-card"
    >
      <q-list>
        <q-item clickable v-ripple class="text-bold q-pa-md" tag="label">
          <q-item-section>
            <q-item-label>
              {{
                thread.available
                  ? $t('database_is_running')
                  : $t('database_is_stopped')
              }}
            </q-item-label>
            <q-item-label caption>
              {{ thread.available ? $t('click_to_stop_db') : $t('click_to_start_db') }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="thread.available"
              checked-icon="play_arrow"
              @update:model-value="changeDatabaseAvailability"
              unchecked-icon="stop"
              :disable="readOnly"
            />
          </q-item-section>
        </q-item>
        <q-item>
          <!-- execute query -->
          <q-input
            debounce="300"
            v-model="query"
            :label="$t('database_execute_hint')"
            class="full-width q-mb-lg"
            :hint="$t('database_execute_hint2')"
            @keydown="handleCtrlEnter"
          >
            <template v-slot:append>
              <q-btn
                flat
                icon="send"
                label="Ctrl/Cmd + Enter"
                :loading="databaseStore.queriesLoading[thread._id]"
                :disable="databaseStore.queriesLoading[thread._id]"
                @click="queryDatabase"
              />
            </template>
          </q-input>
        </q-item>
        <q-item v-if="previewResult && previewResult.length > 0">
          <!-- showing the output -->

          <q-item-section
            :class="`cursor-pointer q-pa-lg ${$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'}`"
            style="white-space: pre-line; word-wrap: break-word;"
            @click="copyResultToClipboard(previewResult)"
          >
            <TypingText
              class="full-width"
              :style="{
                color: `${$q.dark.isActive ? 'white' : 'black'} !important`
              }"
              v-if="Array.isArray(previewResult)"
              :text="previewResult"
            />
            <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
          </q-item-section>
          <q-item-section side>
            <q-btn
              round
              dense
              flat
              icon="close"
              @click="resetResult"
              v-show="!databaseStore.queriesLoading[thread._id]"
            />
          </q-item-section>
        </q-item>
      </q-list>

      <q-separator/>
      <q-card-section class="q-pa-none" :horizontal="$q.screen.gt.sm">
        <q-table
          class="key-value-table col"
          :columns="columns"
          flat
          selection="multiple"
          v-model:selected="selected"
          :no-data-label="$t('no_data')"
          :rows="thread.rows"
          v-model:pagination="pagination"
          :loading="databaseStore.updatingDatasets[thread._id]"
          row-key="key"
        >
          <template v-slot:top>
            <q-btn-group flat square>
              <q-btn-dropdown flat square :label="$t('add_data')" icon="add">
                <q-list>
                  <q-item clickable v-close-popup @click="manualAddDataset">
                    <q-item-section>
                      <q-item-label>{{ $t('manual_input') }}</q-item-label>
                    </q-item-section>
                  </q-item>
                  <q-item clickable v-close-popup @click="uploadCSV">
                    <q-item-section>
                      <q-item-label>{{ $t('upload_csv') }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-btn-dropdown>
              <q-btn
                square
                icon="delete_forever"
                color="negative"
                :label="$t('delete_selected_data')"
                flat
                :disable="databaseStore.updatingDatasets[thread._id]"
                @click="deleteDatasets"
                v-show="selected!.length > 0"
              />
              <q-btn square icon="download" flat @click="downloadDatasets" :label="$t('export_to_csv')"/>
            </q-btn-group>

          </template>
          <template v-slot:body="props">
            <q-tr :props="props">
              <q-td key="selection">
                <q-checkbox v-model="props.selected"></q-checkbox>
              </q-td>
              <q-td key="key" :props="props" class="fixed-cell">
                {{ props.row.key }}
                <q-popup-edit
                  :ref="(el) => { props.row.key === NEW_DATA_KEY && attachKeyRef(el as QPopupEdit) }"
                  :model-value="props.row.key"
                  v-slot="scope"
                  buttons
                  @save="(nVal, oVal) => { updateDatasetKey(nVal, oVal, props.row) }
                  "
                  @hide="clearNewRow(props.row.key)"
                  :validate="validateKey"
                >
                  <q-input
                    v-model="scope.value"
                    dense
                    autofocus
                    counter
                    @keyup.enter="scope.set"
                    :error="errorKey"
                    :error-message="errorMessageKey"
                  />
                </q-popup-edit>
              </q-td>
              <q-td key="value" :props="props" class="fixed-cell">
                {{ props.row.value }}
                <q-popup-edit
                  :ref="(el) => { props.row.value === NEW_DATA_VALUE && attachValueRef(el as QPopupEdit) }"
                  :model-value="props.row.value"
                  v-slot="scope"
                  buttons
                  @save="(nVal, oVal) => { updateDatasetValue(nVal, oVal, props.row)}"
                  @hide="clearNewRow(props.row.value)"
                  :validate="validateValue"
                >
                  <q-input
                    v-model="scope.value"
                    dense
                    autofocus
                    counter
                    @keyup.enter="scope.set"
                    :error="errorValue"
                    :error-message="errorMessageValue"
                  />
                </q-popup-edit>
              </q-td>
            </q-tr>
          </template>
        </q-table>
        <template v-if="thread.available">
          <q-separator :vertical="$q.screen.gt.sm"/>

          <q-card-section class="col col-md-5 col-lg-4 q-pa-none">
            <!-- service run/stop -->
            <!-- access controls -->
            <q-list>
              <q-item tag="label" v-ripple class="q-pa-md">
                <q-item-section>
                  <q-item-label>{{
                      $t('database_access')
                    }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ $t('database_access_hint') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-toggle
                    v-model="openToPublic"
                    checked-icon="public"
                    unchecked-icon="lock"
                    :disable="readOnly"
                  />
                </q-item-section>
              </q-item>
              <!-- model selection -->
              <q-item class="q-pa-md">
                <q-item-section>
                  <q-item-label>{{ $t('database_model') }}</q-item-label>
                  <q-item-label caption>
                    {{ $t('database_model_hint') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-btn-dropdown
                    flat
                    :color="thread.model ? '': 'negative'"
                    :label="$t(supportedModels.find(model => model.name === thread.model)?.name || 'select_model_v3')"
                    :icon="supportedModels.find(model => model.name === thread.model)?.icon || 'view_in_ar'"
                  >
                    <q-list>
                      <q-item
                        clickable
                        v-close-popup
                        v-for="(item, index) in supportedModels.filter(model => model.modality === 'text')"
                        :key="item.name"
                        @click="changeDatabaseModel(item)"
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
                </q-item-section>
              </q-item>
              <!-- temperature (randomness) selection -->
              <q-item class="q-pa-md">
                <q-item-section>
                  <q-item-label>{{ $t('database_randomness') }}</q-item-label>
                  <q-item-label caption>
                    {{ $t('database_randomness_hint') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-btn-dropdown
                    flat
                    :label="$t(thread.randomness)"
                  >
                    <q-list>
                      <q-item
                        clickable
                        v-close-popup
                        v-for="([k, v]) in Object.entries(RANDOMNESS)"
                        :key="k"
                        @click="changeDatabaseRandomness(v)"
                      >
                        <q-item-section>
                          <q-item-label>
                            {{ $t(v) }}
                          </q-item-label>
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-btn-dropdown>
                </q-item-section>
              </q-item>
              <!-- request quota -->
              <q-item clickable v-ripple @click="buyMoreQuota" class="q-pa-md">
                <q-item-section>
                  <q-item-label>{{ $t('service_quota_v2') }}</q-item-label>
                  <q-item-label caption>
                    {{ $t('database_quota_tooltip') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-icon name="data_saver_on"/>
                </q-item-section>
                <q-item-section side class="q-mr-md">
                  {{ thread.quota }}
                </q-item-section>
                <q-tooltip>{{ $t('exchange_more') }}</q-tooltip>
              </q-item>
              <!-- request usage -->
              <q-item class="q-pa-md">
                <q-item-section>
                  <q-item-label>{{ $t('handled_request') }}</q-item-label>
                  <q-item-label caption>
                    {{ $t('database_handled_request_hint') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side class="q-mx-md">
                  {{ thread.timesRan }}
                </q-item-section>
              </q-item>

              <q-btn
                icon="api"
                :label="$t('check_api_usage_v3')"
                flat
                @click="showApiAccess(thread)"
                no-caps
                color="primary"
                class="full-width"
                square
                padding="lg"
              >
                <q-tooltip>{{ $t('check_api_usage_hint') }}</q-tooltip>
              </q-btn>
              <q-btn
                icon="history"
                :label="$t('view_request_history')"
                flat
                @click="showHistory"
                class="full-width"
                no-caps
                square
                padding="lg"
              />
              <q-btn
                flat
                icon="edit"
                :label="$t('database_settings')"
                @click="editDatabase"
                class="full-width"
                no-caps
                square
                padding="lg"
              />
              <q-btn
                flat
                icon="delete_forever"
                :label="$t('delete_database')"
                color="negative"
                @click="deleteDatabase"
                class="full-width"
                square
                padding="lg"
              />
            </q-list>
          </q-card-section>
        </template>
      </q-card-section>
      <!-- show db deletion button when database is not available  -->
      <q-btn
        v-if="!thread.available"
        flat
        icon="delete_forever"
        :label="$t('delete_database')"
        color="negative"
        @click="deleteDatabase"
        class="full-width"
        square
        padding="lg"
      />
      <q-inner-loading
        :showing="
          (thread._id && databaseStore.updatingDatabases[thread._id])
        "
        :label="$t('updating_database_config')"
        class="lock-blur"
      />
    </q-card>

  </q-expansion-item>

</template>
<script lang="ts" setup>
import {computed, nextTick, PropType, ref, toRefs} from 'vue';
import {copyToClipboard, useQuasar, exportFile} from 'quasar';
import type { QPopupEdit } from 'quasar';
import {useDatabaseStore} from 'src/stores/database';
import {useI18n} from 'vue-i18n';
import {supportedModels} from 'stores/prompts';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {
  DatabaseResponse,
  DatabaseRow,
  DatabaseQueryReq,
  RANDOMNESS,
} from 'src/types/database';
import BuyDatabaseQuotaDialog from 'components/databases/BuyDatabaseQuotaDialog.vue';
import BulkCSVDatabaseDialogComponent from 'components/databases/BulkCSVDatabaseDialogComponent.vue';
import ApiDialog from './ApiDialog.vue';
import DatabaseRequestHistoryDialog from './DatabaseRequestHistoryDialog.vue';
import TypingText from 'components/chat/TypingText.vue';

const analytics = getAnalytics();
const $q = useQuasar();
const {t} = useI18n({useScope: 'global'});
const databaseStore = useDatabaseStore();

const props = defineProps({
  thread: {
    type: Object as PropType<DatabaseResponse>,
    required: true,
    mutable: true,
  },
  withToolbar: {
    type: Boolean,
    default: true,
  },
  readOnly: {
    type: Boolean,
    default: false,
  },
});
const {thread} = toRefs(props);
const emit = defineEmits<{
  (e: 'update:thread', thread: any, event: string, done?: any): void;
  (e: 'update:row', thread: any, event: string, done?: any): void;
  (e: 'delete:row', thread: any, event: string, done?: any): void;
  (e: 'delete:database', thread: any, done?: any): void;
  (e: 'edit:database', thread: any, done?: any): void;
}>();

// table configuration
const columns = [
  {name: 'key', label: t('DB_Key'), field: 'key', align: 'left', sortable: true},
  {name: 'value', label: t('DB_Value'), field: 'value', align: 'left', sortable: true},
]
const selected = ref<DatabaseResponse['rows']>([]);
const query = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: 10,
})

async function editDatabase() {
  emit('edit:database', thread.value);
}

async function deleteDatabase() {
  emit('delete:database', thread.value);
}

async function changeDatabaseAvailability() {
  const currentAvailability = thread.value.available;
  emit('update:thread', {
    _id: thread.value._id,
    available: !currentAvailability,
  }, 'PP_database_change_availability', !currentAvailability && showApiAccess);
}

const openToPublic = computed({
  get: () => thread.value.openToPublic,
  set: (val) => {
    emit(
      'update:thread',
      {_id: thread.value._id, openToPublic: val},
      'PP_database_update_public_accessible'
    );
  },
});

function buyMoreQuota() {
  logEvent(analytics, 'PP_database_open_request_quota_dialog');
  $q.dialog({
    component: BuyDatabaseQuotaDialog,
    componentProps: {
      database: thread.value,
    },
  });
}

async function changeDatabaseModel(model: typeof supportedModels[number]) {
  console.log('changeDatabaseModel', model);
  emit('update:thread', {
    _id: thread.value._id,
    model: model.name,
  }, 'PP_database_change_model');
}

async function changeDatabaseRandomness(randomness: typeof RANDOMNESS[keyof typeof RANDOMNESS]) {
  if (randomness === thread.value.randomness) return;
  emit('update:thread', {
    _id: thread.value._id,
    randomness,
  }, 'PP_database_change_randomness');
}

async function updateDatasetKey(newKey: string, oldKey: string, row: DatabaseRow) {
  // user is creating and editing a new data for the key field
  if (thread.value.isCreatingNewData) {
    // update the key value first, and then popup the value field for user to edit
    row.key = newKey;
    const valueComponentRef = newDataValueRef.value;
    valueComponentRef?.show();
    return;
  }

  // we should delete the old key value first
  await databaseStore.deleteRows({id: thread.value._id, keys: [oldKey]});
  // insert the new key-value data into db
  emit('update:row', {
    id: thread.value._id,
    rows: [{
      key: newKey,
      value: row.value
    }],
  }, 'PP_database_update_row');
}

function updateDatasetValue(newValue: string, oldValue: string, row: DatabaseRow) {
  let eventName = 'PP_database_add_row';

  if (thread.value.isCreatingNewData) {
    row.value = newValue;
    eventName = 'PP_database_update_row';
    // reset the status
    thread.value.isCreatingNewData = false;
  }

  emit('update:row', {
    id: thread.value._id,
    rows: [{
      key: row.key,
      value: newValue,
    }],
  }, eventName, (success: boolean) => {
    // insert error, then pop out the tmp new row
    if (!success) {
      // remove the new added row, we should finding the updated location (list could be updated during insert operation)
      const newRowIndex = thread.value.rows?.findIndex((item => item.key === row.key));
      newRowIndex !== undefined && thread.value.rows?.splice(newRowIndex, 1)
    }
    console.log('insert row', success);
  });
}

// empty string for new row
const NEW_DATA_KEY = '';
const NEW_DATA_VALUE = '';

const newDataKeyRef = ref<QPopupEdit | null>(null);
const newDataValueRef = ref<QPopupEdit | null>(null);
const errorKey = ref(false)
const errorMessageKey = ref('')
const errorValue = ref(false)
const errorMessageValue = ref('')

function attachKeyRef(el: QPopupEdit) {
  newDataKeyRef.value = el;
}

function attachValueRef(el: QPopupEdit) {
  newDataValueRef.value = el;
}

function manualAddDataset() {
  // Create a new row with empty strings
  const newRow: DatabaseRow = {
    key: NEW_DATA_KEY,
    value: NEW_DATA_VALUE,
  };

  if (thread.value.rows) {
    // Insert the new row into the table's data
    thread.value.rows?.unshift(newRow);

    // go to first page
    pagination.value.page = 1;

    // Use a timeout to ensure that the row is fully rendered before focusing and opening the popup edit
    nextTick(() => {
      // Access the q-popup-edit component using the ref
      const keyComponentRef = newDataKeyRef.value;

      // Activate the key popup edit for the new row
      keyComponentRef?.show();

      // setting creating status
      thread.value.isCreatingNewData = true;
    });
  }
}

function validateKey (val: string) {
  // check if empty
  if (val.trim() === '') {
    errorKey.value = true;
    errorMessageKey.value = t('key_cannot_be_empty');
    return false;
  }

  // check if key is already exist
  const isKeyExist = thread.value.rows?.find(item => item.key === val);
  if (isKeyExist) {
    errorKey.value = true;
    errorMessageKey.value = t('key_already_exist');
    return false;
  }

  // everything is correct
  errorKey.value = false;
  errorMessageKey.value = '';
  return true;
}

function validateValue (val: string) {
  // check if empty
  if (val.trim() === '') {
    errorValue.value = true;
    errorMessageValue.value = t('value_cannot_be_empty');
    return false;
  }

  // everything is correct
  errorValue.value = false;
  errorMessageValue.value = '';
  return true;
}

function clearNewRow (val: string) {
  // if nothing is set on input area, that mean user want to cancel.
  if (val === '' && thread.value.isCreatingNewData) {
    // remove the new row at the top
    thread.value.rows?.shift();
    // reset the status
    thread.value.isCreatingNewData = false;
  }
  // reset the key error messages
  errorKey.value = false;
  errorMessageKey.value = '';

  // reset the value error messages
  errorValue.value = false;
  errorMessageValue.value = '';
}

function deleteDatasets() {
  // select to do the deletion.
  let keys: string[] = [];
  let title = '';
  let message = '';

  if (selected.value!.length > 0) {
    keys = selected.value!.map(item => item.key);
    title = t('delete_selected_data');
    message = t('delete_selected_data_confirm');
  } else if (thread.value.rows && thread.value.rows.length > 0) {
    // delete all
    keys = thread.value.rows?.map(item => item.key);
    title = t('delete_all_db_data');
    message = t('delete_all_data_confirm');
  } else {
    // dataset empty
    return;
  }

  $q.dialog({
    title,
    message,
    cancel: true,
    persistent: true
  }).onOk(() => {
    selected.value = [];
    emit('delete:row', {
      id: thread.value._id,
      keys,
    }, 'PP_database_delete_datasets');
  })
}

function downloadDatasets() {
  if (!thread.value.rows || thread.value.rows.length === 0) return;

  const rows = selected.value?.length ? selected.value : thread.value.rows;
  const csvContent = rows.map(e => JSON.stringify(e.key) + ',' + JSON.stringify(e.value)).join('\n');
  exportFile(`${thread.value.name}.csv`, '\n' + csvContent, 'text/csv;charset=utf-8;');
  logEvent(analytics, 'PP_database_export_csv');
}

function uploadCSV() {
  $q.dialog({
    component: BulkCSVDatabaseDialogComponent,
    componentProps: {
      databaseID: thread.value._id
    }
  })
  logEvent(analytics, 'PP_database_show_csv_upload_dialog');
}


const queryRequest = ref<DatabaseQueryReq>();
const showResult = ref(false);

async function queryDatabase() {
  if (!query.value) return;

  resetResult();

  queryRequest.value = {
    id: thread.value._id,
    query: query.value,
    stream: true,
  };

  logEvent(analytics, 'PP_database_query', {
    stage: 'start',
  });

  try {
    await databaseStore.executeDatabase(queryRequest.value);
    showResult.value = true;
    logEvent(analytics, 'PP_database_query', {
      stage: 'success',
    });
  } catch (e) {
    console.log(e);
    logEvent(analytics, 'PP_database_query', {
      stage: 'fail',
    });
  }
}

function resetResult() {
  databaseStore.previewResults[thread.value._id] = '';
}

const previewResult = computed(() => {
  return databaseStore.previewResults[thread.value._id] || '';
})

function showApiAccess(data: DatabaseResponse) {
  logEvent(analytics, 'PP_database_open_api_access_dialog');
  $q.dialog({
    component: ApiDialog,
    componentProps: {
      id: data._id,
      openToPublic: data.openToPublic,
      path: 'db',
      isServiceRunning: data.available,
      query: query.value,
      name: data.name,
      updateDatabaseAccess: (value: boolean) => {
        thread.value.openToPublic = value;
      }
    },
  });
}

async function showHistory() {
  logEvent(analytics, 'PP_database_view_history', {
    id: thread.value._id,
  });
  $q.dialog({
    component: DatabaseRequestHistoryDialog,
    componentProps: {
      database: thread.value,
      allHistory: false,
    },
  });
}

const copyResultToClipboard = (result: string | string[]) => {
  let content = '';
  if (Array.isArray(result)) {
    content = result.join('');
  } else {
    content = result;
  }
  return copyToClipboard(content).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
  });
}

function handleCtrlEnter(event: KeyboardEvent) {
  if (!event) return;

  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    queryDatabase();
    return;
  }
}

const isThreadBusy = computed(() => {
  return thread.value._id && databaseStore.updatingDatabases[thread.value._id];
});
</script>

<style lang="scss" scoped>

.key-value-table {
  .q-table__middle thead th {
    border-bottom: 1px solid rgba(0, 0, 0, 0.12) !important;
  }

  &.q-table--dark thead th {
    border-color: rgba(255, 255, 255, 0.28) !important;
  }
}

.fixed-cell {
  height: auto;
  width: 50%;
  white-space: unset;
  word-break: break-word;
}

</style>
