<template>
  <q-dialog ref="dialogRef" full-width>
    <q-card>
      <q-card-section>
        <div class="text-h6 text-uppercase">
          <q-icon name="edit" class="q-mr-sm"/>
          {{ $t('edit_prompt') }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section style="max-height: 70vh" class="scroll">
        <q-input
          fullHeight
          v-model="draftPrompt.prompt"
          outlined
          counter
          minlength="5"
          autofocus
          @keydown="handleCtrlEnter($event, updatePrompt)"
          @keyup="updateVariables"
          @clear="clearPrompt"
          type="textarea"
          autogrow
        >
          <template v-slot:hint>
            <div v-if="draftPrompt.prompt && Object.keys(draftPrompt.previewVariables || {}).length > 0">
              {{ $t('variables_found') }}:
              <q-chip :color="item? 'secondary': 'primary'" :text-color="item?'black':'white'"
                      class="cursor-pointer col-auto"
                      :icon="item? 'check': 'data_object'"
                      size="xs"
                      v-for="(item, key) in draftPrompt.previewVariables" :key="key">
                {{ key }}
              </q-chip>
            </div>

          </template>
          <template v-slot:counter>
            <div v-if="countTokens(draftPrompt.prompt) > 1">{{ countTokens(draftPrompt.prompt) }}
              {{ $t('tokens') }}
            </div>
          </template>
          <template v-slot:append>
            <q-icon v-if="draftPrompt.prompt !== ''" name="close" @click="clearPrompt"
                    class="cursor-pointer"/>
          </template>
        </q-input>
      </q-card-section>
      <q-separator/>
      <q-card-actions align="right">
        <q-btn flat :label="$t('close')" v-close-popup />
        <q-btn flat :label="$t('save')" color="primary" v-close-popup @click="updatePrompt"/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, toRefs } from 'vue';
import { useDialogPluginComponent } from 'quasar';
import { countTokens } from 'stores/prompts';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { handleCtrlEnter } from 'src/utils/keyboard';

const { dialogRef, onDialogOK } = useDialogPluginComponent();

const props = defineProps<{
  prompt: PromptServiceResponse,
}>();

const { prompt } = toRefs(props);

const regex = /(?:\$|\{|\[)[\w\p{L}]+(?=\s|\}|\])/gu;
const previewVariables = computed(() => extractVariables(prompt.value.prompt));

const draftPrompt = ref({
  prompt: prompt.value.prompt,
  previewVariables: {...previewVariables.value},
});

function extractVariables(prompt: string) {
  let match;
  const newVariables = [];
  const result: Record<string, string> = {};
  while ((match = regex.exec(prompt)) !== null) {
    const variable = match[0].slice(1);
    newVariables.push(variable);
    if (variable in result) {

    } else {
      result[variable] = '';
    }
  }
  return result;
}

function updatePrompt() {
  const isChanged = draftPrompt.value.prompt && draftPrompt.value.prompt !== prompt.value.prompt;
  onDialogOK(isChanged ? draftPrompt.value.prompt : undefined);
}

function clearPrompt() {
  draftPrompt.value = {
    prompt: '',
    previewVariables: { ...previewVariables.value },
  };
}

function updateVariables() {
  draftPrompt.value.previewVariables = extractVariables(draftPrompt.value.prompt);
}

</script>
