<template>
  <div class="col-12 col-sm-6 col-md-4 col-lg-3">
    <q-card flat bordered no-caps v-ripple class="text-weight-light cursor-pointer q-hoverable non-selectable q-ma-sm" @click="clickCallback(prompt)">
                <span class="q-focus-helper"></span>

      <q-card-section>
        <q-item>
          <q-item-section avatar class="items-center">
            <q-icon :name="supportedModels().find(model => model.name === prompt.targetModel).icon" class="q-mr-xs"/>
            <q-tooltip>{{ $t(prompt.targetModel) }}</q-tooltip>
          </q-item-section>
          <q-item-section>
            <q-item-label lines="3">
              {{ prompt.prompt }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-card-section>
    </q-card>
  </div>
</template>

<script lang="ts">
import {PropType} from 'vue';
import {PromptRequestType, supportedModels} from 'stores/prompts';
import {defineComponent} from "vue";

export default defineComponent({
  name: 'ExampleCardComponent',
  methods: {
    supportedModels() {
      return supportedModels
    }
  },
  props: {
    prompt: {
      type: Object as PropType<PromptRequestType>,
    }
    ,
    clickCallback: {
      type: Function as PropType<(item: any) => void>,
    }
  }

})
</script>
