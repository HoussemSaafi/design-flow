<template>
  <q-page  :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-banner
      dense
      inline-actions
      rounded
      class="bg-warning text-dark"
      v-if="creditData.remaining && creditData.remaining <= 3"
    >
      <template v-slot:avatar>
        <q-icon name="monetization_on"/>
      </template>
      {{ $t("you_have") }} {{ creditData.remaining }} {{ $t("you_have2") }}
      <template v-slot:action>
        <q-btn flat :label="$t('buy_more')" to="/billing"/>
      </template>
    </q-banner>

    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("Databases") }}
        <badge-component badge-type="llm"/>
      </div>
      {{ $t("database_description") }}
    </q-card-section>
    <q-pull-to-refresh @refresh="refreshDatabases">
      <q-table
        grid
        hide-header
        :no-data-label="$t('no_database_template')"
        :rows="databases"
        row-key="_id"
        :filter="filterQuery"
        v-model:pagination="pagination"
        :loading="isBusyDatabase"
        hide-pagination
      >
        <!-- actions and info on top -->
        <template v-slot:top>
          <q-btn-group flat class="col-auto q-mr-sm">
            <!-- new database -->
            <q-btn
              icon="note_add"
              flat
              color="primary"
              :label="$t('create_new_database')"
              @click="addDatabase"
              padding="lg"
            />
            <q-btn
              flat
              :label="$t('watch_tutorial')"
              icon="o_smart_display"
              @click="tutorialStore.openVideo(tutorialVideos.find(item=> item.image==='database.svg'))"
              padding="lg"
            />
            <q-btn
              icon="launch"
              flat
              :label="$t('learn_more')"
              target="_blank"
              href="https://jina.ai/news/promptperfects-llm-database-blurring-boundaries-search-vs-generation/" padding="lg"
            >
              <q-tooltip>{{ $t("learn_more_about_llm_database") }}</q-tooltip>
            </q-btn>
          </q-btn-group>
          <!-- request info -->
          <q-card flat bordered class="col-auto">
            <q-card-section horizontal>
              <q-card-section>
                <q-avatar icon="mdi-database-outline"/>
                {{ $t("total_deployed_database") }}
              </q-card-section>
              <q-card-actions class="justify-around text-h4 q-pa-md">
                {{ totalDeployedDatabases }}
              </q-card-actions>
              <q-separator vertical/>
              <q-card-section>
                <q-avatar icon="data_usage"/>
                {{ $t("total_requests") }}
              </q-card-section>
              <q-card-actions class="justify-around text-h4 q-pa-md">
                {{ databaseStore.databaseRunStatistics }}
              </q-card-actions>
              <q-separator vertical/>
              <q-card-section @click="openHistory" class="cursor-pointer q-hoverable">
                <span class="q-focus-helper"></span>
                <q-avatar icon="history"/>
                {{ $t("view_request_history") }}
              </q-card-section>
            </q-card-section>
          </q-card>
          <!-- search databases -->
          <div class="col-8 row items-center justify-around full-width q-gutter-x-lg">
          <q-input
            debounce="300"
            v-model="filterQuery"
            :placeholder="$t('search')"
            class="col"
            :class="$q.screen.gt.sm? 'q-mx-md': ''"
            @update:model-value="filterOnChange"
          >
            <template v-slot:append>
              <q-icon name="search"/>
            </template>
          </q-input>
          <q-pagination
            v-model="pagination.page"
            @update:model-value="pageNumberOnChange"
            :max="pagesNumber"
            direction-links
            flat
            input
            :size="!$q.screen.gt.sm? 'sm': ''"
            color=""
          />
            </div>
        </template>
        <!-- database list -->
        <template v-slot:item="props">
          <DatabaseCardComponent
            :key="props.row._id"
            :thread="props.row"
            @update:thread="updateDatabase"
            @update:row="updateDatabaseRow"
            @delete:row="deleteDatabaseRow"
            @delete:database="deleteDatabase"
            @edit:database="editDatabase"
          />
        </template>
      </q-table>
    </q-pull-to-refresh>
  </q-page>
</template>

<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, watch} from 'vue';
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {getAnalytics, logEvent} from 'firebase/analytics';
import DatabaseCardComponent from 'components/databases/DatabaseCardComponent.vue';
import NewDatabaseComponent from 'components/databases/NewDatabaseComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import DatabaseRequestHistoryDialog from 'components/databases/DatabaseRequestHistoryDialog.vue';
import {useDatabaseStore} from 'src/stores/database';
import {
  userSettings,
  saveUserSettings,
  loadUserSettings,
  isBusyDatabase,
  useUserStore,
} from 'stores/user-store';
import { useTutorialStore } from 'src/stores/tutorial';
import {
  DatabaseResponse,
  DatabaseRowsRequest,
  DatabaseRowsRespond,
  DatabaseRowsDeletionRequest,
  DatabaseRowsDeletionRespond,
} from 'src/types/database';
import { storeToRefs } from 'pinia';

const analytics = getAnalytics();
const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();
const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const tutorialStore = useTutorialStore();
const { videos: tutorialVideos } = storeToRefs(tutorialStore);
const unsubscribe = ref<() => void>();

const {credit: creditData} = storeToRefs(userStore);

watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});


function filterOnChange(filter: string) {
  getDatasets();
}

function pageNumberOnChange(pageNumber: number) {
  getDatasets();
}

// only get the dataset of the databases on current page.
function getDatasets() {
  let databases = databaseStore.databases;
  if (filterQuery.value.length > 0) {
    databases = databaseStore.databases.filter(d => d.name.includes(filterQuery.value))
  }
  const dbLength = databases.length;
  const pageIndex = pagination.value.page;
  const pageSize = pagination.value.rowsPerPage;
  const startIndex = (pageIndex - 1) * pageSize
  const endIndex = (startIndex + pageSize) > dbLength ? dbLength : startIndex + pageSize;
  const showDatabases = databases?.slice(startIndex, endIndex);
  showDatabases?.forEach((db: DatabaseResponse) => {
    databaseStore.getDatabase(db._id);
  });
}

