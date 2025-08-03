<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="upload" class="q-mr-sm"/>
          {{ $t("upload_csv") }}
        </div>
        {{ $t("upload_csv_data_tooltip") }}
      </q-card-section>
      <q-separator/>
      <q-card-section>
        {{ $t("csv_data_format_explain") }}
      </q-card-section>
      <q-card-section>
        <q-file v-model="userCSV" :label="$t('upload_csv')" clearable
                accept=".csv, .tsv" @update:modelValue="parseCSVFile" class="q-pa-lg"
                :hint="$t('csv_data_upload_hint')"
        >
          <template v-slot:append>
            <q-icon name="file_upload" size="xs"/>
          </template>
          <q-tooltip>{{ $t('upload_data_csv_tooltip') }}</q-tooltip>
        </q-file>
      </q-card-section>
      <q-card-section>
        <q-table
          :rows="bulkDatasetFromCSV"
          :columns="columns"
          flat
        >
          <template v-slot:top>
            <q-btn-group flat>
              <q-btn :label="$t('download_example_csv')" flat icon="download" @click="downloadDatasetCSV" color="primary"/>
            </q-btn-group>
          </template>
        </q-table>

      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat :label="$t('add_data')+` (${bulkDatasetFromCSV.length})`" color="primary" :disable="bulkDatasetFromCSV.length===0" @click="processBulkDatasets" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps, ref} from 'vue';
import {storeToRefs} from 'pinia';
import {exportFile, useDialogPluginComponent} from 'quasar';
import { useDatabaseStore } from 'stores/database';
import {
  DatabaseRowsRequest,
  DatabaseRowsRespond,
  DatabaseRow,
} from 'src/types/database';
import {useI18n} from 'vue-i18n';
import { parseCSV } from 'src/utils/parseCSV';

const userCSV = ref(null);
const databaseStore = useDatabaseStore();
const { bulkDatasetFromCSV } = storeToRefs(databaseStore);
const {t} = useI18n({useScope: 'global'});

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const props = defineProps({
  databaseID: {
    type: String,
    required: true
  },
})

const { dialogRef } = useDialogPluginComponent();

const columns = [
  {name: 'key', label: t('Key'), field: 'key', align: 'left', sortable: true},
  {name: 'value', label: t('Value'), field: 'value', align: 'left', sortable: true},
]

function parseCSVFile(file: any) {
  bulkDatasetFromCSV.value = [];
  parseCSV(file, 2, (row) => {
    return {
      key: row[0],
      value: row[1],
    } as DatabaseRow;
  }, (results: any) => {
    bulkDatasetFromCSV.value = results;
  });
}

function processBulkDatasets() {
  const databaseRowsReq: DatabaseRowsRequest = {
    id: props.databaseID,
    rows: bulkDatasetFromCSV.value,
  }
  databaseStore.addOrUpdateRows(databaseRowsReq, async (data: DatabaseRowsRespond) => {
    if (data.success) {
      bulkDatasetFromCSV.value = [];
    }
  });
}


function downloadDatasetCSV() {
  exportFile(
    'examples.csv',
    `
Adios, Hippos!
After A While, Crocodile!
Be Sweet, Parakeet!
Bye-Bye, Butterfly!
Can’t Stay, Blue Jay!
Get in Line, Porcupine!
Give A Hug, Ladybug!
Give A Kiss, Goldfish
Gotta Go, Buffalo!
Hasta Manana, Iguana!
Hit The Road, Happy Toad!
In A Shake, Garter Snake!
On The Bus, Octopus!
Out The Door, Dinosaur!
See You Later, Alligator!
See You Soon, Raccoon!
Take Care, Polar Bear!
Time To Scoot, Little Newt!
Toodle-Loo, Kangaroo!
‘Til Then, Penguin!
    `,
    'text/csv'
  )
}

</script>
