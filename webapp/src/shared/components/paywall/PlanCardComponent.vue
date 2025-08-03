<template>
  <div class="col-12 col-sm-6 col-md-5 col-lg-3 q-pa-sm ">
    <q-card
        class="column self-stretch full-height q-px-xs"
        :class="{ 'text-white': plan.creditsPerMonth === Infinity }"
        flat
        bordered
        :style="style"
    >
      <q-card-section class="column self-stretch q-px-sm">

        <q-badge color="secondary" floating v-if="plan.mostPopular" text-color="black">
          <q-icon name="whatshot" class="q-mr-xs"/>
          {{ t("most_popular_2") }}
        </q-badge>

        <q-card-section>
          <!-- <div class="text-overline">{{ plan.name }}</div> -->
          <q-chip outline :text-color="plan.creditsPerMonth !== Infinity ? '': 'white'" size="md"
                  class="q-mb-md q-px-lg">{{ plan.name }}
          </q-chip>
          <div class="row items-baseline q-mb-sm">
            <template v-if="plan.creditsPerMonth === Infinity">
              <div class="text-h4 q-mt-sm q-mb-xs q-mr-sm" style="font-size:1.6rem">
                {{ t('price_on_request') }}
              </div>
            </template>
            <template v-else>
              <div class="text-h4 q-mt-sm q-mb-xs q-mr-sm">
                ${{plan.price}}
              </div>
              <div v-if="plan.price > 0">{{ t('per_month') }}</div>
            </template>
          </div>

          <div class="text-h6 q-mt-sm q-mb-xs" v-if="plan.creditsPerMonth !== Infinity">{{ plan.creditsPerMonth }}
            {{ t('credits') }}
            <div class="text-caption">~${{ (plan.price / plan.creditsPerMonth).toFixed(2) }}
              {{ t('per_prompt') }}
            </div>
          </div>
          <div class="text-h6 q-mt-sm q-mb-xs" v-else>
            ∞ {{ t('credits') }}
            <div class="text-caption" style="">
              {{ t('only_available_quarterly') }}
            </div>
          </div>
          <q-separator class="q-mt-md"/>
          <div class="text-caption q-mt-sm q-mb-xs">
            {{ plan.explainText }}
          </div>
          <q-list class="q-mt-md">
            <q-item class="q-px-none" dense v-for="feature in plan.featureItems" :key="feature">
              <q-item-section class="q-pr-none" avatar style="min-width: 40px">
                <q-icon name="task_alt"/>
              </q-item-section>
              <q-item-section>{{ feature }}</q-item-section>
            </q-item>
          </q-list>
        </q-card-section>
      </q-card-section>

      <q-card-actions vertical align="center" class="no-wrap q-px-md" v-if="creditData" style="margin-top: auto;"
                      :style="{minHeight: isActive ? '214px' : '300px'}">
        <q-btn v-if="isActive" class="q-my-md q-mb-sm full-width" color="primary" padding="md" unelevated dense
               size="0.8rem"
               :icon="'account_balance_wallet'" :label="t('manage_subscription')"
               :disable="buyinProcess === plan.monthlyPriceName" @click="manageSubscription(plan.monthlyPriceName)">
        </q-btn>
        <div v-else class="full-width" style="margin-top: auto">
          <q-btn v-if="plan.ctaMonthly" class="q-my-md full-width" color="secondary" text-color="black" padding="md"
                 unelevated dense size="0.8rem"
                 :icon="'shopping_cart'" :label="plan.ctaMonthly" :disable="buyinProcess === plan.monthlyPriceName"
                 @click="buyCredits(plan.monthlyPriceName)">
          </q-btn>
          <q-btn v-if="plan.ctaQuarterly" class="q-my-md full-width" color="secondary" text-color="black" padding="md"
                 unelevated dense size="0.8rem"
                 :icon="'shopping_cart'" :label="plan.ctaQuarterly" :disable="buyinProcess === plan.quarterlyPriceName"
                 @click="buyCredits(plan.quarterlyPriceName)">
            <q-badge :label="t('only_available_quarterly')" color="info" text-color="white" floating></q-badge>
          </q-btn>
          <q-btn v-if="plan.ctaYearly" class="q-my-md full-width" padding="md" unelevated outline dense size="0.8rem"
                 :icon="'shopping_cart'" :label="plan.ctaYearly" :disable="buyinProcess === plan.yearlyPriceName"
                 @click="buyCredits(plan.yearlyPriceName)">
            <q-badge :label="t('save_16')" color="primary" text-color="white" floating>
            </q-badge>
          </q-btn>
        </div>
        <div class="hlineText full-width text-grey-6" v-if="plan.ctaOneTime">
          {{ t('or') }}
        </div>
        <q-btn v-if="plan.ctaOneTime" class="q-my-md full-width" padding="md" unelevated dense size="0.8rem" outline
               :icon="'add_shopping_cart'"
               :label="plan.ctaOneTime" :disable="buyinProcess === plan.oneTimePriceName"
               @click="confirmBuyOnce(plan.oneTimePriceName, plan.monthlyPriceName)">
        </q-btn>
        <q-btn v-if="plan.bookCallLink" class="q-my-md full-width" text-color="black" color="white" padding="md"
               unelevated dense size="0.8rem"
               :icon="'video_call'" :label="t('contact_sales')" :disable="buyinProcess === plan.monthlyPriceName"
               :href="plan.bookCallLink" @click="buyCredits(plan.monthlyPriceName)">
        </q-btn>
      </q-card-actions>

      <q-inner-loading :label="t('wait_stripe')"
                       :showing="plan.displayed && (buyinProcess === plan.oneTimePriceName || buyinProcess === plan.monthlyPriceName || buyinProcess === plan.yearlyPriceName || buyinProcess === plan.quarterlyPriceName)"
                       class="non-selectable lock-blur q-px-md">
      </q-inner-loading>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import {useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';

import messages from "./i18n";

const { t } = useI18n({messages});
const $q = useQuasar();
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

function manageSubscription(priceName: string) {
  emit('manageSubscription', priceName);
}

function confirmBuyOnce(priceName: string, priceNameMonthly: string) {
  $q.dialog({
    title: t('enjoy_more_benefits'),
    message: t('enjoy_more_benefits_explain'),
    stackButtons: true,
    persistent: true,
    ok: {
      flat: true,
      color: 'primary',
      noCaps: true,
      label: t('proceed_monthly'),
      icon: 'o_savings',
    },
    cancel: {
      flat: true,
      color: '',
      noCaps: true,
      label: t('proceed_one_time'),
      icon: 'o_arrow_circle_right'
    },
  }).onOk(() => {
    emit('buyCredits', priceNameMonthly);
  }).onCancel(() => {
    emit('buyCredits', priceName);
  }).onDismiss(() => {
    // console.log('I am triggered on both OK and Cancel')
  })
}
</script>
<style lang="scss" scoped>
.hlineText {
  display: flex;
  flex-direction: row;
}

.hlineText:before, .hlineText:after {
  content: "";
  flex: 1 1;
  border-bottom: 1px solid;
  margin: auto;
}

.hlineText:before {
  margin-right: 20px
}

.hlineText:after {
  margin-left: 20px
}
</style>
