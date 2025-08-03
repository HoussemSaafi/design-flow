<template>
  <q-stepper-navigation>
    <div>
      <q-list class="row q-gutter-sm" v-for="modality of ['text', 'image']" :key="modality">
        <q-item-label header class="text-overline col-12 q-ma-none">{{ $t(`${modality}_models`) }}</q-item-label>
        <q-card flat v-for="m in supportedModels.filter(model => model.modality === modality)" :key="m.name"
                class="col-5 col-md-3 col-lg-2 cursor-pointer non-selectable q-hoverable"
                :bordered="selectModel===m.name"
                :v-ripple="!disabled"
                @click="()=>disabled?null:handler(m.name)"
        >
          <span class="q-focus-helper"></span>
          <q-item :disable="disabled" :class="$q.screen.lt.sm ? 'column items-center' : 'row'">
            <q-item-section avatar>
              <q-avatar :icon="m.icon"/>
            </q-item-section>
            <q-item-section>
              <q-item-label lines="1">
              {{ $t(m.name) }}
              </q-item-label>
            </q-item-section>
            <q-tooltip max-width="200px">{{ $t(m.name + '_description') }}</q-tooltip>
          </q-item>
        </q-card>
      </q-list>
    </div>
  </q-stepper-navigation>
</template>
<script setup lang="ts">
import {supportedModels} from "stores/prompts";
import {PropType} from "vue";

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false
  },
  selectModel: {
    type: String,
    default: ''
  },
  handler: {
    type: Function as PropType<(modelName: string) => void>,
  }
})
</script>

<style lang="scss">
.active-caption {
  .q-item__label--caption {
    color: rgba(255, 255, 255, 0.8);
  }
}


</style>
