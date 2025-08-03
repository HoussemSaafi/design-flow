<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="note_add" class="q-mr-sm"/>
          {{ $t("new_function") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section class="scroll" style="maxHeight: 70vh">
        <p>{{ $t('write_function_code') }}</p>
        <!-- input function source code -->
        <q-input
          v-model="draftRequest.sourceCode"
          outlined
          :label="$t('original_function1')"
          :minlength="5"

          :placeholder="inputPlaceholder"
          autofocus
          :rows="10"
          clearable
          type="textarea"
          lazy-rules
          :rules="[ val => val && val.trim().length > 0]"
          ></q-input>

        <p>{{ $t('what_happens_next') }}</p>
        <q-list dense>
          <q-item v-for="(next, idx) in ['generate_schema', 'test_query', 'show_traces']" :key="idx">
            <q-item-section avatar>
              <q-avatar color="primary" text-color="white" size="xs">{{idx}}</q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-caption">
                {{ $t(next) }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <!-- save function -->
      <q-separator/>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat
          :label="$t('add_cost_one_credit')"
          color="primary"
          @click="addFunc"
          :disable="notValid"
          icon-right="toll"
        >
        </q-btn>
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import { computed, defineProps, ref } from 'vue';
import { useDialogPluginComponent } from 'quasar';
import { FunctionObject, FunctionProject } from 'src/types/function';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({useScope: 'global'});
const props = defineProps<{
  function: FunctionObject;
  project: FunctionProject;
}>();

const draftRequest = ref<FunctionObject>({
  name: props.function?.name || '',
  sourceCode: props.function?.sourceCode || '',
  jsonSchema: props.function?.jsonSchema || '',
  model: props.project?.model,
});

const {dialogRef, onDialogOK} = useDialogPluginComponent();

const inputPlaceholder = computed(
  () => {
    if (draftRequest.value.model) {
        return `def get_current_weather(location, unit="fahrenheit"):
  """Get the current weather in a given location"""
  weather_info = {
      "location": location,
      "temperature": "72",
      "unit": unit,
      "forecast": ["sunny", "windy"],
  }
  return json.dumps(weather_info)
        `
    } else {
      return t('write_function')
    }
  }
);

const addFunc = async () => {
  onDialogOK(draftRequest.value);
}

const notValid = computed(() => draftRequest.value.sourceCode?.trim() === '');
</script>
