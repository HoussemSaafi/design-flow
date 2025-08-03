<template>
  <div class="row q-px-lg q-my-xl q-pb-md non-selectable justify-center" v-if="showTitle">
    <div class="my-font text-h4">
      {{ $t("pricing") }}
    </div>
  </div>
  <div class="row justify-center">
    <template v-if="props.paymentProvider === 'stripe'">
      <PlanCardComponent v-for="(plan, index) in paywallCreditSystem.filter(p => p.displayed)" :key="index"
        :style="{ 'background': getBgc(plan) }" :plan="plan" :credit-data="creditData" :is-active="isActivePlan(plan)"
        :buyin-process="buyinProcess" @buy-credits="buyCredits" @manage-subscription="manageSubscription" />
    </template>
    <template v-else-if="props.paymentProvider === 'weixin'">
      <ChinesePlanCardComponent v-for="(plan, index) in paywallCreditSystem" :key="index"
        :style="{ 'background': getBgc(plan) }" :plan="plan" :credit-data="creditData" :is-active="isActivePlan(plan)"
        :buyin-process="buyinProcess" @buy-credits="buyCreditsByWeChat" />
    </template>

  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { httpsCallable } from 'firebase/functions';
import { auth, functions } from 'src/fb';
import PlanCardComponent from 'src/shared/components/paywall/PlanCardComponent.vue';
import ChinesePlanCardComponent from 'src/shared/components/paywall/ChinesePlanCardComponent.vue';
import WechatPaymentDialog from 'src/shared/components/paywall/WechatPaymentDialog.vue';
import { APIHubble, InvoiceLite, PAYMENT_PROVIDER_TYPE } from 'src/shared/api/hubble';

// connectFunctionsEmulator(functions, 'localhost', 5001);

const { t } = useI18n({ useScope: 'global' })
const analytics = getAnalytics();
const $q = useQuasar();
const props = defineProps({
  showTitle: {
    type: Boolean,
    default: true,
  },
  showFreeTier: {
    type: Boolean,
    default: true,
  },
  creditData: {
    type: Object,
  },
  paymentProvider: {
    type: String,
    default: 'stripe',
  },
});
const buyinProcess = ref('');

const emit = defineEmits(['purchaseAttempt']);

