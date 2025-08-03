import dayjs from 'dayjs';
import { onBeforeUnmount, onMounted, ref } from 'vue';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useDaily(callback?: (...args: any[]) => any) {
  const dailyDate = ref(new Date());

  let dailyRefreshInterval: null | number = null;
  const stopDailyRefresh = () => {
    if (dailyRefreshInterval) {
      clearInterval(dailyRefreshInterval);
      dailyRefreshInterval = null;
    }
  };

  const startDailyRefresh = () => {
    stopDailyRefresh();
    const now = dayjs(dailyDate.value);
    const nextDay = now.add(1, 'day').set('hour', 0).set('minute', 0).set('second', 0).set('millisecond', 0);
    const timeout = nextDay.diff(now, 'millisecond');

    dailyRefreshInterval = window.setTimeout(() => {
      if (callback) {
        callback();
      }
      dailyDate.value = nextDay.toDate();
      startDailyRefresh();
    }, timeout);
  };

  onMounted(() => {
    startDailyRefresh();
  });

  onBeforeUnmount(() => {
    stopDailyRefresh();
  });

  return {
    dailyDate,
  }
}
