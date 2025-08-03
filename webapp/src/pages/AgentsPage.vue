<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`" v-if="featureToggle['agentsPage']">
    <q-banner dense inline-actions rounded class="bg-negative text-dark" v-if="credit.remaining! <= 3">
      <template v-slot:avatar>
        <q-icon name="monetization_on"/>
      </template>
      {{ t("you_have") }} {{ credit.remaining }} {{ t("you_have2") }}
      <template v-slot:action>
        <q-btn flat :label="t('buy_more')" to="/billing"/>
      </template>
    </q-banner>
    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("agent") }}
        <badge-component badge-type="general"/>
      </div>
      {{ $t("agent_description") }}
    </q-card-section>
    <q-btn-group flat class="q-mb-md">
      <q-btn
        icon="note_add"
        flat
        color="primary"
        :label="$t('new_simulation')"
        @click="() => 'clicked'" padding="lg"
        disable
      >
      </q-btn>
    </q-btn-group>
    <EnvironmentComponent />
  </q-page>
</template>
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useUserStore } from 'stores/user-store';
import featureToggle from '../featureToggle';
import EnvironmentComponent from '../components/agents/EnvironmentComponent.vue'
import { storeToRefs } from 'pinia';

const userStore = useUserStore()
const { credit } = storeToRefs(userStore)
const { t } = useI18n({useScope: 'global'})
</script>
