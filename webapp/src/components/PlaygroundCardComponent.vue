<template>
  <transition
    appear
    enter-active-class="animated zoomIn"
    leave-active-class="animated zoomOut"
  >
    <q-card
      :id="`thread-${thread.id || thread.prompt}`" flat bordered
      class="decision-card">
      <q-linear-progress :value="thread.progress" size="xs" v-if="thread.progress > 0"
                         :color="thread.error? 'negative': 'primary'"/>
      <q-expansion-item
        :group=somegroup
        default-opened
      >
        <template v-slot:header>
          <q-item-section avatar>
            <q-icon :name="supportedModels.find(model => model.name === thread.targetModel).icon">
              <q-badge
                class="q-badge-notification"
                align="bottom"
                transparent
                v-if="thread.isBusy"
                rounded floating>
                <q-spinner size="1em"/>
              </q-badge>
            </q-icon>
          </q-item-section>

          <q-item-section>
            <q-item-label>
              {{ $t(supportedModels.find(model => model.name === thread.targetModel).name) }}
            </q-item-label>
            <q-item-label caption>
              {{ thread.timeElapsed ? `${$t('finished_in')} ${thread.timeElapsed} ${$t('seconds')}` : null }}
            </q-item-label>
          </q-item-section>
        </template>
        <q-card>
          <q-card-section>
            <div>
                <text-preview-component
                  :user-input="thread.promptOptimized || thread.prompt"
                  v-if="supportedModels.find(model => model.name === thread.targetModel).modality === 'text'"
                  :model-output="thread.previewResults?.after"
                  :model-name="thread.targetModel"
                  :timeElapsed="thread.timeElapsed"
                  :show-model-avatar="true"
                  :error="thread.error"
                  :stream="!thread.previewResults?.after"
                  :stream-messages="thread.previewResults?.afterStream"
                />

              <div v-else-if="supportedModels.find(model => model.name === thread.targetModel).modality === 'image'" >
                <image-preview-component
                  :user-input="thread.promptOptimized || thread.prompt"
                  :model-output="thread.previewResults?.after"
                  :model-name="thread.targetModel"
                  :timeElapsed="thread.timeElapsed"
                  :show-model-avatar="true"
                  :is-busy="thread.previewResults?.afterLoading || thread.isBusy"
                  :error="thread.error"
                />
                <q-tooltip anchor="top middle" self="bottom middle" max-width="50vw">
                  {{ thread.promptOptimized || thread.prompt }}
                </q-tooltip>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </q-expansion-item>
      <q-card-section class="q-pa-none">
        <q-list>
          <q-expansion-item
            :group=somegroup
            icon="tune"
            dense
            :label="`${t(thread.targetModel)} ${t('advanced_settings_in_preview')}`"
          >
            <q-card>
              <q-card-section>
                <q-list>
                  <q-item>
                    <q-item-section>
                      <q-btn flat :label="$t('reset_to_default')" icon="restart_alt" text-color="negative"
                             @click="Object.assign(userSettings.previewSettings[thread.targetModel], defaultUserSettings.previewSettings[thread.targetModel])">
                        <q-tooltip>
                          {{ $t("reset_to_default_explain") }}
                        </q-tooltip>
                      </q-btn>
                    </q-item-section>
                  </q-item>
                  <q-item v-for="(iitem, ikey) in defaultUserSettings.previewSettings[thread.targetModel]" :key="iitem">
                    <q-item-section>
                      <q-item-label>
                        <q-badge color="primary"><code>{{ ikey }}</code></q-badge>
                      </q-item-label>

                      <q-item-label caption>{{ $t(`${ikey}_description`) }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-input
                        v-if="ikey==='size' || ikey==='image_quality'"
                        v-model="userSettings.previewSettings[thread.targetModel][ikey]"
                        type="text"
                      />
                      <q-input
                        v-else
                        v-model.number="userSettings.previewSettings[thread.targetModel][ikey]"
                        type="number"
                      />
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-card-section>
            </q-card>
          </q-expansion-item>
        </q-list>

      </q-card-section>


    </q-card>
  </transition>

</template>
<script lang="ts" setup>
import {
  PromptUIType,
  supportedModels,
} from 'stores/prompts';

import {useI18n} from 'vue-i18n';
import {PropType, ref} from 'vue';
import {functions} from 'src/fb';
import {httpsCallable} from 'firebase/functions';
import {defaultUserSettings, saveUserSettings, userSettings} from 'stores/user-store';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useQuasar} from 'quasar';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';


const analytics = getAnalytics();
const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const props = defineProps({
  thread: {
    type: Object as PropType<PromptUIType>,
    required: true,
    mutable: true,
  },
  withToolbar: {
    type: Boolean,
    default: true,
  }
});

const emit = defineEmits<{
  (e: 'update', value: PromptUIType): void
}>()

const somegroup = ref(Math.random().toString(36).substring(7));

const shareActions = ref([
  {
    'color': 'twitter',
    'icon': 'fab fa-twitter',
    'label': 'Twitter',
    'id': 'twitter',
  },
  {
    'color': 'facebook',
    'icon': 'fab fa-facebook',
    'label': 'Facebook',
    'id': 'facebook',
  },
  {
    'color': 'linkedin',
    'icon': 'fab fa-linkedin',
    'label': 'LinkedIn',
    'id': 'linkedin',
  },
  {
    'color': 'reddit',
    'icon': 'fab fa-reddit',
    'label': 'Reddit',
    'id': 'reddit',
  },
  {
    'color': 'telegram',
    'icon': 'fab fa-telegram',
    'label': 'Telegram',
    'id': 'telegram',
  },
  {
    'color': 'whatsapp',
    'icon': 'fab fa-whatsapp',
    'label': 'WhatsApp',
    'id': 'whatsapp',
  },
  {
    'color': 'primary',
    'icon': 'fas fa-envelope',
    'label': t('email'),
    'id': 'email',
  },
  {
    'icon': 'link',
    'label': t('copy_as_link'),
    'id': 'copy_as_link',
  },
  {
    'icon': 'edit_note',
    'label': t('copy_as_txt'),
    'id': 'copy_as_txt',
  }
])

if ($q.platform.is.mobile) {
  shareActions.value.push({
    'icon': $q.platform.is.ios ? 'ios_share' : 'share',
    'label': t('native_share'),
    'id': 'native_share',
  },)
}


</script>
