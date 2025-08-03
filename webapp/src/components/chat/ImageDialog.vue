<template>
  <q-dialog ref="dialogRef">
    <q-img :src="imageSrc"/>
  </q-dialog>
</template>

<script lang="ts" setup>
import { useDialogPluginComponent } from 'quasar';

defineProps({
  imageSrc: String,
});

const { dialogRef } = useDialogPluginComponent();

</script>
