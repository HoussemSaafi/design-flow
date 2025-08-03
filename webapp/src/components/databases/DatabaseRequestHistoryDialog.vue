<template>
  <q-dialog ref="dialogRef" @before-show="beforeOpen" @show="onShow" full-width>
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="history" class="q-mr-sm"/>
          {{ $t("view_request_history") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        <q-table
          class="sticky-header-table"
          flat
          ref="historyTable"
          :no-data-label="$t('no_database_history')"
          :rows="history.list"
          :columns="columns"
          row-key="databaseId"
          :filter="filterQuery"
          v-model:pagination="pagination"
          :rows-per-page-options="[10, 20, 50, 100]"
          :visible-columns="visibleColumns"
          :loading="loading"
          virtual-scroll
          @request="onRequest"
          binary-state-sort
        >
          <template v-slot:top>
            <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')" class="full-width">
              <template v-slot:append>
                <q-icon name="search"/>
              </template>
            </q-input>
          </template>
          <template v-slot:body="props">
            <q-tr :props="props">
              <q-td key="databaseId" :props="props" v-show="allHistory">
                <q-btn flat no-caps @mouseover="hoverService(props.row.databaseId)" icon="mdi-database-outline"
                       @click="openDatabase(props.row.databaseId)" :label="props.row.databaseId">
                  <q-tooltip anchor="top middle" self="bottom middle">
                    {{ databaseRef }}
                  </q-tooltip>
                </q-btn>
              </q-td>
              <q-td key="error" :props="props" style="width: 50px">
                <template v-if="props.row.error">
                  <q-scroll-area style="height: 200px; width: 300px;" @click="copyRespondToClipboard(props.row.error)"
                                  class="text-negative">
                    {{ props.row.error }}
                    <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
                  </q-scroll-area>
                </template>
                <template v-else>
                  <q-chip color="positive" outline dense icon="check" :label="$t('request_success')"/>
                </template>
              </q-td>
              <q-td key="createdAt" :props="props" style="width: 100px">
                {{ props.row.createdAt ? date.formatDate(props.row.createdAt, 'YYYY-MM-DD HH:mm:ss ZZ') : '-' }}
              </q-td>
              <q-td
                key="query"
                :props="props"
              >
                <q-scroll-area
                  style="height: 200px;"
                  v-if="props.row.query !== '{}'"
                  :class="`q-pa-md cursor-pointer ${$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'}`"
                  @click="copyRespondToClipboard(props.row.query)"
                >
                  <div
                    style="white-space: pre-line; word-break: break-word;"
                  >
                  {{ props.row.query }}
                  </div>
                </q-scroll-area>
                <template v-else>
                  <q-chip outline dense icon="info" text-color="info" :label="$t('no_query')"/>
                </template>
              </q-td>
              <q-td key="response" :props="props">
                <q-scroll-area
                  v-if="props.row.response"
                  style="height: 200px;"
                  :class="`q-pa-md cursor-pointer ${$q.dark.isActive ? 'bg-grey-8' : 'bg-grey-2'}`"
                  @click="copyRespondToClipboard(props.row.response)"
                >
                  <div
                    style="white-space: pre-line; word-break: break-word;"
                  >
                    {{ props.row.response }}
                  </div>
                </q-scroll-area>
                <template v-else>
                  <q-chip outline dense icon="water" :label="$t('respond_is_unavailable')"/>
                </template>
              </q-td>
            </q-tr>
          </template>
        </q-table>
      </q-card-section>
      <q-separator/>
      <q-card-actions align="right">
        <q-btn flat :label="$t('close')" color="primary" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import {ref, watch, reactive} from 'vue';
import {useDatabaseStore} from 'src/stores/database';
import {useQuasar, useDialogPluginComponent, date, copyToClipboard} from 'quasar';
import {useI18n} from 'vue-i18n';
import { DatabaseResponse, RequestHistory} from 'src/types/database';

const props = defineProps<{
  database?: DatabaseResponse,
  allHistory: boolean,
}>();

const {dialogRef, onDialogOK} = useDialogPluginComponent();

const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const databaseStore = useDatabaseStore();
const historyTable = ref();
const loading = ref(false);
const history = reactive<{ list: RequestHistory[], total: number }>({
  list: [],
  total: 0,
});

const databaseRef = ref('');
const visibleColumns = ref<string[]>([]);

const columns: any[] = [
  {
    name: 'databaseId',
    label: t('database_id'),
    align: 'left',
    field: row => row.databaseId,
    format: (val: string) => val || '-',
    style: 'width: 50px'
  },
  {
    name: 'error',
    required: true,
    label: t('service_status'),
    align: 'left',
    field: row => row.error,
    format: (val: string) => val || '-',
  },
  {
    name: 'createdAt',
    required: true,
    label: t('service_time'),
    align: 'left',
    sortable: true,
    field: row => row.createdAt,
    format: (val: string) => val || '-',
  },
  {
    name: 'query',
    required: true,
    label: t('service_request'),
    align: 'left',
    field: row => row.query,
    format: (val: string) => val === '{}' ? '-' : val,
    style: 'width: 200px; white-space: pre-wrap;'
  },
  {
    name: 'response',
    required: true,
    label: t('service_response'),
    align: 'left',
    field: row => row.response,
    format: (val: string) => val || '-',
    style: 'width: 400px; white-space: pre-wrap;'
  },
];

const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: 50,
  rowsNumber: 0,
  sortBy: 'createdAt',
  descending: true,
});

const openDatabase = (id: string) => {
  onDialogOK(id);
}

const hoverService = async (id: string) => {
  databaseRef.value = 'loading...';
  const result = await databaseStore.getDatabase(id);
  databaseRef.value = result.name;
}

const beforeOpen = () => {
  if (props.allHistory) {
    visibleColumns.value = columns.map(item => item.name);
  } else {
    visibleColumns.value = columns.map(item => item.name).slice(1);
  }
}

const onShow = () => {
  history.list = [];
  requestHistory();
}

const requestHistory = () => {
  historyTable.value?.requestServerInteraction();
}

const onRequest = async (params) => {
  loading.value = true;
  try {
    const {page, rowsPerPage, sortBy, descending } = params.pagination;
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
    pagination.value.sortBy = sortBy;
    pagination.value.descending = descending;
    const result: any = await databaseStore.getDatabaseServiceHistory(
      props.database?._id,
      pagination.value
    );
    pagination.value.rowsNumber = result.meta.total;

    if (filterQuery.value?.trim()) {
      history.list = result.data.filter(item => {
        return JSON.stringify(item).includes(filterQuery.value);
      });
    } else {
      history.list = result.data;
    }
    history.total = result.meta.total;
  } finally {
    loading.value = false;
  }
}
watch(pagination, async (oldValue, newValue) => {
  if (oldValue.descending !== newValue.descending) {
    pagination.value.page = 1;
    requestHistory();
  }
}, {deep: true});


const copyRespondToClipboard = (database: string) => {
  return copyToClipboard(database).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
  });
}
</script>

<style lang="sass">
.sticky-header-table
  /* height or max-height is important */
  max-height: calc(70vh - 40px)

  .q-table__top,
  .q-table__bottom,
  thead tr:first-child th
    /* bg color is important for th; just specify one */
    // background-color: #fff

  thead tr th
    position: sticky
    z-index: 1

  thead tr:first-child th
    top: 0

  /* this is when the loading indicator appears */


  &.q-table--loading thead tr:last-child th
    /* height of all previous header rows */
    top: 48px

  /* prevent scrolling behind sticky top row on focus */


  tbody
    /* height of all previous header rows */
    scroll-margin-top: 48px
</style>
