<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-card-section>
      <div class="text-h6 q-my-md">
        {{ t('affiliate.title1') }}
      </div>
      <div class="q-my-md">
        {{ t('affiliate.subtitle2') }}
      </div>
      <div class="row">
        <q-list bordered separator class="col-12 col-md-6">
          <q-item v-for="m in advantage" :key="m.name" class="q-py-lg">
            <q-item-section avatar>
              <q-avatar :icon="m.icon" size="xl" color="primary" text-color="white">
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ m.name }}</q-item-label>
              <q-item-label caption>
                {{ m.description }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-card-section>

    <q-card-section class="q-mb-lg">
      <div class="text-h6 q-my-md">
        {{ t('affiliate.title2') }}
      </div>
      <div class="q-my-md">
        {{ t('affiliate.subtitle2') }}
      </div>
      <q-btn no-caps flat class="q-pa-xl" color="primary" icon="rocket_launch" href="https://form.typeform.com/to/Qa5xMFNU" target="_blank" :label="t('affiliate.join_btn')"></q-btn>
    </q-card-section>

    <q-card-section class="q-mb-md">
      <div class="text-h6">{{ t("faq") }}
      </div>
      <q-table flat grid grid-header :pagination="initialPagination" :card-container-class="cardContainerClass"
        row-key="question" :rows="allFAQs" :columns="columns" :filter="searchFilter" hide-header>
        <template v-slot:top-right>
          <q-input borderless dense debounce="300" v-model="searchFilter" placeholder="Search">
            <template v-slot:append>
              <q-icon name="search" />
            </template>
          </q-input>
        </template>

        <template v-slot:item="props">
          <div class="qa-card q-pa-xs col-xs-12 col-sm-6 col-md-4">
            <q-card flat :class="{
              'q-pa-md rounded-borders': true, 'bg-grey-10': $q.dark.isActive,
              'bg-grey-1': !$q.dark.isActive
            }">
              <q-card-section>
                <div class="text-overline text-grey-8">{{ props.row.topic }}</div>
                <strong>{{ props.row.question }}</strong>
              </q-card-section>
              <q-separator />
              <q-card-section>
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
import { QTableColumn, useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { ref, computed } from 'vue';

const $q = useQuasar();
const searchFilter = ref('');
const { t, te } = useI18n({ useScope: 'global' });

interface FAQType { question: string, answer: string, topic: string; };

const allFAQs = ref<FAQType[]>([]);
const initialPagination = {
  rowsPerPage: 12
  // rowsNumber: xx if getting data from a server
};


const columns: QTableColumn[] = [
  { name: 'question', label: t('question'), field: 'question', align: 'left', sortable: true },
  { name: 'answer', label: t('answer'), field: 'answer', align: 'left', sortable: true },
  { name: 'topic', label: t('topic'), field: 'topic', align: 'left', sortable: true },
];

for (let i = 0; i < 10; i++) {
  if (te(`affiliate.faq.q_${i}`)) {
    allFAQs.value.push({
      question: t(`affiliate.faq.q_${i}`),
      answer: t(`affiliate.faq.a_${i}`),
      topic: t(`affiliate.faq.t_${i}`)
    });
  }
}

const cardContainerClass = computed(() => {
  return $q.screen.gt.xs
    ? 'help-grid-masonry'
    : '';
});


const advantage = computed(() => [
  {
    name: t('affiliate.advantage.title1'),
    icon: 'attach_money',
    description: t('affiliate.advantage.description1')
  },
  {
    name: t('affiliate.advantage.title2'),
    icon: 'trending_up',
    description: t('affiliate.advantage.description2')
  },
  {
    name: t('affiliate.advantage.title3'),
    icon: 'add_card',
    description: t('affiliate.advantage.description3')
  },
  {
    name: t('affiliate.advantage.title4'),
    icon: 'groups',
    description: t('affiliate.advantage.description4')
  }
]);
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
