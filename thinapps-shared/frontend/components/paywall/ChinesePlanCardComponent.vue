<template>
  <div class="col-12 col-sm-6 col-md-5 col-lg-3 q-pa-sm">
  <q-card flat bordered :style="style" class="column self-stretch full-height  q-px-xs">
    <q-card-section class="q-px-sm">
      <q-badge color="negative" floating v-if="plan.discount < 1" text-color="white">
        <q-icon name="fa-solid fa-fire" class="q-mr-xs" />
        {{ t("discount") }}
      </q-badge>
      <q-badge color="secondary" floating v-else-if="plan.mostPopular" text-color="black">
        <q-icon name="whatshot" class="q-mr-xs" />
        {{ t("most_popular_2") }}
      </q-badge>
      <div class="row items-baseline">
        <div class="text-h4 q-mt-sm q-mb-xs q-mr-sm">
          <span v-if="plan.discount < 1" class="q-pl-xs">¥{{ (plan.price * plan.discount).toFixed(0) }}</span>
          <span :class="plan.discount < 1 ? 'line-through text-subtitle1' : 'q-pl-xs'">¥{{ plan.price }}</span>
        </div>
      </div>

      <div class="text-h6 q-mt-sm q-mb-xs">{{ plan.credits }}
        {{ t('credits') }}
        <div class="text-caption">~¥{{ ((plan.price * plan.discount) / plan.credits).toFixed(2) }}
          {{ t('per_prompt') }}
        </div>
      </div>

        <q-separator class="q-mt-md" />
        <div class="text-caption q-mt-sm q-mb-xs">
        {{ plan.explainText }}
        </div>
        <q-list class="q-mt-md">
          <q-item class="q-px-none" dense v-for="feature in plan.featureItems" :key="feature">
            <q-item-section avatar class="q-pr-none" style="min-width: 40px">
              <q-icon name="task_alt" />
            </q-item-section>
            <q-item-section>{{ feature }}</q-item-section>
          </q-item>
        </q-list>
    </q-card-section>

    <q-card-actions vertical align="center" v-if="creditData" class="q-mt-auto">
      <q-btn
        class="q-my-md full-width"
        color="secondary"
        text-color="black"
        unelevated
        dense
        padding="md"
        size="0.8rem"
        :icon="'add_shopping_cart'"
        :label="t('buy_now')" :disable="buyinProcess === plan.oneTimePriceName"
        @click="buyCredits(plan.oneTimePriceName)">
      </q-btn>
    </q-card-actions>

    <q-inner-loading :label="t('wait_wechat_pay')"
      :showing="buyinProcess === plan.oneTimePriceName || buyinProcess === plan.monthlyPriceName || buyinProcess === plan.yearlyPriceName || buyinProcess === plan.quarterlyPriceName"
      class="non-selectable lock-blur q-px-md">
    </q-inner-loading>
  </q-card>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

defineProps<{
  creditData?: object;
  plan: { [key: string]: any };
  isActive: boolean;
  buyinProcess: string;
  style: object;
}>();
const emit = defineEmits<{
  (e: 'manageSubscription', priceName: string): void;
  (e: 'buyCredits', priceName: string): void;
}>();


function buyCredits(priceName: string) {
  emit('buyCredits', priceName);
}

</script>

<style lang="scss" scoped>
  .line-through {
    text-decoration: line-through;
    margin-left: 0.5rem;
  }
  </style>
