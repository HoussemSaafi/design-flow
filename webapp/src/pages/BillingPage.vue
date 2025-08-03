<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <ConfettiExplosion v-if="popperEffect" :stageHeight="$q.screen.height" />
    <q-pull-to-refresh @refresh="refreshLoadCredits">
      <q-banner dense rounded class="bg-negative text-white q-mb-sm"
                v-if="userSettings.couponExpiresAt && new Date(userSettings.couponExpiresAt * 1000) > new Date()">
        <template v-slot:avatar>
          <q-icon name="redeem"/>
        </template>
        <div class="text-bold">
          {{ $t("banner_coupon_code") }} {{ $t("expiresAt") }}
          <countdown-component :coupon-end-time="userSettings.couponExpiresAt"/>
        </div>

        <div class="q-mt-sm text-caption">
          <span v-for="item in ['firstCouponHint1', 'firstCouponHint2', 'firstCouponHint3']" :key="item">
            {{ $t(item) }}.
          </span>
        </div>
        <template v-slot:action>
          <q-btn no-caps flat :label="`${$t('coupon')}: ${userSettings.couponCode}`" @click="copyCoupon">
            <q-tooltip>{{ $t("copy_to_clipboard") }}</q-tooltip>
          </q-btn>
        </template>
      </q-banner>

      <q-card-section v-if="Object.keys(subscriptions).length">
        <div class="text-h6">
          {{ t('active_subscription') }}

        </div>
        {{ t('unsubscribe_any_time') }}

        <q-card flat class="q-my-md non-selectable bg-transparent" v-for="(subscription, key) in subscriptions" :key="key">
          <q-card-section horizontal>
            <q-chip icon="mdi-cash-sync" color="secondary" square class="q-ma-none text-weight-bold">{{
                capitalize(key)
              }}
            </q-chip>
            <q-chip v-if="subscription?.period.end" :label="t('renew1')" square class="q-ma-none">
              <b>&nbsp;{{ dayjs(subscription.period.end! * 1000).format('MMM DD, YYYY') }}</b>.
            </q-chip>
          </q-card-section>
        </q-card>

        <q-btn color="primary" flat @click="manageSubscription()" :label="t('manage_subscription')" padding="lg"/>
      </q-card-section>

      <credits-balance />

      <q-card-section>
        {{ $t("cost_per_credit_v5") }}
        <q-card-section horizontal>
          <q-card-section style="max-width: 300px">
            <q-select v-model="modelSelect" :options="supportedModels.map((item) => item.name)"
                      :option-label="(item) => `${$t(item)}`" :label="$t('cost_per_model')"/>
            <q-item-section class="q-mt-md">
              <q-item-label>
                {{ `${$t(modelSelect + '_description')}` }}
              </q-item-label>
            </q-item-section>
            <q-item-section class="q-mt-md">
              <q-item-label
                :class="supportedModels.find((item) => item.name === modelSelect).credits > 0 ? 'text-negative' : ''">
                <q-icon name="toll"></q-icon>
                {{ $t("additional_credit_cost") }}:
                <b>{{ supportedModels.find((item) => item.name === modelSelect).credits }}</b>
              </q-item-label>
            </q-item-section>
          </q-card-section>
          <q-card-section style="max-width: 300px">
            <q-select v-model="analysisModeSelect" :options="supportedFeatures.map((item) => item.name)"
                      :option-label="(item) => `${$t(item + '_feature')}`" :label="$t('cost_per_feature')"/>
            <q-item-section class="q-mt-md">
              <q-item-label>
                {{ `${$t(analysisModeSelect + '_description')}` }}
              </q-item-label>
            </q-item-section>
            <q-item-section class="q-mt-md">
              <q-item-label
                :class="supportedFeatures.find((item) => item.name === analysisModeSelect).credits > 0 ? 'text-negative' : ''">
                <q-icon name="toll"></q-icon>
                {{ $t("additional_credit_cost") }}:
                <b>{{ supportedFeatures.find((item) => item.name === analysisModeSelect).credits }}</b>
              </q-item-label>
            </q-item-section>
          </q-card-section>
        </q-card-section>
      </q-card-section>

      <q-card-section class="q-my-xl">
        <div class="text-h6">{{ t("buy_more_credits") }}
        </div>
                <div v-if="paymentProvider === 'stripe'" class="q-mb-sm q-mt-xs">
          {{ $t("payment_secure") }}
          <br>
          {{ $t("prices_exclude") }}
        </div>
        <div v-else class="q-mb-sm q-mt-xs">
          {{ $t("payment_secure_3rd_party") }}
        </div>
        <q-select class="q-ml-xs" v-model="paymentProvider" emit-value
                    :options="paymentProvidersOptions" :label="$t('payment_provider')">
            <template v-slot:selected>
              <q-item>
                <q-item-section avatar>
                  <q-icon :name="`fa-brands fa-${paymentProvider}`" style="font-size: 1.5em"></q-icon>
                </q-item-section>
                <q-item-section>
                  {{ $t(paymentProvider) }}
                </q-item-section>
              </q-item>
            </template>
          </q-select>

      </q-card-section>
      <paywall-component :show-free-tier="false" :show-title="false" :credit-data="creditData"
                         :payment-provider="paymentProvider" @purchase-attempt="refreshRoutine"/>

      <share-credits :from="'PromptPerfect'" />

      <q-card-section class="q-my-xl">
        <div class="text-h6">{{ t("achievements") }}</div>
        {{ $t("unlock_achievements_r") }} {{ 1 * booster }} {{ $t("credits") }}.
        {{ $t("unlock_achievements_2") }} {{ booster * 10 }} {{ $t("free_credits") }}.
        {{ $t("unlock_achievements_3") }}
        <div class="q-pa-md q-gutter-sm">

          <q-chip :class="`cursor-pointer non-selectable ${item.achieved ? 'glossy' : ''}`" :icon="item.icon"
                  v-for="item in achievements" :key="item.id" :color="item.achieved ? 'secondary' : ''"
                  :text-color="$q.dark.isActive && item.achieved ? 'black' : ''">
            {{ $t(item.id + "-fancyName") }}
            <q-tooltip>
              {{ $t(item.id + "-howtoUnlock") }} <br>
              <span v-if="!item.achieved">{{ $t("progress") }} {{ item.progress }}/{{ item.total }}</span>
              <span v-else>{{ $t("achieved") }}</span>
            </q-tooltip>
          </q-chip>
        </div>

        <div class="row q-pa-md q-gutter-sm justify-center">
          <q-btn :disable="!allAchieved" unelevated text-color="black" color="secondary" icon="lock" padding="md"
                 :label="`${$t('unlock')} ${booster * 10} ${$t('free_credits')}`"
                 v-if="!unlockAll" @click="achievementStore.update('all-achievements')"/>
        </div>
        <q-list bordered>
          <q-item-label header>{{ $t("how_to_get_more_credits") }}</q-item-label>
          <q-item v-if="paymentProvider === 'stripe'">
            <q-item-section>
              <q-item-label>
                {{ $t("unlock_booster_level") }}
              </q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label>
                {{ $t('share_get_credit_v2') }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <q-card-section class="q-mb-lg">
        <div class="text-h6">{{ t("check_in") }}
        </div>
        {{ $t("check_in_reward_description") }}
        <br><br>

        <check-in-calendar :checked-in-days="checkInDates"/>
      </q-card-section>

      <q-card-section class="q-mb-lg">
        <div class="text-h6">{{ t("payment_history") }}
        </div>
        <ILInvoiceTable ref="ilTable" v-if="paymentProvider === 'weixin'" @pay-invoice="ilPay"
                        @request-refund="ilRefund"
                        @urge-to-deliver="ilDeliver">
          <q-inner-loading :label="$t('wait_process_request')" :showing="ilLoading" class="non-selectable lock-blur">
          </q-inner-loading>
        </ILInvoiceTable>
        <q-table v-else-if="creditData.stripeInvoiceHistory?.length > 0" flat row-key="datetime"
                 :rows="creditData.stripeInvoiceHistory" :columns="paymentHistoryColumns">
          <template v-slot:body-cell-download="props">
            <q-td key="download" :props="props">
              <q-btn v-if="props.row.invoice_pdf" :href="props.row.invoice_pdf" target="_blank" icon="file_download"
                     flat
                     round></q-btn>
            </q-td>
          </template>
          <template v-slot:top-left>
            <q-btn flat icon="fab fa-stripe" :label="$t('management_on_stripe')" @click="manageSubscription('')"
                   :loading="buyinProcess"/>
          </template>
        </q-table>
        <div v-else>
          {{ $t("payment_history_empty") }}
        </div>
      </q-card-section>

      <credits-history />

      <q-card-section class="q-mb-md">
        <div class="text-h6">
          {{ $t("support") }}
        </div>
        {{ $t("support_line1") }}
        <br><br>

        <div v-for="item in supportChannels" :key="item.label" class="row">
          <q-btn :icon="item.icon" flat :href="item.link" target="_blank" no-caps :label="$t(item.label)">
          </q-btn>
        </div>
      </q-card-section>
    </q-pull-to-refresh>
  </q-page>
</template>

<script setup lang="ts">
import {nextTick, onMounted, ref} from 'vue';
import { storeToRefs } from 'pinia';
import {httpsCallable} from 'firebase/functions';
import { useUserStore, userSettings } from 'stores/user-store';
import { useAchievementStore } from 'stores/achievement';
import {copyToClipboard, useQuasar} from 'quasar';
import {useRouter} from 'vue-router';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import dayjs from 'dayjs';
import {capitalize} from 'lodash';
import ConfettiExplosion from 'vue-confetti-explosion';
import CountdownComponent from 'components/CountdownComponent.vue';
import {supportedFeatures, supportedModels} from 'stores/prompts';
import PaywallComponent from 'components/PaywallComponent.vue';
import CheckInCalendar from 'components/CheckInCalendar.vue';
import ILInvoiceTable from 'src/shared/components/paywall/ILInvoiceTable.vue';
import WechatPaymentDialog from 'src/shared/components/paywall/WechatPaymentDialog.vue';
import ShareCredits from 'src/shared/components/credits/ShareCredits.vue';
import CreditsBalance from 'src/shared/components/credits/CreditsBalance.vue';
import CreditsHistory from 'src/shared/components/credits/CreditsHistory.vue';
import {APIHubble, InvoiceLite, PAYMENT_PROVIDER_TYPE} from 'src/shared/api/hubble';
import {functions, auth} from 'src/fb';

const analytics = getAnalytics();

const {t} = useI18n({useScope: 'global'})

const $q = useQuasar();
const userStore = useUserStore();
const achievementStore = useAchievementStore();
const buyinProcess = ref(false);

const { booster, credit: creditData, subscriptions, checkInDates } = storeToRefs(userStore);
const { unlockAll, achievements, allAchieved } = storeToRefs(achievementStore);

const supportChannels = [
  {
    icon: 'email',
    label: 'billing_issue',
    link: 'mailto:billing@jina.ai',
  },
  {
    icon: 'fa-brands fa-discord',
    label: 'join_discord_v3',
    link: 'https://discord.gg/VCnHuGtGks',
  },
  {
    icon: 'fa-brands fa-linkedin',
    label: 'follow_us_on_linkedin',
    link: 'https://www.linkedin.com/company/jinaai/',
  },
  {
    icon: 'fa-brands fa-twitter',
    label: 'follow_us_on_twitter',
    link: 'https://twitter.com/jinaAI_/',
  },
  {
    icon: 'home',
    label: 'visit_our_website',
    link: 'https://jina.ai/',
  },
  {
    icon: 'fa-solid fa-map-location-dot',
    label: 'Jina AI GmbH. Leipziger Str. 96, 10117 Berlin, Germany',
    link: 'https://goo.gl/maps/NpEmbf2G5CM8U46d9'
  }
]

const analysisModeSelect = ref(supportedFeatures[0].name);
const modelSelect = ref(supportedModels[0].name);

const ilTable = ref();

const paymentProviders = [
  'stripe',
  'weixin',
] as const;
const paymentProvidersOptions = paymentProviders.map(p => ({
  label: t(p),
  value: p,
}));

const paymentProvider = ref<typeof paymentProviders[number]>(paymentProviders[0]);

const paymentHistoryColumns = [
  {
    name: 'download',
    label: t('download_invoice'),
    field: 'invoice_pdf',
    sortable: false,
    align: 'left',
  },
  {
    name: 'datetime',
    label: t('datetime'),
    field: 'created',
    sortable: true,
    align: 'left',
    format: (val) => new Date(val * 1000).toLocaleString(),
  },
  {
    name: 'nickname',
    label: t('nickname'),
    field: 'lines', sortable: true, align: 'left',
    format: (val) => val.data[0].description,
  },
  {
    name: 'type',
    label: t('plan_type'),
    field: 'lines', sortable: true, align: 'left',
    format: (val) => val.data[0].price.type === 'one_time' ? t('one_time') : t('recurring')
  },
  {
    name: 'unit_amount',
    label: t('paid_amount'),
    field: 'amount_paid',
    sortable: true,
    align: 'left',
    format: (val) => `$${val / 100}`
  },
  {
    name: 'period',
    label: t('effective_period'),
    field: 'lines',
    sortable: true,
    align: 'left',
    format: (val) => {
      if (val.data[0].price.type !== 'one_time') {
        const start = new Date(val.data[0].period.start * 1000);
        const end = new Date(val.data[0].period.end * 1000);
        return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
      } else {
        return t('immediate')
      }
    }
  }, {
    name: 'number',
    label: t('invoice_number'),
    field: 'number',
    sortable: true,
    align: 'left',
  }
]

function refreshLoadCredits(done: () => void) {
  userStore.loadCredits().catch((error) => {
    $q.notify({
      message: error.message,
      caption: t('error_refresh_billing_page'),
      color: 'negative',
      icon: 'error',
    })
    console.error(error);
  }).finally(() => {
    done();
  });
}

userStore.loadCredits()
  .catch((e) => {
    console.error(e);
  })
  .finally(() => {
    console.log('done loading credit data');

  });

async function showPaymentSuccessFail() {
  const query = useRouter().currentRoute.value.query;
  const sessionId = query?.session_id as string;
  if (query?.success === 'true' && sessionId) {
    const fn = httpsCallable<
      { sessionId: string },
      {
        currency?: string;
        payment_status: string;
        price: number;
        purchased_prices?: { name: string; amount_total: number }[];
      }
    >(functions, 'getStripeCheckoutSessionStatus');
    fn({sessionId})
      .then((result) => {
        if (result.data.payment_status === 'paid') {
          $q.notify({
            message: t('payment_success'),
            caption: t('payment_success_caption'),
            color: 'positive',
            icon: 'check_circle',
          });

          logEvent(analytics, 'purchase', {
            value: result.data.price / 100,
            currency: result.data.currency || 'USD',
            items: result.data.purchased_prices?.map((p) => ({
              item_id: p.name,
              item_name: p.name,
              item_category: 'credits',
              price: p.amount_total / 100,
            })),
          });
          explode();
          userStore.loadCredits();
        } else {
          $q.notify({
            message: t('payment_fail'),
            caption: t('payment_fail_caption'),
            color: 'negative',
            icon: 'error',
          });
        }
      })
      .catch((e) => {
        $q.notify({
          message: e.message,
          caption: t('payment_fail'),
          color: 'negative',
          icon: 'error',
        });
      });
  } else if (query?.success === 'false') {
    $q.notify({
      message: t('payment_fail'),
      caption: t('payment_fail_caption'),
      color: 'negative',
      icon: 'error',
    });
  }
}

showPaymentSuccessFail().catch((e) => {
  console.error(e);
});


function copyCoupon() {
  copyToClipboard(userSettings.value.couponCode).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    })
  });
  logEvent(analytics, 'PP_copy_coupon');
}


