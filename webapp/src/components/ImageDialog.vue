<template>
  <q-dialog ref="dialogRef">
    <q-img :src="imageSrc"/>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps} from "vue";
import {useDialogPluginComponent} from "quasar";

const props = defineProps({
  imageSrc: String,
});

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const {dialogRef, onDialogHide, onDialogOK, onDialogCancel} = useDialogPluginComponent();

</script>
