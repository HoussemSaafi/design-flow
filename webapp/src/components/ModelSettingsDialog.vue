<template>
  <q-dialog>
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="tune" class="q-mr-sm"/>
          {{ $t("Change_model_settings") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section style="max-height: 70vh" class="scroll">
        <q-list>
          <template v-for="(iitem, ikey) in modelSettings" :key="iitem">
          <q-item v-if="ikey!=='stream' || (ikey ==='stream' && model !== 'cogenerate')">
            <q-item-section>
              <q-item-label>
                <q-badge color="primary"><code>{{ ikey }}</code></q-badge>
              </q-item-label>

              <q-item-label caption>{{ $t(`${ikey}_description`) }}</q-item-label>
            </q-item-section>

            <q-item-section side>
              <q-input
                v-if="ikey==='size' || ikey==='image_quality'"
                v-model="modelSettings[ikey]"
                type="text"
              />
              <q-toggle
                v-show="model !== 'cogenerate'"
                v-else-if="ikey==='stream'"
                v-model="modelSettings[ikey]"
              />
              <q-input
                v-else
                v-model.number="modelSettings[ikey]"
                type="number"
              />
            </q-item-section>
          </q-item>
        </template>
        </q-list>
      </q-card-section>
      <q-separator />
      <q-card-actions align="between" >
        <q-btn flat :label="$t('reset_to_default')" icon="restart_alt" text-color="negative" @click="reset">
          <q-tooltip>
            {{ $t("reset_to_default_explain") }}
          </q-tooltip>
        </q-btn>
        <q-btn flat :label="$t('close')" color="primary" v-close-popup />
      </q-card-actions>
      <q-inner-loading :showing="promptServiceStore.updatingPromptServices[prompt._id]"/>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { userSettings } from 'stores/user-store';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { usePromptServiceStore } from 'src/stores/prompt-service';

const analytics = getAnalytics();

const props = defineProps<{
  prompt: PromptServiceResponse;
}>();
const promptServiceStore = usePromptServiceStore();

const isEmpty = Object.keys(props.prompt.modelParameters || {}).length === 0;

const modelSettings = ref(isEmpty ? {...userSettings.value.previewSettings[props.prompt.model]} : (props.prompt.modelParameters || {}));

const model = computed(() => props.prompt.model);

const reset = async () => {
  const settings = userSettings.value.previewSettings[model.value];
  await update(settings);
  modelSettings.value = { ...settings };
};

const update = async (settings: any) => {
  await promptServiceStore.updatePromptService({
    id: props.prompt._id,
    modelParameters: settings,
  });
  logEvent(analytics, 'PP_service_update_model_settings');
};

watch(modelSettings, (value) => {
  update(value);
}, {deep: true});
</script>
