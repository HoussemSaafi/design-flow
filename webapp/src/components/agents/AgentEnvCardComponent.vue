<template>
  <transition
    appear
    enter-active-class="animated zoomIn"
    leave-active-class="animated zoomOut"
  >
    <q-card
      flat
      bordered
      class="agent-card-wrapper"
    >
      <q-card-section>
        <div class="text-h6">{{ name }}</div>
        <div class="text-caption">{{ description }}</div>
      </q-card-section>
      <q-separator />
    </q-card>
  </transition>
</template>

<script setup lang="ts">


defineProps({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    require: true
  }
});
</script>
