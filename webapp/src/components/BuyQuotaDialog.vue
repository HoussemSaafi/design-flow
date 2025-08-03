<template>
  <q-dialog>
    <q-card>
      <q-card-section>
        <div class="text-h6">{{ $t('service_quota_v2') }}</div>
      </q-card-section>
      <q-separator/>
      <q-card-section class="q-gutter-sm q-mb-xl" style="min-width: 300px" >
        <q-input :label="$t('current_quota')" readonly :model-value="prompt.quota">
        </q-input>
        <q-input :label="$t('credits_to_quota')" type="number" v-model="creditsAmount" bottom-slots :suffix="`${$t('credits')} = ${factor*creditsAmount} ${$t('service_quota_v2')}`" :rules = "[val => val >= 0 && val < creditData.remaining || $t('invalid_amount')]" >
          <template v-slot:hint>
            <div>
              <span>{{ $t('buy_quota_hint', { credit: creditData.remaining, factor: factor }) }}</span>
              <q-btn
                flat
                dense
                size="sm"
                :label="$t('convert_all_credits_to_quota')"
                color="negative"
                @click="creditsAmount = creditData.remaining"
              />
            </div>
          </template>
        </q-input>
      </q-card-section>
      <q-separator />
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup />
        <q-btn
          flat
          :label="$t('confirm')"
          color="primary"
          :disable="!creditsAmount"
          v-close-popup
          @click="confirm" :loading="promptServiceStore.updatingPromptServices[prompt._id]"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, toRefs, computed } from 'vue';
import { usePromptServiceStore } from 'stores/prompt-service';
import { userSettings, useUserStore } from 'stores/user-store';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { storeToRefs } from 'pinia';

const userStore = useUserStore();
const { credit: creditData } = storeToRefs(userStore);

const analytics = getAnalytics();
const promptServiceStore = usePromptServiceStore();
const creditsAmount = ref<number>(0);
const factor = computed(() => {
  if (creditData.value.memberLevel === 1) {
    return 20;
  } else if (creditData.value.memberLevel === 2) {
    return 30;
  } else if (
    (creditData.value.memberLevel || 0) >= 3
  ) {
    return 50;
  } else {
    return 10;
  }
});

const props = defineProps<{
  prompt: PromptServiceResponse,
}>();

const { prompt } = toRefs(props);

async function confirm() {
  if (!creditsAmount.value) {
    return;
  }
  await promptServiceStore.convertCreditsToQuota(props.prompt._id, creditsAmount.value);
  logEvent(analytics, 'PP_service_convert_credits_to_quota');
  userStore.loadCredits();
}

</script>
