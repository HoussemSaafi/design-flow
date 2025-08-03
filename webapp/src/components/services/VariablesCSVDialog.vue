<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="upload" class="q-mr-sm"/>
          {{ $t("upload_csv") }}
        </div>
        {{ $t("upload_csv_variable_tooltip") }}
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
          <q-tooltip>{{ $t('upload_csv_variable_tooltip') }}</q-tooltip>
        </q-file>
      </q-card-section>
      <q-card-section>
        <q-table
          :rows="bulkVariablesFromCSV"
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
        <q-btn flat :label="$t('confirm')+` (${bulkVariablesFromCSV.length})`" color="primary" :disable="bulkVariablesFromCSV.length===0" @click="processBulkVariables" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps, ref} from 'vue';
import {exportFile, useDialogPluginComponent} from 'quasar';
import {useI18n} from 'vue-i18n';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { parseCSV } from 'src/utils/parseCSV';

const userCSV = ref(null);
const {t} = useI18n({useScope: 'global'})

const props = defineProps<{
  prompt: PromptServiceResponse,
}>();

const {dialogRef, onDialogOK} = useDialogPluginComponent();
const columns = [
  {name: 'variable', label: t('upload_csv_variable_name'), field: 'variable', align: 'left', sortable: true},
  {name: 'value', label: t('Value'), field: 'value', align: 'left', sortable: true},
]
const bulkVariablesFromCSV = ref([]);

function parseCSVFile(file:  any) {
  bulkVariablesFromCSV.value = [];
  parseCSV(file, 2, (row) => {
    if(props.prompt.variableNames.includes(row[0])) {
      return {
        variable: row[0],
        value: row[1],
      }
    } else {
      return null;
    }
  }, (results: any) => {
    bulkVariablesFromCSV.value = results;
  });
}

function processBulkVariables() {
  onDialogOK(bulkVariablesFromCSV.value.concat());
  bulkVariablesFromCSV.value = [];
}


function downloadExampleCSV() {
  exportFile(
    `${props.prompt.name || 'service'}_variables_examples.csv`,
    '\n' + props.prompt.variableNames.map(v => `"${v}","YOUR_VALUE"`).join('\n'),
    'text/csv'
  );
}

</script>
