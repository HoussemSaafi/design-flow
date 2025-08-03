<template>
  <div class="row items-start">
    <div v-for="item in tutorialVideos" class="col-6 col-md-4 col-lg-3" :key="item.title">
      <q-card flat bordered class="cursor-pointer non-selectable q-hoverable q-ma-sm"
              v-ripple @click="tutorialStore.openVideo(item)">
        <span class="q-focus-helper"></span>
        <q-card-section class="q-pa-lg">
          <q-img :src="item.image"/>
        </q-card-section>
        <q-card-section style="height: 120px" v-if="!showLess">
          <q-item-label>
            {{ t(item.title) }}
          </q-item-label>
          <q-item-label caption lines="2" :class="$q.dark.isActive ? 'text-grey-3' : 'text-grey-8'">
            {{ t(item.description) }}
          </q-item-label>
        </q-card-section>
        <q-card-section style="height: 100px" v-else>
          {{ t(item.title) }}
        </q-card-section>
      </q-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import { useTutorialStore } from 'src/stores/tutorial';
import { storeToRefs } from 'pinia';

const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const tutorialStore = useTutorialStore();
const { videos: tutorialVideos } = storeToRefs(tutorialStore);
defineProps({
  showLess: {
    type: Boolean,
    default: false,
  }
});
</script>
