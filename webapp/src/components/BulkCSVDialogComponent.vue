<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="upload" class="q-mr-sm"/>
          {{ $t("upload_csv") }}
        </div>
        {{ $t("upload_csv_tooltip") }}
      </q-card-section>
      <q-separator/>
      <q-card-section>
        {{ $t("csv_format_explain") }}
      </q-card-section>
      <q-card-section>
        <q-file v-model="userCSV" :label="$t('upload_csv')" clearable
                accept=".csv, .tsv" @update:modelValue="parseCSVFile" class="q-pa-lg"
                :hint="$t('csv_upload_hint')"
        >
          <template v-slot:append>
            <q-icon name="file_upload" size="xs"/>
          </template>
          <q-tooltip>{{ $t('upload_csv_tooltip') }}</q-tooltip>
        </q-file>
      </q-card-section>
      <q-card-section>
        <q-table
          :rows="bulkPromptsFromCSV"
          :columns="columns"
          flat
        >
          <template v-slot:top>
            <q-btn-group flat>
              <q-btn :label="$t('download_example_csv')" flat icon="download" @click="downloadExampleCSV" color="primary"/>
              <q-btn :label="$t('check_api')" flat icon="api" to="/api"/>
            </q-btn-group>
          </template>
        </q-table>

      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat :label="$t('optimize')+` (${bulkPromptsFromCSV.length})`" color="primary" :disable="bulkPromptsFromCSV.length===0" @click="confirmBulkPrompts" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {ref} from 'vue';
import {exportFile, useDialogPluginComponent, useQuasar} from 'quasar';
import {bulkPromptsFromCSV, getOptimizedPrompt, totalBulkPrompts} from 'stores/prompts';
import {useI18n} from 'vue-i18n';
import {useRouter} from 'vue-router';
import { parseCSV } from '../utils/parseCSV';

const userCSV = ref(null);
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const $q = useQuasar();

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const {dialogRef, onDialogHide, onDialogOK, onDialogCancel} = useDialogPluginComponent();
const columns = [
  {name: 'prompt', label: t('Prompt'), field: 'prompt', align: 'left', sortable: true},
  {name: 'targetModel', label: t('TargetModel'), field: 'targetModel', align: 'left', sortable: true},
  {
    name: 'features', label: t('Features'), field: 'features', align: 'left', sortable: true,
    format: (val, row) => val.map((v) => v.replace(/_/g, ' ')).join(', ')
  },
  {name: 'targetLanguage', label: t('TargetLanguage'), field: 'targetLanguage', align: 'left', sortable: true},
  {name: 'iterations', label: t('Iterations'), field: 'iterations', align: 'left', sortable: true},
]

function parseCSVFile(file: any) {
  parseCSV(file, 5, (row) => {
    return {
      prompt: row[0].trim(),
      targetModel: row[1].trim(),
      features: row[2].split('+').map((v) => v.trim()),
      targetLanguage: row[3].trim(),
      iterations: parseInt(row[4].trim()),
      isBusy: false,
      isDone: false,
    };
  }, (results: any) => {
    bulkPromptsFromCSV.value = bulkPromptsFromCSV.value.concat(results);
  });
}

async function confirmBulkPrompts() {
  $q.dialog({
    title: t('confirm'),
    message: t('do_not_close_window_tab'),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    await processBulkPrompts();
  })
}

async function processBulkPrompts() {
  let active = 0;
  const maxConcurrent = 5;
  const queue = bulkPromptsFromCSV.value;
  totalBulkPrompts.value = bulkPromptsFromCSV.value.length;

  const processPrompt = async () => {
    if (queue.length > 0) {
      const prompt = queue.shift();
      if (!prompt.isBusy) {
        active++;
        getOptimizedPrompt(prompt, t, $q, router, ()=>{ active--; processPrompt(); }, true);
      }
    }
  };

  const promises = [];
  while (active < maxConcurrent && queue.length > 0) {
    promises.push(processPrompt()); // Start up to maxConcurrent prompts processing
  }

  await Promise.all(promises); // Wait for all prompts to finish processing
  totalBulkPrompts.value = 0;
}


function downloadExampleCSV() {
  const status = exportFile(
    'examples.csv',
    `
write me a joke, chatgpt, preview+no_spam, de, 1
a cute dog flying in the sky, dalle, preview, en, 2
    `,
    'text/csv'
  )
}

</script>
