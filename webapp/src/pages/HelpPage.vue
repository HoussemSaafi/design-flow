<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">

    <q-card-section class="q-mb-lg">
      <div class="text-h6 q-mb-lg">
        {{ $t("watch_tutorials") }}
      </div>
      <div class="row">
        <tutorial-component class="col-12 col-md-8"/>
      </div>
    </q-card-section>

    <q-card-section class="q-mb-lg">
      <div class="text-h6 q-mb-lg">{{ t("release_notes") }}
      </div>
      <q-table
        ref="tableRef"
        flat
        row-key="download"
        :rows="rows"
        :columns="postColumns"
        v-model:pagination="pagination"
        :loading="loading"
        @request="getPosts"
        hide-header
      >
        <template v-slot:body-cell-download="props">
          <q-td key="download" :props="props">
            <q-btn :href='`https://jina.ai/news/${props.row.slug}`' target="_blank" icon="open_in_new"
                   flat round></q-btn>
          </q-td>
        </template>
      </q-table>
    </q-card-section>
    <q-card-section class="q-mb-md">
      <div class="text-h6 q-mb-md">
        {{ $t("other_products") }}
      </div>
      <CrossSelling class="row"/>
    </q-card-section>
    <q-card-section class="q-mb-md">
      <div class="text-h6">{{ t("faq") }}
      </div>
      <q-table
        flat
        grid
        grid-header
        :pagination="initialPagination"
        :card-container-class="cardContainerClass"
        row-key="question"
        :rows="allFAQs"
        :columns="columns"
        :filter="searchFilter"
        hide-header
      >
        <template v-slot:top-right>
          <q-input borderless dense debounce="300" v-model="searchFilter" placeholder="Search">
            <template v-slot:append>
              <q-icon name="search"/>
            </template>
          </q-input>
        </template>

        <template v-slot:item="props">
          <div class="qa-card q-pa-xs col-xs-12 col-sm-6 col-md-4">
            <q-card flat
                    :class="{'q-pa-md rounded-borders': true, 'bg-grey-10': $q.dark.isActive,
  'bg-grey-1': !$q.dark.isActive}">
              <q-card-section>
                <div class="text-overline text-grey-8">{{ props.row.topic }}</div>
                <strong>{{ props.row.question }}</strong>
              </q-card-section>
              <q-separator/>
              <q-card-section class="flex flex-center">
                <div>{{ props.row.answer }}</div>
              </q-card-section>
            </q-card>
          </div>
        </template>
      </q-table>

    </q-card-section>
  </q-page>
</template>

<script setup lang="ts">
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {onMounted, ref, watch, computed} from 'vue';
import {getBlogs} from 'stores/release-notes';
import CrossSelling from 'src/shared/components/cross-selling/CrossSelling.vue';
import {saveUserSettings, userSettings} from 'stores/user-store';
import TutorialComponent from 'components/TutorialComponent.vue';

const $q = useQuasar();
const searchFilter = ref('')
const {t, te} = useI18n({useScope: 'global'})

const allFAQs = ref<FAQType[]>([])
type FAQType = { question: string, answer: string, topic: string }
const initialPagination = {
  rowsPerPage: 12
  // rowsNumber: xx if getting data from a server
}


const columns = [
  {name: 'question', label: t('question'), field: 'question', align: 'left', sortable: true},
  {name: 'answer', label: t('answer'), field: 'answer', align: 'left', sortable: true},
  {name: 'topic', label: t('topic'), field: 'topic', align: 'left', sortable: true},
]

for (let i = 0; i < 10; i++) {
  if (te('faq_pp_q' + i)) {
    allFAQs.value.push({
      question: t('faq_pp_q' + i),
      answer: t('faq_pp_a' + i),
      topic: t('topic_pp_' + i)
    })
  }
}

const rows = ref([]);
const postColumns = [
  {
    name: 'download',
    label: t('link'),
    field: 'slug',
    sortable: false,
    align: 'left',
  },
  {
    name: 'title',
    label: t('message_title'),
    field: 'title',
    sortable: false,
    align: 'left',
  },
  {
    name: 'published_at',
    label: t('datetime'),
    field: 'published_at',
    sortable: false,
    align: 'left',
    format: (val) => new Date(val).toLocaleString(),
  },
  {
    name: 'excerpt',
    label: t('message_preview'),
    field: 'excerpt',
    sortable: false,
    align: 'left',
    format: (val) => val.substring(0, 100) + '...',
  }
]

const loading = ref(false)
const pagination = ref({
  sortBy: 'desc',
  descending: false,
  page: 1,
  rowsPerPage: 5,
  rowsNumber: 10
})
const tableRef = ref();

function getPosts(props) {
  loading.value = true
  const {page, rowsPerPage, sortBy, descending} = props.pagination
  getBlogs({page: props.pagination.page, limit: props.pagination.rowsPerPage}).then((blogs) => {
    pagination.value.rowsNumber = blogs.meta.pagination.total
    rows.value.splice(0, rows.value.length, ...blogs.posts)
    pagination.value.page = page
    pagination.value.rowsPerPage = rowsPerPage
    loading.value = false
  });
}


onMounted(() => {
  tableRef.value.requestServerInteraction();
  userSettings.value.unreadNewFeatures = userSettings.value.unreadNewFeatures.filter((item) => item !== 'help');
})

watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});

const cardContainerClass = computed(() => {
  return $q.screen.gt.xs
    ? 'help-grid-masonry'
    : ''
});
</script>

<style lang="scss">
.help-grid-masonry {
  columns: 3;
  display: block;

  .qa-card {
    width: 100%;
    break-inside: avoid;
    margin-bottom: 1rem;
  }
}
</style>
