<template>
  <q-card flat bordered :key="item.id" class="carousel-item q-ma-sm items-stretch cursor-pointer q-hoverable" @click="emit('onClick', item)">
    <span class="q-focus-helper"></span>
    <q-card-section class="q-pa-lg">
      <q-item>
        <q-item-section avatar>
          <q-icon :name="supportedModels.find(model => model.name === item.targetModel).icon"
                  class="text-grey-10 q-mr-sm"/>
        </q-item-section>
        <q-item-section>
          <q-item-label overline>
            {{ $t("original_prompt") }}
          </q-item-label>
          <q-item-label lines="3">
            {{ item.prompt }}
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-card-section>
    <q-card-section :id="item.id" class="text-msg-bubble q-py-sm q-px-md carousel-item-content">
      <q-item>
        <q-item-section class="text-black">
          <q-item-label overline class="text-grey-8">
            {{ $t("optimized_prompt") }}
          </q-item-label>
          <q-item-label lines="3">
            {{ item.promptOptimized }}
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">

import {supportedModels} from 'stores/prompts';

defineProps<{
  item: any,
}>();

const emit = defineEmits(['onClick']);

</script>
