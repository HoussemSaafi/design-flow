import { onMounted, onUnmounted, Ref, ref, WatchStopHandle } from 'vue';

/**
 * This composable is used to create a watcher that will be stopped when the component is unmounted
 * and restarted when the component is activated.
 * @param watcherFactory
 * @returns
 */
export function useContinuableWatcher(watcherFactory: () => WatchStopHandle): { watchStopHandle: Ref<WatchStopHandle | null>; } {
  const watchStopHandle = ref<WatchStopHandle | null>(null);

  onMounted(() => {
    if (watchStopHandle.value) {
      watchStopHandle.value();
    }
    watchStopHandle.value = watcherFactory();
  });

  onUnmounted(() => {
    watchStopHandle.value?.();
  });

  return {
    watchStopHandle,
  };
}
