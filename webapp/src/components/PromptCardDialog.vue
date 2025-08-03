<template>
  <q-dialog ref="dialogRef">
    <card-component :thread="thread"/>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps} from "vue";
import {useDialogPluginComponent} from "quasar";
import CardComponent from "components/CardComponent.vue";

const props = defineProps({
  thread: Object,
});

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const {dialogRef, onDialogHide, onDialogOK, onDialogCancel} = useDialogPluginComponent();

</script>
