<template>
  <q-chip size="xs" outline :label="$t(`${badgeType}_badge`)">
    <q-tooltip>
      {{ $t(`${badgeType}_badge_description`) }}
    </q-tooltip>
  </q-chip>
</template>
<script lang="ts" setup>

import {defineProps, ref} from 'vue';


const props = defineProps({
  badgeType: {
    type: String,
    required: true
  },
})
</script>
