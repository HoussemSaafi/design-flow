<template>
  <q-card-section  :class="$q.screen.lt.sm ? 'column' : 'row'" horizontal>
    <q-date
      :model-value="checkedInDays"
      multiple
      :events="eventsFn"
      flat
      readonly
      :minimal="isMinimal"
    />
    <q-card-section>
      <q-list>
        <q-item v-for="rw in rewardsExplain" :key="rw.name">
          <q-item-section avatar>
            <q-avatar :size="rw.size" font-size="10px" color="secondary" text-color="black" icon="toll">
              ×{{ booster * rw.amount }}
            </q-avatar>

          </q-item-section>
          <q-item-section>
            {{ $t(rw.name) }}
          </q-item-section>
        </q-item>
      </q-list>
    </q-card-section>
  </q-card-section>
</template>

<script setup lang="ts">
import {PropType, ref} from "vue";
import {useQuasar} from "quasar";
import {useUserStore} from "../stores/user-store";
import { storeToRefs } from 'pinia';

const $q = useQuasar();
const userStore = useUserStore();
const { booster } = storeToRefs(userStore);

defineProps({
  checkedInDays: {
    type: Array as PropType<Date[]>,
    required: true
  },
  isMinimal: {
    type: Boolean,
    default: false
  }
});

function eventsFn(dateStr) {
  const date = new Date(dateStr);
  const cond1 = date.getDay() === 0;  // server has to check whether the last 7 days are checked in
  const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const cond2 = nextDay.getMonth() !== date.getMonth();  // server has to check whether the whole month is checked in
  return cond1 || cond2
}

const rewardsExplain = ref([{
  name: 'daily_checkin_reward',
  amount: 1,
  size: 'sm'
},
  {
    name: 'week_checkin_reward',
    amount: 7,
    size: 'md'
  },
  {
    name: 'month_checkin_reward',
    amount: 30,
    size: 'lg'
  }])
</script>
