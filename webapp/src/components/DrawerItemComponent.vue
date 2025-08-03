<template>
  <q-item
    :to="item.path"
    active-class="active-item"
    clickable v-ripple>
    <q-item-section avatar>
      <q-icon :name="`${item.meta.icon}`" color="info">
        <q-badge
          class="q-badge-notification"
          v-if="(item.path === '/billing' && (!isSubscriber && userSettings.couponExpiresAt && new Date(userSettings.couponExpiresAt * 1000).getTime() > Date.now()) && !isBusyBilling)"
          rounded floating
          color="secondary"
          text-color="black">
          <q-icon name="priority_high"/>
        </q-badge>
        <q-badge
          class="q-badge-notification"
          align="bottom"
          transparent
          v-if="(item.path==='/prompts' && (isBusyPrompts || hasWorkingPrompts)) ||
          (item.path==='/billing' && isBusyBilling) ||
          (item.path==='/functions' && isBusyFunctions) ||
          (item.path==='/arena' && isBusyArena) ||
          (item.path==='/services' && isBusyServices) ||
          (item.path==='/streamline' && isBusyStreamline) ||
          (item.path==='/databases' && isBusyDatabase)"
          rounded floating>
          <q-spinner size="1em"/>
        </q-badge>
      </q-icon>
    </q-item-section>
    <q-item-section>
      <q-item-label lines="1">
        {{ $t(item.meta.title) }}
      </q-item-label>
    </q-item-section>
    <q-item-section side v-if="userSettings.unreadNewFeatures.includes(item.name)">
      <q-badge :label="$t('new')"/>
    </q-item-section>
  </q-item>
</template>
<script lang="ts" setup>
import {
  isBusyArena,
  isBusyBilling, isBusyDatabase, isBusyFunctions,
  isBusyPrompts,
  isBusyServices,
  isBusyStreamline,
  userSettings,
  useUserStore
} from 'stores/user-store';
import {computed} from 'vue';
import {PromptUIType} from 'stores/prompts';
import { storeToRefs } from 'pinia';

const userStore = useUserStore();
const { isSubscriber } = storeToRefs(userStore);

const hasWorkingPrompts = computed(() => userSettings.value.prompts.filter((p: PromptUIType) => !p.promptOptimized && !p.error).length > 0);

defineProps({
  item: {
    type: Object,
    required: true
  }
});
</script>
<style lang="scss">
.q-badge-notification {
  padding: 0;
}

.active-item.q-item--dark {

  color: $dark-primary;

  .q-item__section--avatar {
    color: $dark-primary;

    .q-icon {
      color: $dark-primary !important;
    }
  }
}


.active-item {
  color: $primary;

  .q-item__section--avatar {
    color: $primary;

    .q-icon {
      color: $primary !important;
    }
  }
}
</style>