function refreshDatabases(done?: () => void) {
  loadUserSettings($q);
  if (!navigator.onLine) {
    done?.();
    return;
  }

  isBusyDatabase.value = true;

  Promise.all([databaseStore.loadDatabases(), userStore.loadCredits()])
    .then(() => {
      saveUserSettings($q);
      logEvent(analytics, 'PP_database_refresh_threads', {
        stage: 'success',
      });
      getDatasets();
    })
    .catch((error) => {
      $q.notify({
        message: error.message,
        caption: t('refresh_error'),
        color: 'negative',
        icon: 'error',
      })
      console.error(error.code, error.message);
      if (error.code === 'unavailable') {
        saveUserSettings($q);
      }
      logEvent(analytics, 'PP_database_refresh_threads', {
        stage: 'failure',
      });
    }).finally(() => {
      done?.();
      isBusyDatabase.value = false;
    });
}

if (userSettings.value.updatedSettings) {
  $q.notify({
    message: t('settings_updated'),
    caption: t('settings_updated_caption'),
    color: 'positive',
    icon: 'refresh',
    textColor: 'black',
  });

  userSettings.value.updatedSettings = false;
}

function getItemsPerPage() {
  if ($q.screen.lt.sm) {
    return 3
  }
  return 6
}

const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: getItemsPerPage()
})
const pagesNumber = computed(() => {
  if (!databasesMeta.value.total) {
    return 1;
  }
  return Math.ceil(databasesMeta.value.total / pagination.value.rowsPerPage);
})

watch(() => $q.screen.name, () => {
  pagination.value.rowsPerPage = getItemsPerPage()
})

function addDatabase() {
  logEvent(analytics, 'PP_database_new_database', {
    stage: 'start',
  });
  $q.dialog({
    component: NewDatabaseComponent,
  }).onOk(() => {
    refreshDatabases();
    logEvent(analytics, 'PP_database_new_database', {
      stage: 'success',
    });
  });
}

const editDatabase = (database: DatabaseResponse) => {
  logEvent(analytics, 'PP_database_edit_database', {
    stage: 'start',
  });
  $q.dialog({
    component: NewDatabaseComponent,
    componentProps: {
      database: database,
    },
  }).onOk(() => {
    refreshDatabases();
    logEvent(analytics, 'PP_database_edit_database', {
      stage: 'success',
    });
  });
};

async function deleteDatabase(database: DatabaseResponse) {
  logEvent(analytics, 'PP_database_delete_database', {
    stage: 'start',
  });
  $q.dialog({
    title: t('confirm'),
    message: t('delete_database_confirm'),
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    await databaseStore.deleteDatabase(database._id!);
    refreshDatabases();
    logEvent(analytics, 'PP_database_delete_database', {
      stage: 'success',
    });
  });
}

async function updateDatabase(database: any, event: string, done: any) {
  if (database) {
    await databaseStore.updateDatabase(database, done);
    refreshDatabases();
    event && logEvent(analytics, event);
  }
}

async function updateDatabaseRow(databaseRowsReq: DatabaseRowsRequest, event: string, done: (success: boolean) => void) {
  if (databaseRowsReq) {
    try {
      await databaseStore.addOrUpdateRows(databaseRowsReq, async (data: boolean) => {
        done && done(data);
      });
      event && logEvent(analytics, event);
    } catch (e) {
      console.log(e);
      done && done(false);
    }
  }
}

async function deleteDatabaseRow(databaseRowsReq: DatabaseRowsDeletionRequest, event: string) {
  if (databaseRowsReq) {
    databaseStore.deleteRows(databaseRowsReq, async (data: DatabaseRowsDeletionRespond) => {
      if (data.success) {
        console.log('datasets have been deleted')
      }
    });
    event && logEvent(analytics, event);
    // refreshDatabases();
  }
}

const databases = computed(() => {
  return databaseStore.databases || [];
});

const databasesMeta = computed(() => {
  return databaseStore.databaseMeta;
});

const totalDeployedDatabases = computed(() => {
  return databases.value?.filter(item => item?.available).length || 0;
});

const openHistory = () => {
  logEvent(analytics, 'PP_database_view_all_history');
  $q.dialog({
    component: DatabaseRequestHistoryDialog,
    componentProps: {
      allHistory: true,
    }
  }).onOk((id?: string) => {
    if (id) {
      filterQuery.value = id;
    }
  });
}

onMounted(() => {
  loadUserSettings($q);
  refreshDatabases();
  unsubscribe.value = databaseStore.watchDatabaseRuns();
});

onUnmounted(() => {
  unsubscribe.value?.();
});
</script>

<style lang="sass">
.grid-masonry
  flex-direction: column
  height: 600vh

  &--2
    > div
      &:nth-child(2n + 1)
        order: 1

      &:nth-child(2n)
        order: 2

    &:before
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 1

  &--3
    > div
      &:nth-child(3n + 1)
        order: 1

      &:nth-child(3n + 2)
        order: 2

      &:nth-child(3n)
        order: 3

    &:before,
    &:after
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 2

  &--4
    > div
      &:nth-child(4n + 1)
        order: 1

      &:nth-child(4n + 2)
        order: 2

      &:nth-child(4n + 3)
        order: 3

      &:nth-child(4n + 4)
        order: 4

    &:before,
    &:after
      content: ''
      flex: 1 0 100% !important
      width: 0 !important
      order: 4

</style>