const paywallCreditSystem = computed(() => {
  if (props.paymentProvider === 'stripe') {
    return [
      {
        name: 'Free',
        price: 0,
        oneTimePrice: 0,
        creditsPerMonth: 50,
        explainText: t('free_explain_v2'),
        featureItems: [
          `50 ${t('credits_one_time')}`,
          t('exchange_credit_for_requests', { factor: 10 }),
          `20 ${t('booster_level_hint')}`,
          `${t('DAILY_CHECK_IN_BONUS')}`,

        ],
        oneTimePriceName: 'free',
        monthlyPriceName: 'free',
        displayed: props.showFreeTier,
        mostPopular: false,
      },
      {
        name: 'Lite',
        price: 9.99,
        oneTimePrice: 14.99,
        creditsPerMonth: 200,
        explainText: t('lite_explain'),
        featureItems: [
          `${t('credits_rotated')}`,
          `${t('diversified_optimization')}`,
          `${t('free_template_arena_v2')}`,
          `200 ${t('credits_per_month')}`,
          t('exchange_credit_for_requests', { factor: 20 }),
          `2× ${t('booster_level_hint')}`,
          `2× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access'),
          t('discord_support_v3'),
          t('cancel_at_anytime_v3'),
        ],
        oneTimePriceName: 'lite_one_time',
        monthlyPriceName: 'lite_monthly',
        yearlyPriceName: 'lite_yearly',
        ctaOneTime: t('buy_lite_one_time', { price: '14.99', credits: 200 }),
        ctaMonthly: t('buy_lite_monthly', { price: '9.99' }),
        ctaYearly: t('buy_lite_yearly', { price: '99.99' }),
        displayed: true,
        mostPopular: false,
      },
      {
        name: 'Standard',
        price: 39.99,
        oneTimePrice: 49.99,
        creditsPerMonth: 1000,
        explainText: t('standard_explain'),
        featureItems: [
          `${t('credits_rotated')}`,
          `${t('diversified_optimization')}`,
          `${t('free_template_arena_v2')}`,
          `1000 ${t('credits_per_month')}`,
          t('exchange_credit_for_requests', { factor: 30 }),
          `3× ${t('booster_level_hint')}`,
          `3× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access_v2'),
          t('discord_support_v3'),
          t('cancel_at_anytime_v3'),
        ],
        oneTimePriceName: 'standard_one_time',
        monthlyPriceName: 'standard_monthly',
        yearlyPriceName: 'standard_yearly',
        ctaOneTime: t('buy_standard_one_time', { price: '49.99', credits: 1000 }),
        ctaMonthly: t('buy_standard_monthly', { price: '39.99' }),
        ctaYearly: t('buy_standard_yearly', { price: '399.99' }),
        displayed: true,
        mostPopular: true,
      },
      {
        name: 'Max',
        price: 99.99,
        oneTimePrice: 129.99,
        creditsPerMonth: 5000,
        explainText: t('max_explain_v2'),
        featureItems: [
          `${t('credits_rotated')}`,
          `${t('diversified_optimization')}`,
          `${t('free_template_arena_v2')}`,
          `5000 ${t('credits_per_month')}`,
          t('exchange_credit_for_requests', { factor: 50 }),
          `5× ${t('booster_level_hint')}`,
          `5× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access_v2'),
          t('premium_support_v2'),
          t('cancel_at_anytime_v3'),
        ],
        oneTimePriceName: 'max_one_time',
        monthlyPriceName: 'max_monthly',
        yearlyPriceName: 'max_yearly',
        ctaOneTime: t('buy_max_one_time', { price: '129.99', credits: 5000 }),
        ctaMonthly: t('buy_max_monthly', { price: '99.99' }),
        ctaYearly: t('buy_max_yearly', { price: '999.99' }),
        displayed: true,
        mostPopular: false,
      },
      {
        name: 'Infinite',
        price: 6999.99,
        creditsPerMonth: Infinity,
        explainText: t('infinite_explain'),
        featureItems: [
          t('unlimited_credits'),
          `${t('diversified_optimization')}`,
          t('free_template_arena_v2'),
          t('domain_adoption'),
          t('enterprise_support'),
          t('fast_batch_api_access'),
          t('flexible_payment'),
          t('cancel_at_anytime_v3'),
        ],
        monthlyPriceName: 'unlimited_monthly',
        quarterlyPriceName: 'unlimited_quarterly',
        // ctaQuarterly: t('buy_infinite_monthly'),
        displayed: true,
        mostPopular: false,
        bookCallLink: 'https://meetings-eu1.hubspot.com/yuting-zhang'
      }
    ];
  }

  return [
    {
      price: 68,
      credits: 200,
      oneTimePriceName: 'pp-credits-x200',
      discount: 1,
      explainText: t('lite_explain'),
      mostPopular: true,
      featureItems: [
          t('benefits_effective_for_1_month'),
          `${t('credits_rotated')}`,
          `${t('free_template_arena_v2')}`,
          t('exchange_credit_for_requests', { factor: 20 }),
          `2× ${t('booster_level_hint')}`,
          `2× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access'),
          t('discord_support_v3'),
        ],
    },
    {
      price: 340,
      credits: 1000,
      oneTimePriceName: 'pp-credits-x1000',
      mostPopular: false,
      discount: 0.8,
      explainText: t('standard_explain'),
      featureItems: [
          t('benefits_effective_for_1_month'),
          `${t('credits_rotated')}`,
          `${t('free_template_arena_v2')}`,
          t('exchange_credit_for_requests', { factor: 30 }),
          `3× ${t('booster_level_hint')}`,
          `3× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access_v2'),
          t('discord_support_v3'),
        ],
    },
    {
      price: 1360,
      credits: 5000,
      oneTimePriceName: 'pp-credits-x5000',
      mostPopular: false,
      discount: 0.5,
      explainText: t('max_explain_v2'),
      featureItems: [
          t('benefits_effective_for_1_month'),
          `${t('credits_rotated')}`,
          `${t('free_template_arena_v2')}`,
          t('exchange_credit_for_requests', { factor: 50 }),
          `5× ${t('booster_level_hint')}`,
          `5× ${t('DAILY_CHECK_IN_BONUS')}`,
          t('api_access_v2'),
          t('premium_support_v2'),
        ],
    },
  ]
});


function buyCredits(priceName: string) {
  buyinProcess.value = priceName;

  const buyEventParams = {
    currency: 'USD',
    value: paywallCreditSystem.value.find((tier) => tier.quarterlyPriceName === priceName || tier.monthlyPriceName === priceName || tier.oneTimePriceName === priceName)?.price,
    items: [
      {
        item_id: priceName,
        item_name: priceName,
        item_category: 'credits',
        price: paywallCreditSystem.value.find((tier) => (tier.quarterlyPriceName === priceName || tier.monthlyPriceName === priceName || tier.oneTimePriceName === priceName))?.price,
      }
    ]
  }
  logEvent(analytics, 'add_to_cart', buyEventParams);
  const affiliateId = $q.localStorage.getItem('affiliateId') as string || undefined;
  const fn = httpsCallable<{ priceName: string, origin: string, affiliateId?: string }, { url: string }>(functions, 'createStripeCheckoutSession');
  fn({ priceName, origin: window.location.origin, affiliateId })
    .then((result) => {
      console.log(result, 'result');
      window.location.href = result.data.url;
      logEvent(analytics, 'begin_checkout', buyEventParams);
      emit('purchaseAttempt', props.paymentProvider);
    })
    .catch((error) => {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('error_with_payment'),
        color: 'negative',
        icon: 'error',
      })
      localStorage.removeItem('affiliateId');
    })
    .finally(() => {
      buyinProcess.value = '';
      console.log('buyCredits finally');
    });
}

function buyCreditsByWeChat(priceName: string, priceDisplayName: string) {
  buyinProcess.value = priceName;
  const fn = httpsCallable<{ product: string, productDisplayName: string }, { data: InvoiceLite }>(
    functions, 'ilPurchase'
  );

  async function doTheJob() {
    if (!auth.currentUser) {
      $q.notify({
        message: 'Login required',
        caption: t('error_with_payment'),
        color: 'negative',
        icon: 'error',
      })
      return;
    }
    auth.currentUser.getIdToken()
    const client = new APIHubble();
    const r1 = await fn({ product: priceName, productDisplayName: priceDisplayName });

    const r1Invoice = r1.data.data;
    const invoiceId = r1Invoice._id;
    const buyEventParams = {
      currency: r1Invoice.priceCurrency,
      value: r1Invoice.price / 100,
      items: [
        {
          item_id: r1Invoice.product.identifier,
          item_name: r1Invoice.product.name,
          item_category: r1Invoice.product.type || 'credits',
          price: r1Invoice.price / 100,
        }
      ]
    }
    logEvent(analytics, 'add_to_cart', buyEventParams);

    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error('Login required');
    }
    const r3 = await client.subscribeInvoiceStatus(
      idToken, invoiceId
    );

    const r2 = await client.paySingleInvoice(
      idToken, invoiceId,
      PAYMENT_PROVIDER_TYPE.WXPAY_QR
    );
    // todo: get the real payment url
    buyinProcess.value = '';
    const paymentUrl = r2.parsed.data.code_url;
    const d = $q.dialog({
      component: WechatPaymentDialog,
      componentProps: {
        wechatQrCode: paymentUrl,
        delivering: false,
      }
    });
    let cancelHdl: any = undefined;
    d.onDismiss(() => {
      r3.throw('Cancelled');
      if (cancelHdl) {
        cancelHdl();
      }
      emit('purchaseAttempt', props.paymentProvider);
    });
    for await (const [x, cancel] of r3) {
      console.log(x);
      cancelHdl = cancel;
      if (x.data?.status === 'paid') {
        d.update({
          delivering: true,
        });
      } else if (x.data?.status === 'delivered') {
        d.hide();
        $q.notify({
          message: t('payment_success'),
          caption: t('payment_success_caption'),
          color: 'positive',
          icon: 'check_circle',
        });
        const invoice = x.data.invoice;
        logEvent(analytics, 'purchase', {
          value: invoice.price / 100,
          currency: invoice.priceCurrency || 'CNY',
          items: [
            {
              item_id: invoice.product.identifier,
              item_name: invoice.product.name,
              item_category: invoice.product.type || 'credits',
              price: invoice.price / 100,
            }
          ]
        });

        emit('purchaseAttempt', props.paymentProvider);
        break;
      }
    }
  }

  doTheJob().catch((error) => {
    console.error(error);
    $q.notify({
      message: error.message,
      caption: t('error_with_payment'),
      color: 'negative',
      icon: 'error',
    })
  }).finally(() => {
    buyinProcess.value = '';
  });


}

function isActivePlan(plan) {
  if (props.creditData) {
    return props.creditData.stripeInvoiceHistory?.some(p => p.lines.data[0].description.includes(plan.name)
      && p.lines.data[0].type === 'subscription'
      && p.status === 'paid'
      && p.lines.data[0].period.end > new Date().getTime() / 1000)
  } else {
    return false
  }
}

function getBgc(plan) {
  if (plan.creditsPerMonth === Infinity) {
    return 'radial-gradient(circle, rgba(98,0,238,1) 0%, rgba(55,0,179,1) 100%)'
  } else if (isActivePlan(plan)) {
    if (!$q.dark.isActive) {
      return '#f5f5f5'
    } else {
      return '#2b2b2b'
    }

  } else {
    return ''
  }
}

function manageSubscription(priceName: string) {
  buyinProcess.value = priceName;
  logEvent(analytics, 'view_item', {
    items: [
      {
        item_id: priceName,
        item_name: priceName,
        item_category: 'credits',
        price: paywallCreditSystem.value.find((tier) => (tier.monthlyPriceName === priceName || tier.oneTimePriceName === priceName))?.price,
      }
    ]
  });
  const fn = httpsCallable<{ priceName: string, origin: string }, { url: string }>(functions, 'createStripeCustomerPortalSession');
  fn({ priceName, origin: window.location.origin })
    .then((result) => {
      console.log(result, 'result');
      window.location.href = result.data.url;
    })
    .catch((error) => {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('error_with_payment'),
        color: 'negative',
        icon: 'error',
      })
    })
    .finally(() => {
      buyinProcess.value = '';
      console.log('buyCredits finally');
    });
}

</script>
