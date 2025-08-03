<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("functions") }}
        <badge-component badge-type="llm"/><badge-component badge-type="openai"/>
      </div>
      {{ $t("functions_description") }}
    </q-card-section>
    <q-pull-to-refresh @refresh="loadProjects">
      <q-table grid :rows="projects" hide-no-data class="col-12 col-md-11"
               :filter="filterQuery" row-key="_id"
               v-model:pagination="pagination"
               :rows-per-page-options="rowsPerPageOptions"
               :loading="isBusyFunctions"
               hide-pagination
      >
        <template v-slot:top>
          <q-btn-group flat>
            <q-btn icon="note_add" flat color="primary" :label="$t('new_project')"

                   @click="addProject" class="q-pa-lg"></q-btn>
            <q-btn flat :label="$t('watch_tutorial')" icon="o_smart_display" @click="tutorialStore.openVideo(tutorialVideos.find(item=> item.image==='functions.svg'))" padding="lg"></q-btn>

            <q-btn icon="launch" flat :label="$t('learn_more')" target="_blank"
                   href="https://jina.ai/news/taming-openais-function-call-a-dive-into-promptperfects-function-debugger/" class="q-pa-lg">
              <q-tooltip>{{ $t("learn_more_about_functions1") }}</q-tooltip>
            </q-btn>

          </q-btn-group>
          <q-space/>
          <q-input dense debounce="300" v-model="filterQuery" :placeholder="$t('search')"
                   :class="$q.screen.gt.sm? 'q-mx-md': ''">
            <template v-slot:append>
              <q-icon name="search"/>
            </template>
          </q-input>
          <q-pagination
            v-model="pagination.page"
            :max="pagesNumber"
            direction-links
            flat
            input
            :size="!$q.screen.gt.sm? 'sm': ''"
            color=""
          />
        </template>
        <!-- function projects list -->
        <template v-slot:item="props">
          <function-component :project="props.row"/>
        </template>
      </q-table>
    </q-pull-to-refresh>
  </q-page>
</template>


<script setup lang="ts">
import {ref, computed, onUnmounted, onMounted} from 'vue';
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {
  userSettings,
  saveUserSettings,
  loadUserSettings, isBusyFunctions,
  useUserStore
} from 'src/stores/user-store';
import { useTutorialStore } from 'src/stores/tutorial';
import {getAnalytics, logEvent} from 'firebase/analytics';
import NewProjectDialog from 'components/functions/NewProjectDialog.vue';
import {useFunctionStore} from 'stores/functions';
import FunctionComponent from 'components/functions/FunctionComponent.vue';
import BadgeComponent from 'components/BadgeComponent.vue';
import { storeToRefs } from 'pinia';

const functionStore = useFunctionStore();

const $q = useQuasar();
const analytics = getAnalytics();
const {t} = useI18n();
const userStore = useUserStore();
const tutorialStore = useTutorialStore();
const { videos: tutorialVideos } = storeToRefs(tutorialStore);

const projects = computed(() => userSettings.value.projects);


const filterQuery = ref('');
const pagination = ref({
  page: 1,
  rowsPerPage: 6
})

const rowsPerPageOptions = computed(() => {
  return $q.screen.gt.xs
    ? $q.screen.gt.sm ? [3, 6, 9] : [3, 6]
    : [3]
})

const pagesNumber = computed(() => {
  return Math.ceil(projects.value.length / pagination.value.rowsPerPage);
})
const loadProjects = async (done?: () => void) => {
  loadUserSettings($q);

  if (!navigator.onLine) {
    done?.();
    return;
  }

  isBusyFunctions.value = true;
  try {
    await Promise.all([functionStore.getProjectsFromLocal(), userStore.loadCredits()])
    saveUserSettings($q);
    logEvent(analytics, 'PP_function_refresh_threads', {
      stage: 'success',
    });
  } catch (error: any) {
    if (error.code === 'unavailable') {
      saveUserSettings($q);
    }
    logEvent(analytics, 'PP_function_refresh_threads', {
      stage: 'failure',
    });
  } finally {
    done?.();
    isBusyFunctions.value = false;
  }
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

const addProject = () => {
  logEvent(analytics, 'PP_function_add_project', {
    stage: 'start',
  });
  $q.dialog({
    component: NewProjectDialog,
  }).onOk((project) => {
    logEvent(analytics, 'PP_function_add_project', {
      stage: 'success',
    });
    loadProjects();
  });
};


onMounted(async () => {
  await loadProjects();
});

onUnmounted(() => {
  saveUserSettings($q);
});
</script>
