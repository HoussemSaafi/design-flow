<template>
  <span v-for="(item, idx) in countdownTimer" :key="item.id">
    <span v-if="item.time > 0">
    {{ item.time }} {{ $t(item.text) }}{{ idx === countdownTimer.length - 1 ? '!' : ' ' }}
    </span>
  </span>
</template>

<script setup lang="ts">
import {onMounted, ref, computed} from 'vue';

const props = defineProps({
  couponEndTime: {
    type: Number || String,
    required: true
  }
});

const couponEndTimeRef = computed(() => {
  if (typeof props.couponEndTime === 'string') {
    return new Date(props.couponEndTime)
  }
  if (typeof props.couponEndTime === 'number') {
    return new Date(props.couponEndTime * 1000)
  }
  return props.couponEndTime;
});

const countdownTimer = ref([
  {id: 0, text: 'Days', time: 1},
  {id: 1, text: 'Hours', time: 1},
  {id: 2, text: 'Minutes', time: 1},
  {id: 3, text: 'Seconds', time: 1}
])
const timeinterval = ref();
const showCoupon = ref((Date.parse(new Date(couponEndTimeRef.value)) - Date.parse(new Date()) >= 0));

function getTimeRemaining() {
  const t = Date.parse(new Date(couponEndTimeRef.value)) - Date.parse(new Date());
  if (t >= 0) {
    countdownTimer.value[3].time = Math.floor(t / 1000 % 60); //seconds
    countdownTimer.value[2].time = Math.floor(t / 1000 / 60 % 60); //minutes
    countdownTimer.value[1].time = Math.floor(t / (1000 * 60 * 60) % 24); //hours
    countdownTimer.value[0].time = Math.floor(t / (1000 * 60 * 60 * 24)); //days
  } else {
    countdownTimer.value[3].time = countdownTimer.value[2].time = countdownTimer.value[1].time = countdownTimer.value[0].time = 0;
  }
}

function updateTimer() {
  if (
    countdownTimer.value[3].time > 0 ||
    countdownTimer.value[2].time > 0 ||
    countdownTimer.value[1].time > 0 ||
    countdownTimer.value[0].time > 0
  ) {
    getTimeRemaining();
  } else {
    clearTimeout(timeinterval.value);
  }
}

onMounted(() => {
  if (showCoupon.value) {
    getTimeRemaining();
    timeinterval.value = setInterval(updateTimer, 1000);
  }
})
</script>
