<template>
  <q-stepper-navigation>
    <q-list separator>
      <q-item v-for="action in actions.filter(a=> a.vIf())" :key="action.label" @click="action.handler"
              :clickable="!disabled"
              :v-ripple="!disabled"
              :disable="disabled"
              active-class="bg-primary text-white active-caption"
              :active="selectAction===action.label"
      >
        <q-item-section avatar v-if="action.icon">
          <q-icon
            :name="action.icon === 'jinachat_custom_icon' ?
            $q.dark.isActive ? 'img:JinaChatWhite.svg' : 'img:JinaChatBlack.svg'
            : action.icon"
          />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ $t(action.label + '_feature') }}</q-item-label>
          <q-item-label caption>{{ $t(action.label + '_description') }}</q-item-label>
        </q-item-section>
        <template v-if="action.label==='optimize_prompt'">
          <q-separator vertical/>
          <q-item-section side @click.stop class="q-mx-md">
            <q-select
              v-model="targetLanguage"
              :model-value="defaultTargetLanguage"
              :options="languageMap"
              :label="$t('targetLaguageShort')"
              emit-value
              map-options
              borderless
              use-chips
              @update:modelValue="$emit('updateTargetLanguage', targetLanguage)"
            >
              <template v-slot:selected-item="scope">
                <q-chip
                  removable
                  dense
                  @remove="scope.removeAtIndex(scope.index)"
                  :tabindex="scope.tabindex"
                  class="q-ma-none"
                  v-if="scope.opt.label"
                >
                  <q-avatar icon="toll" v-if="scope.opt.label !== 'English'"/>
                  {{ scope.opt.label }}
                  <q-tooltip>{{ $t('language_code_is') }} "{{ scope.opt.value }}"</q-tooltip>
                </q-chip>
              </template>
            </q-select>
            <q-tooltip anchor="top middle" self="bottom middle">
              {{ t('targetLanguage') }}
            </q-tooltip>
          </q-item-section>
          <q-separator vertical/>
          <q-item-section side @click.stop class="q-mx-md">
            <q-input
              dense
              v-model="resultCount"
              type="number"
              min="1"
              max="4"
              :model-value="defaultResultCount"
              style="width: 80px"
              :label="$t('resultCount_feature_short')"
              :rules="[val => 5 > val > 0 || $t('resultCount_val_error')]"
              @update:modelValue="$emit('updateResultCount', resultCount)"
              hide-bottom-space
            />
            <q-tooltip anchor="top middle" self="bottom middle">
              {{ t('resultCount_feature') }}
            </q-tooltip>
          </q-item-section>
        </template>
        <q-item-section side top v-if="action.selectModel">
          <q-item-label caption>{{ $t(action.selectModel) }}</q-item-label>
          <q-icon :name="supportedModels.find(model => model.name === action.selectModel)?.icon"/>
        </q-item-section>
      </q-item>
    </q-list>
  </q-stepper-navigation>
</template>
<script setup lang="ts">
import {PropType, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {supportedModels} from 'stores/prompts';
import {languageMap} from 'stores/common';
import { useQuasar } from 'quasar';

const {t} = useI18n({useScope: 'global'})
const $q = useQuasar();


type Action = {
  label: string
  icon: string
  handler: () => void
}

const props = defineProps({
  actions: {
    type: Array as PropType<Action[]>,
    required: true
  },
  disabled: {
    type: Boolean,
    default: false
  },
  selectAction: {
    type: String,
    default: ''
  },
  defaultTargetLanguage: {
    type: String,
    default: 'en'
  },
  defaultResultCount: {
    type: Number,
    default: 2
  }
})

const resultCount = ref(props.defaultResultCount);
const targetLanguage = ref('en');
</script>

<style lang="scss">
.active-caption {
  .q-item__label--caption {
    color: rgba(255, 255, 255, 0.8);
  }
}


</style>
