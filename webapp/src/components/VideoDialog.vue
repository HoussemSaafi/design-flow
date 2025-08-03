<template>
  <q-dialog ref="dialogRef" persistent>
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="o_smart_display" class="q-mr-sm"/>
          {{ $t(title) }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        {{ $t(description) }}
      </q-card-section>
      <q-card-section>
        <video controls style="width: 100%; height: auto" class="rounded-borders" autoplay muted>
          <source :src="videoSrc"
                  type="video/mp4">
          {{ $t('video_not_supported') }}
        </video>
      </q-card-section>
      <q-card-actions align="right" class="text-primary">
        <q-btn flat :label="$t('ok')" class="text-bold" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import {defineProps} from "vue";
import {useDialogPluginComponent} from "quasar";

const props = defineProps({
  videoSrc: String,
  title: String,
  description: String,
});

const emits = [
  // REQUIRED; need to specify some events that your
  // component will emit through useDialogPluginComponent()
  ...useDialogPluginComponent.emits
];

const {dialogRef, onDialogHide, onDialogOK, onDialogCancel} = useDialogPluginComponent();

</script>
