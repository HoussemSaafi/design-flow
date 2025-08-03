<template>
  <q-chat-message class="q-pt-md non-selectable text-grey-6" :label="formatAsCalendarDate(date ? new Date(date) : new Date())"></q-chat-message>
</template>

<script setup lang="ts">
import { formatAsCalendarDate } from 'src/utils/date';

defineProps<{date?: string;}>()
</script>
