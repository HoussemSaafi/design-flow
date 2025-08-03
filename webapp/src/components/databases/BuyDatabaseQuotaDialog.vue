<template>
  <q-dialog>
    <q-card>
      <q-card-section>
        <div class="text-h6">{{ $t('service_quota_v2') }}</div>
      </q-card-section>
      <q-separator/>
      <q-card-section class="q-gutter-sm q-mb-xl" style="min-width: 300px" >
        <q-input :label="$t('current_quota')" readonly :model-value="database.quota">
        </q-input>
        <q-input
          :label="$t('credits_to_quota')"
          type="number"
          v-model="creditsAmount"
          bottom-slots :suffix="`${$t('credits')} = ${factor*creditsAmount} ${$t('service_quota_v2')}`"
          :rules = "[val => val >= 0 && (creditData.remaining && val < creditData.remaining ) || $t('invalid_amount')]"
        >
          <template v-slot:hint>
            <div>
              <span>{{ $t('buy_quota_hint', { credit: creditData.remaining, factor: factor }) }}</span>
              <q-btn
                flat
                dense
                size="sm"
                :label="$t('convert_all_credits_to_quota')"
                color="negative"
                @click="creditsAmount = creditData.remaining || 0"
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
          @click="confirm"
          :loading="databaseStore.updatingDatabases[database._id]"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, toRefs, computed } from 'vue';
import { useDatabaseStore } from 'stores/database';
import { useUserStore, userSettings } from 'stores/user-store';
import { DatabaseResponse } from 'src/types/database';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { storeToRefs } from 'pinia';

const userStore = useUserStore();
const { credit: creditData } = storeToRefs(userStore);

const analytics = getAnalytics();
const databaseStore = useDatabaseStore();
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
  database: DatabaseResponse,
}>();

const { database } = toRefs(props);

console.log('database', database)

async function confirm() {
  if (!creditsAmount.value) {
    return;
  }
  await databaseStore.convertCreditsToQuota(props.database._id, creditsAmount.value);
  logEvent(analytics, 'PP_database_convert_credits_to_quota');
  userStore.loadCredits();
}

</script>
