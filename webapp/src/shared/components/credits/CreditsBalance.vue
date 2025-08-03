<template>
  <q-card-section>
    <div class="text-h6">{{ t("credits_usage.credits_used") }}</div>
    <div>
      {{ t("credits_usage.you_have") }} <b>{{ creditData.total }}</b>
      {{ t("credits_usage.credits_in_total") }} <b>{{ creditData.remaining }}</b>
      {{ t("credits_usage.credits_left") }}
    </div>
    <q-linear-progress
      rounded
      size="25px"
      :value="(creditData.total - creditData.remaining) / creditData.total"
      :color="'secondary'"
      class="q-mt-md"
    >
      <div class="absolute-full flex flex-center">
        <q-badge
          color="white"
          text-color="accent"
          :label="
            creditData.remaining > 0
              ? `${t('credits_usage.you_have_used')} ${
                  creditData.total - creditData.remaining
                }/${creditData.total} ${t('credits_usage.credits')}`
              : t('credits_usage.you_have_used2')
          "
        />
      </div>
    </q-linear-progress>
    <slot>
      <div class="text-caption text-grey">
        {{ t("credits_usage.cost_per_credit_v3") }}
      </div>
    </slot>
  </q-card-section>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

import { useUserStore } from 'src/stores/user-store';

import messages from "./i18n";
import { storeToRefs } from 'pinia';

const { t } = useI18n({ messages });
const userStore = useUserStore();
const { credit: creditData } = storeToRefs(userStore);
</script>
