<template>
  <q-table
    flat
    grid
    title="Environments"
    :columns="columns"
    :rows="environmentRow"
  >
    <template v-slot:top-right>
      <div class="row full-width">
        <q-input
          dense
          debounce="300"
          v-model="filterQuery"
          :placeholder="t('search')"
          :class="$q.screen.gt.sm? 'q-mx-md': ''"
        >
          <template v-slot:append>
            <q-icon name="search"/>
          </template>
        </q-input>
      </div>
    </template>
    <template v-slot:item="props">
      <div class="q-pa-xs col-xs-12 col-sm-6 col-md-6 col-lg-4 col-xl-3">
        <agent-env-card-component
          :key="props.row.id"
          :name="props.row.name"
          :description="props.row.description"
        />
      </div>
    </template>
  </q-table>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import AgentEnvCardComponent from './AgentEnvCardComponent.vue'
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';


const columns: any[] = []
const environmentRow = [
  {
    id: '8f8e9dae-49c8-48fc-8e22-23b4d4de5929',
    name: 'Unhabitable Earth 🌏 ',
    description: 'A landscape full of waste dumped by humans that no plant can thrive including humans. Currently only used by robots that are specialized in waste allocation.'
  },
  {
    id: '9fb8777d-c7de-4a78-b65c-fcf362822dd9',
    name: 'Ashish\'s Room 😇',
    description: 'A room full with Raspberry Pi integrated that can operate every electorincs like Televison, computer, PS4, Alexa and lights.'
  }
]
const filterQuery = ref('')
const $q = useQuasar();
const { t } = useI18n({useScope: 'global'});
</script>