const popperEffect = ref(false);
onMounted(() => {
  userStore.dailyCheckIn();
})

const ilLoading = ref(false);

function manageSubscription() {
  buyinProcess.value = true;
  const fn = httpsCallable<{ priceName: string, origin: string }, { url: string }>(functions, 'createStripeCustomerPortalSession');
  fn({priceName: '', origin: window.location.origin})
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
      buyinProcess.value = false;
      console.log('buyCredits finally');
    });
}

function refreshRoutine() {
  userStore.loadCredits()
  ilTable.value?.refresh();
}

async function ilRefund(invoice: InvoiceLite) {
  console.log(invoice);
  ilLoading.value = true;
  const fn = httpsCallable<{ invoice: string }, any>(functions, 'ilRefund');

  try {
    const r = await fn({invoice: invoice._id});

    $q.notify({
      message: t('refund_requested'),
      caption: t('refund_requested'),
      color: 'primary',
      icon: 'check_circle',
    })

    refreshRoutine()
  } catch (err: any) {
    $q.notify({
      message: err.message,
      caption: t('error_with_refund'),
      color: 'negative',
      icon: 'error',
    })

    ilTable.value?.refresh();
  } finally {
    ilLoading.value = false;
  }
}

async function ilDeliver(invoice: InvoiceLite) {
  console.log(invoice);
  ilLoading.value = true;
  const fn = httpsCallable<{ invoice: string }, any>(functions, 'ilDemandDeliver');

  try {
    const r = await fn({invoice: invoice._id});

    $q.notify({
      message: t('deliver_requested'),
      caption: t('deliver_requested'),
      color: 'primary',
      icon: 'check_circle',
    })

    refreshRoutine();
  } catch (err: any) {
    $q.notify({
      message: err.message,
      caption: t('error_with_deliver'),
      color: 'negative',
      icon: 'error',
    })

    ilTable.value?.refresh();
  } finally {
    ilLoading.value = false;
  }
}

async function ilPay(invoice: InvoiceLite) {
  ilLoading.value = true;

  const invoiceId = invoice._id;
  const client = new APIHubble();
  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error('Login required');
    }
    const r3 = client.subscribeInvoiceStatus(
      idToken, invoiceId
    );

    const r2 = await client.paySingleInvoice(
      idToken, invoiceId,
      PAYMENT_PROVIDER_TYPE.WXPAY_QR
    );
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
    });
    ilLoading.value = false;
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
        explode();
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

        refreshRoutine();
        break;
      }
    }
  } catch (err) {
    ilTable.value?.refresh();
  } finally {
    ilLoading.value = false;
  }
}

const explode = async () => {
  popperEffect.value = false;
  await nextTick();
  popperEffect.value = true;
};
</script>
