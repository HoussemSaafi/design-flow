<template>
  <q-dialog ref="dialogRef" @before-show="beforeShow">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="note_add" class="q-mr-sm"/>
          {{ $t("create_new_prompt_service") }}
        </div>
        <div>
          {{ $t("service_prompt_can_be_access") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>

        <q-timeline color="secondary" class="q-px-md">
          <q-timeline-entry
            icon="view_in_ar"

            :subtitle="$t('select_model_in_template')"
          >
            <q-btn-dropdown flat
                            :color="draftRequest.model? '': 'negative'"
                            :label="$t(draftRequest.model || 'select_model_v3')"
                            :icon="draftRequest.model? supportedModels.find(model => model.name === draftRequest.model)?.icon: 'view_in_ar'"
            >
              <q-tabs
                v-model="tabModel"
                class="text-grey"
                active-color="primary"
                indicator-color="primary"
                align="justify"
              >
                <q-tab name="text" :label="$t('text_models')" icon="abc"/>
                <q-tab name="image" :label="$t('image_models')" icon="image"/>
              </q-tabs>

              <q-separator/>
              <q-tab-panels v-model="tabModel" animated>
                <q-tab-panel :name="modality" v-for="modality of ['text', 'image']" :key="modality" class="q-pa-none">
                  <q-list>
                    <q-item clickable v-close-popup
                            v-for="(item, index) in supportedModels.filter(model => model.modality === modality)"
                            :key="item.name" @click="draftRequest.model=item.name">
                      <q-item-section avatar>
                        <q-icon :name="item.icon"/>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>
                          {{ $t(item.name) }}
                        </q-item-label>
                        <q-item-label caption style="max-width: 300px">
                          {{ $t(`${item.name}_description`) }}
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-tab-panel>
              </q-tab-panels>

            </q-btn-dropdown>

          </q-timeline-entry>
          <q-timeline-entry
            icon="badge"
            :subtitle="$t('service_name')"
          >
            <q-input
              v-model="draftRequest.name"
              outlined
              :label="$t('service_name')"
              :maxlength="60"
              :loading="draftRequest.isBusy"
              type="text"
              @update:model-value="promptServiceStore.checkNameExisting"
              :rules="[ async(val) => !(await promptServiceStore.checkNameExisting(val)) || $t('name_exists') ]"
            />
          </q-timeline-entry>
          <q-timeline-entry
            icon="data_object"
            :subtitle="$t('write_prompt')"
          >
            <q-input
              v-model="draftRequest.prompt"
              outlined
              :label="$t('Prompt')"
              counter
              :minlength="5"
              :placeholder="inputPlaceholder"
              autofocus
              :loading="draftRequest.isBusy"
              @keyup="extractVariables"
              type="textarea"
            >
              <template v-slot:hint>
                <div v-if="draftRequest.prompt && Object.keys(draftRequest.previewVariables || {}).length > 0">
                  {{ $t('variables_found') }}:
                  <q-chip :color="item? 'secondary': 'primary'" :text-color="item?'black':'white'"
                          class="cursor-pointer col-auto"
                          :icon="item? 'check': 'data_object'"
                          size="xs"
                          v-for="(item, key) in draftRequest.previewVariables" :key="key">
                    {{ key }}
                  </q-chip>
                </div>

              </template>
              <template v-slot:counter>
                <div v-if="countTokens(draftRequest.prompt) > 1">{{ countTokens(draftRequest.prompt) }}
                  {{ $t('tokens') }}
                </div>
              </template>
              <template v-slot:append>
                <q-icon v-if="draftRequest.prompt !== ''" name="close" @click="resetAllPrompts"
                        class="cursor-pointer"/>
              </template>
            </q-input>

          </q-timeline-entry>
          <q-timeline-entry
            icon="add"
            :subtitle="$t('click_add_as_a_service')"
          />
        </q-timeline>
        <q-list>
          <q-item v-for="remark in serviceRemarks" :key="remark.text">
            <q-item-section avatar>
              <q-icon :name="remark.icon"/>
            </q-item-section>
            <q-item-section>
              <q-item-label>
                {{ $t(remark.text, {factor: factor}) }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup/>
        <q-btn flat :label="$t('add')" color="primary" @click="addParametricPrompt" :loading="draftRequest.isBusy"
               :disable="notValid"/>
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {computed, defineProps, Ref, ref} from 'vue';
import {useDialogPluginComponent} from 'quasar';
import {
  countTokens,
  examplePrompts,
  supportedModels,
} from 'stores/prompts';
import {usePromptServiceStore} from 'src/stores/prompt-service';
import {PromptServiceRequest} from 'src/types/prompt-service';
import {useI18n} from 'vue-i18n';
import {userSettings, useUserStore} from 'stores/user-store';

const {t} = useI18n({useScope: 'global'})
const promptServiceStore = usePromptServiceStore();
const tabModel = ref('text');
const props = defineProps({
  prompt: String,
  model: String,
})

const userStore = useUserStore();

const serviceRemarks = ref([
  {
    icon: 'security',
    text: 'your_prompt_is_safe'
  },
  {
    icon: 'lock',
    text: 'new_service_by_default_private'
  },
  {
    icon: 'data_usage',
    text: 'every_service_have_20_quotas_v2'
  }
])

const defaultDraftRequest: Ref<PromptServiceRequest & { previewVariables: Record<string, string> }> = ref({
  prompt: props.prompt || '',
  model: props.model || '',
  modelParameters: {},
  previewVariables: {},
  language: userSettings.value.lastPromptSettings.targetLanguage,
  name: '',
});

const factor = computed(() => {
  if (userStore.credit.memberLevel === 1) {
    return 20;
  } else if (userStore.credit.memberLevel === 2) {
    return 30;
  } else if (
    (userStore.credit.memberLevel || 0) >= 3
  ) {
    return 50;
  } else {
    return 10;
  }
});

const file = ref(null);
const draftRequest = ref({...defaultDraftRequest.value});
const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];


const {dialogRef, onDialogOK} = useDialogPluginComponent();


const inputPlaceholder = computed(
  () => {
    if (draftRequest.value.model) {
      const arr = examplePrompts.filter((example) => example.targetModel === draftRequest.value.model)
      if (arr.length > 0) {
        return `${t('example_prompt_prefix')} ${arr[Math.floor(Math.random() * arr.length)].prompt}`
      } else {
        return t('example_prompt')
      }
    } else {
      return t('templates_description_v3', {VAR_0: '[VAR], {VAR} or $VAR.'})
    }
  }
);


function extractVariables() {
  let match;

  const regex = /(?:\$|\{|\[)[\w\p{L}]+(?=\s|\}|\])/gu;
  const newVariables: string[] = [];

  while ((match = regex.exec(draftRequest.value.prompt)) !== null) {
    const variable = match[0].slice(1);
    newVariables.push(variable);
    if (variable in draftRequest.value.previewVariables) {
    } else {
      draftRequest.value.previewVariables[variable] = '';
    }
  }

  // Remove variables that are no longer in the prompt
  for (const key of Object.keys(draftRequest.value.previewVariables)) {
    if (!newVariables.includes(key)) {
      delete draftRequest.value.previewVariables[key];
    }
  }
}

function resetAllPrompts() {
  draftRequest.value.prompt = '';
  draftRequest.value.model = '';
  draftRequest.value.previewVariables = {};
  draftRequest.value.modelParameters = {};
  file.value = null;
}

function addParametricPrompt() {
  draftRequest.value.modelParameters = {...userSettings.value.previewSettings[draftRequest.value.model]};
  promptServiceStore.createPromptService(draftRequest.value, (data) => {
    userSettings.value.promptServices.unshift(data);
    onDialogOK();
  });

}

const notValid = computed(() => {
  return draftRequest.value.prompt.trim() === '' || !draftRequest.value.model || promptServiceStore.isNameExisting;
});

const beforeShow = () => {
  if (props.prompt) {
    extractVariables();
  }
}
</script>
