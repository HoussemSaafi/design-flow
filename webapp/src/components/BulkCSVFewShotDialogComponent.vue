<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="upload" class="q-mr-sm"/>
          {{ $t("upload_csv") }}
        </div>
        {{ $t("upload_csv_fewshot_tooltip") }}
      </q-card-section>
      <q-separator/>
      <q-card-section>
        {{ $t("csv_fewshot_format_explain") }}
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
          :rows="bulkFewShotFromCSV"
          :columns="columns"
          flat
        >
          <template v-slot:top>
            <q-btn-group flat>
              <q-btn :label="$t('download_example_csv')" flat icon="download" @click="downloadExampleCSV" color="primary"/>
            </q-btn-group>
          </template>
        </q-table>

      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat :label="$t('add_examples')+` (${bulkFewShotFromCSV.length})`" color="primary" :disable="bulkFewShotFromCSV.length===0" @click="processBulkPrompts" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps, ref} from 'vue';
import {exportFile, useDialogPluginComponent, useQuasar} from 'quasar';
import {
  bulkFewShotFromCSV,
  FewShotExampleType,
} from 'stores/prompts';
import {useI18n} from 'vue-i18n';
import {useRouter} from 'vue-router';
import {userSettings} from 'stores/user-store';
import { parseCSV } from 'src/utils/parseCSV';

const userCSV = ref(null);
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const $q = useQuasar();

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const props = defineProps({
  promptID: {
    type: String,
    required: true
  },
})

const {dialogRef, onDialogHide, onDialogOK, onDialogCancel} = useDialogPluginComponent();
const columns = [
  {name: 'input', label: t('Input'), field: 'input', align: 'left', sortable: true},
  {name: 'output', label: t('Output'), field: 'output', align: 'left', sortable: true},
]

function parseCSVFile(file: any) {
  bulkFewShotFromCSV.value = [];
  parseCSV(file, 2, (row) => {
    return {
      input: row[0].trim(),
      output: row[1].trim(),
    } as FewShotExampleType;
  }, (results: any) => {
    bulkFewShotFromCSV.value = results;
  });
}

function processBulkPrompts() {
  userSettings.value.fewShotPrompts.find(p => p.id === props.promptID).prompt.examples.push(...bulkFewShotFromCSV.value);
  bulkFewShotFromCSV.value = [];
}


function downloadExampleCSV() {
  const status = exportFile(
    'examples.csv',
    `
Back to the Future, 👨👴🚗🕒
Batman, 🤵🦇
Transformers, 🚗🤖
    `,
    'text/csv'
  )
}

</script>
