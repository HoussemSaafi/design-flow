<template>
  <q-dialog :model-value="true" persistent>
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="calendar_month" class="q-mr-sm"/>
          {{ $t("check_in") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section>
        <div class="row justify-center"><q-icon name="generating_tokens" color="primary" size="xl"></q-icon></div>
        <div class="text-subtitle2 q-mb-sm row justify-center text-primary">{{ `${$t("you_just_earned")} ${todayBonus} ${$t("credits")}!` }}</div>
      </q-card-section>
      <q-card-section>
        <div class="text-subtitle q-mb-sm">{{ $t("check_in_reward_description") }}</div>
      </q-card-section>

      <check-in-calendar :checked-in-days="checkedInDays" :is-minimal="true"/>
      <q-card-actions align="right">
        <q-btn flat :label="$t('to_billing')" to="billing"/>
        <q-btn flat :label="$t('ok')" color="primary" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { PropType } from 'vue';
import CheckInCalendar from 'components/CheckInCalendar.vue';
import { useUserStore } from 'src/stores/user-store';
import { storeToRefs } from 'pinia';

const userStore = useUserStore();
const { todayBonus } = storeToRefs(userStore);

defineProps({
  checkedInDays: {
    type: Array as PropType<Date[]>,
    required: true
  },
});


</script>
