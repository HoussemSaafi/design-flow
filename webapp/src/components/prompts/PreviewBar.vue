<template>
  <q-bar class="bg-transparent">
    <div style="font-size: .5em">{{
        title
      }}
    </div>
    <q-space/>
    <q-btn dense flat :icon="maxOn? 'unfold_less': 'unfold_more'" size="xs" @click="$emit('maxPreview');maxOn=!maxOn"/>
    <q-btn dense flat icon="close" size="xs" @click="$emit('closePreview')"/>
  </q-bar>
</template>

<script setup lang="ts">

import {ref} from 'vue';

const maxOn = ref(false);
defineEmits(['closePreview', 'maxPreview'])

defineProps({
  title: {
    type: String,
    default: '',
  },
});

</script>

<style>

.no-grow {
  flex: 0 1 auto
}
</style>
